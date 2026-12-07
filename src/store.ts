import streamDeck from "@elgato/streamdeck";

import { t } from "./i18n";
import { isRunning, kaset, KasetError, type PlayerInfo } from "./kaset";

export type PlayerState = {
	/** Whether Kaset is running. */
	running: boolean;
	info?: PlayerInfo;
	/** Short message shown when there is nothing to show (not running, no permission…). */
	error?: string;
	/** Epoch ms when `info` was fetched (used to interpolate the position). */
	fetchedAt: number;
};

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
			this.state = { running: true, info, fetchedAt: Date.now(), error: info.currentTrack ? undefined : t("nothingPlaying") };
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
