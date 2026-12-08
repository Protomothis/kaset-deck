import streamDeck from "@elgato/streamdeck";

import { t } from "./i18n";
import { artworkAt, isRunning, kaset, KasetError, type PlayerInfo, type Queue, type Track } from "./kaset";
import { prefetchArt } from "./render";

export type PlayerState = {
	/** Whether Kaset is running. */
	running: boolean;
	info?: PlayerInfo;
	/** Short message shown when there is nothing to show (not running, no permission…). */
	error?: string;
	/** Epoch ms when `info` was fetched (used to interpolate the position). */
	fetchedAt: number;
	/** Kaset's play queue (loaded alongside `info`). */
	queue?: Queue;
	/** Whether the queue is being (re)loaded. */
	queueLoading?: boolean;
};

/** Cover sizes drawn for the current track (key, playback dial), prefetched for its neighbours. */
export const COVER_SIZES = [144, 120];
/** Reload the queue at least this often even when the track hasn't changed. */
const QUEUE_TTL = 15000;
/** How long an optimistic skip wins over polls that still report the old track. */
const SKIP_HOLD_MS = 2500;

/**
 * The track a skip in `dir` will land on, following Kaset's own rules: previous restarts the
 * track after 3 s, and next is unpredictable while shuffling. Returns "restart" or undefined when
 * there is nothing to predict. Exported for tests.
 */
export function predictSkip(info: PlayerInfo, queue: Queue | undefined, position: number, dir: 1 | -1): Track | "restart" | undefined {
	const cur = info.currentTrack;
	if (!cur) return undefined;
	if (dir < 0 && position > 3) return "restart";
	if (!queue?.tracks.length || (dir > 0 && info.shuffling)) return undefined;
	const at = queue.tracks[queue.currentIndex - 1]?.videoId === cur.videoId ? queue.currentIndex - 1 : queue.tracks.findIndex((x) => x.videoId === cur.videoId);
	if (at < 0) return undefined;
	let i = at + dir;
	if (i >= queue.tracks.length && info.repeating === "all") i = 0;
	if (i < 0) return dir < 0 ? "restart" : undefined;
	return queue.tracks[i];
}

type Listener = (s: PlayerState) => void;

/** Poll intervals (ms). Kaset is local, so polling is cheap, but idle time still backs off. */
export const POLL = { active: 500, playing: 1000, paused: 3000, stopped: 5000, activeWindow: 10000 };

/** Next poll delay for a state. Exported for tests. */
export function pollDelay(s: PlayerState, now: number, lastActivity: number): number {
	if (now - lastActivity < POLL.activeWindow) return POLL.active;
	if (!s.running || !s.info?.currentTrack) return POLL.stopped;
	return s.info.isPlaying ? POLL.playing : POLL.paused;
}

/** One shared poller for every visible action. */
class PlayerStore {
	state: PlayerState = { running: false, fetchedAt: 0 };
	private listeners = new Set<Listener>();
	private timer?: NodeJS.Timeout;
	private inFlight = false;
	private lastActivity = 0;
	private queueAt = 0;
	private queueFor?: string;
	private queuePending?: Promise<void>;
	/** After an optimistic skip: ignore polls that still show `from` until `until`. */
	private hold?: { from: string; until: number };

	subscribe(fn: Listener): () => void {
		this.listeners.add(fn);
		fn(this.state);
		if (this.listeners.size === 1) void this.refresh();
		return () => {
			this.listeners.delete(fn);
			if (!this.listeners.size) {
				clearTimeout(this.timer);
				this.timer = undefined;
			}
		};
	}

	/** Playback position in seconds, interpolated since the last fetch. */
	position(): number {
		const i = this.state.info;
		if (!i) return 0;
		const elapsed = i.isPlaying ? (Date.now() - this.state.fetchedAt) / 1000 : 0;
		return Math.min(i.position + elapsed, i.duration || Infinity);
	}

	/** Applies an optimistic change and notifies immediately. */
	patch(fn: (s: PlayerState) => void): void {
		fn(this.state);
		this.emit();
	}

	/** Loads Kaset's queue (shared by all actions; concurrent calls share one request). */
	loadQueue(): Promise<void> {
		if (this.queuePending) return this.queuePending;
		this.queueFor = this.state.info?.currentTrack?.videoId;
		this.state.queueLoading = true;
		this.queuePending = kaset
			.queue()
			.then((q) => {
				// While a skip is pending Kaset may report a half-updated queue (index 0 or the old
				// track); keep pointing at the track being switched to.
				const shown = this.state.info?.currentTrack?.videoId;
				if (this.holding() && shown) {
					const i = q.tracks.findIndex((x) => x.videoId === shown);
					if (i >= 0) q.currentIndex = i + 1;
				}
				this.state.queue = q;
				const i = q.currentIndex - 1;
				prefetchArt([q.tracks[i + 1], q.tracks[i - 1]].flatMap((x) => COVER_SIZES.map((px) => artworkAt(x?.artworkURL, px))));
			})
			.catch(() => undefined)
			.finally(() => {
				this.queueAt = Date.now();
				this.queuePending = undefined;
				this.state.queueLoading = false;
				this.emit();
			});
		return this.queuePending;
	}

	/** Reloads the queue now and again shortly (for changes Kaset applies asynchronously). */
	reloadQueueSoon(): void {
		void this.loadQueue();
		for (const ms of [800, 2500]) setTimeout(() => void this.loadQueue(), ms);
	}

	/**
	 * Shows the track a skip will land on right away, before Kaset confirms it. Polls that still
	 * report the old track are ignored for a moment so the display doesn't jump back.
	 */
	skip(dir: 1 | -1): void {
		const info = this.state.info;
		const from = info?.currentTrack;
		if (!info || !from) return;
		const next = predictSkip(info, this.state.queue, this.position(), dir);
		if (next) this.show(next);
	}

	private holding(): boolean {
		return !!this.hold && Date.now() < this.hold.until;
	}

	/** Optimistically shows `next` as the current track ("restart" = same track from 0:00). */
	show(next: Track | "restart"): void {
		const from = this.state.info?.currentTrack;
		if (!this.state.info || !from) return;
		this.patch((s) => {
			s.info!.position = 0;
			s.fetchedAt = Date.now();
			if (next === "restart") return;
			s.info!.currentTrack = next;
			s.info!.duration = next.duration;
			s.info!.likeStatus = "none";
			if (s.queue) s.queue.currentIndex = s.queue.tracks.indexOf(next) + 1;
		});
		if (next !== "restart") this.hold = { from: from.videoId, until: Date.now() + SKIP_HOLD_MS };
	}

	/** Marks user interaction: polls fast for a while and refreshes soon. */
	activity(delay = 150): void {
		this.lastActivity = Date.now();
		this.schedule(delay, true);
	}

	private schedule(delay: number, force = false): void {
		if (!this.listeners.size && !force) return;
		if (this.timer && !force) return;
		clearTimeout(this.timer);
		this.timer = setTimeout(() => {
			this.timer = undefined;
			void this.refresh();
		}, delay);
	}

	async refresh(): Promise<void> {
		if (this.inFlight) return;
		this.inFlight = true;
		try {
			if (!(await isRunning())) {
				this.state = { running: false, fetchedAt: Date.now(), error: t("notRunning") };
				return;
			}
			const info = await kaset.info();
			const video = info.currentTrack?.videoId;
			if (this.holding() && video === this.hold!.from) {
				// Kaset hasn't switched yet; keep showing the optimistic track and ask again soon.
				this.schedule(200, true);
				return;
			}
			this.hold = undefined;
			// Use the queue's cover URL for the same video so prefetched covers are reused.
			const queued = this.state.queue?.tracks.find((x) => x.videoId === video);
			if (info.currentTrack && queued) info.currentTrack.artworkURL = queued.artworkURL;
			const { queue, queueLoading } = this.state;
			this.state = { running: true, info, fetchedAt: Date.now(), error: info.currentTrack ? undefined : t("nothingPlaying"), queue, queueLoading };
			if (video !== this.queueFor || Date.now() - this.queueAt > QUEUE_TTL) void this.loadQueue();
		} catch (e) {
			const msg = e instanceof KasetError ? e.message : t("commandFailed");
			if (!(e instanceof KasetError)) streamDeck.logger.warn("Kaset refresh failed", e);
			this.state = { ...this.state, error: msg };
		} finally {
			this.inFlight = false;
			this.emit();
			if (this.listeners.size && !this.timer) this.schedule(pollDelay(this.state, Date.now(), this.lastActivity));
		}
	}

	private emit(): void {
		for (const fn of this.listeners) {
			try {
				fn(this.state);
			} catch (e) {
				streamDeck.logger.error("listener failed", e);
			}
		}
	}
}

export const store = new PlayerStore();

/** Runs a Kaset command and refreshes state. Returns false when it failed. */
export async function command(fn: () => Promise<unknown>): Promise<boolean> {
	try {
		await fn();
		store.activity();
		return true;
	} catch (e) {
		streamDeck.logger.warn(`command failed: ${(e as Error).message}`);
		if (e instanceof KasetError) store.patch((s) => (s.error = e.message));
		store.activity(0);
		return false;
	}
}
