import type { JsonObject } from "@elgato/utils";
import { action, type Action, type DialDownEvent, type DialRotateEvent, type TouchTapEvent } from "@elgato/streamdeck";

import { t } from "../i18n";
import { artworkAt, kaset, type Queue } from "../kaset";
import { ACCENT, artBackground, artOrLoading, DIM, fetchArt, fmtTime, glyph, iconSvg, prefetchArt } from "../render";
import { stepSetting, VOLUME_STEPS, type DialSettings } from "../settings";
import { command, store, type PlayerState } from "../store";
import { PlayerAction } from "./base";

const alert = (a: Action<JsonObject>) => void (a.isDial() && a.showAlert());

// ---------------------------------------------------------------- Playback

/**
 * Now playing: artwork, title, artist and progress. Rotate to skip tracks, press to play / pause,
 * tap for next, long-touch for previous. (Kaset has no seek command.)
 */
@action({ UUID: "com.protomothis.kaset-deck.playback-dial" })
export class PlaybackDial extends PlayerAction {
	protected override marqueeMs = 400;
	private lastSkip = 0;

	protected async render(a: Action<JsonObject>, s: PlayerState): Promise<void> {
		const track = s.info?.currentTrack;
		if (!track || !s.info) {
			await this.feedback(a, {
				bg: artBackground(undefined),
				art: iconSvg(glyph.cassette, DIM),
				title: s.error ?? t("nothingPlaying"),
				artist: s.running ? "" : t("pressToStart"),
				progress: 0,
				elapsed: "",
				remaining: "",
			});
			return;
		}
		const dur = s.info.duration || track.duration || 1;
		const pos = store.position();
		const cover = await fetchArt(artworkAt(track.artworkURL, 120));
		const playing = s.info.isPlaying;
		await this.feedback(a, {
			bg: artBackground(cover),
			art: cover ?? iconSvg(glyph.cassette, ACCENT),
			title: { value: this.scroll(a, "title", track.name, 130, 15), color: playing ? "#ffffff" : DIM },
			artist: this.scroll(a, "artist", track.artist, 130, 12),
			progress: { value: Math.round((pos / dur) * 100), bar_fill_c: playing ? ACCENT : DIM },
			elapsed: { value: fmtTime(pos * 1000), color: "#c8c8c8" },
			remaining: `-${fmtTime((dur - pos) * 1000)}`,
		});
	}

	/** Rotate: one track per tick, at most every 400 ms so a fast spin doesn't race. */
	override async onDialRotate(ev: DialRotateEvent): Promise<void> {
		if (Date.now() - this.lastSkip < 400) return;
		this.lastSkip = Date.now();
		if (!(await command(() => (ev.payload.ticks > 0 ? kaset.next() : kaset.previous())))) alert(ev.action);
	}

	override async onDialDown(ev: DialDownEvent): Promise<void> {
		const info = store.state.info;
		if (info) store.patch(() => (info.isPlaying = !info.isPlaying));
		if (!(await command(() => kaset.playPause()))) alert(ev.action);
	}

	override async onTouchTap(ev: TouchTapEvent): Promise<void> {
		if (!(await command(() => (ev.payload.hold ? kaset.previous() : kaset.next())))) alert(ev.action);
	}
}

// ---------------------------------------------------------------- Volume

/** Kaset's own volume. Rotate to change it, press or tap to mute. */
@action({ UUID: "com.protomothis.kaset-deck.volume-dial" })
export class VolumeDial extends PlayerAction<DialSettings> {
	protected override marqueeMs = 400;
	/** The level the user dialled in; shown instead of Kaset's value until it settles. */
	private pending?: number;
	private sending = false;
	private release?: NodeJS.Timeout;

	private current(): number | undefined {
		return this.pending ?? store.state.info?.volume;
	}

	protected render(a: Action<DialSettings>, s: PlayerState) {
		const vol = this.current();
		const muted = !!s.info?.muted;
		if (vol === undefined || !s.running) {
			return this.feedback(a, { title: t("volume"), icon: iconSvg(glyph.volume, DIM), value: "—", indicator: 0 });
		}
		const silent = muted || vol === 0;
		return this.feedback(a, {
			title: this.scroll(a, "title", "Kaset", 184, 13),
			icon: iconSvg(silent ? glyph.mute : glyph.volume, silent ? DIM : "#ffffff"),
			value: muted ? "—" : `${vol}%`,
			indicator: { value: muted ? 0 : vol, bar_fill_c: silent ? DIM : ACCENT },
		});
	}

	override onDialRotate(ev: DialRotateEvent<DialSettings>): void {
		const vol = this.current();
		if (vol === undefined) return void ev.action.showAlert();
		this.pending = Math.max(0, Math.min(100, vol + ev.payload.ticks * stepSetting(ev.payload.settings.volumeStep, VOLUME_STEPS, 2)));
		clearTimeout(this.release);
		this.renderAll();
		void this.flush(ev.action);
	}

	/** Sends the latest level, one request at a time; levels dialled meanwhile are coalesced. */
	private async flush(a: Action<DialSettings>): Promise<void> {
		if (this.sending) return;
		this.sending = true;
		let sent: number | undefined;
		try {
			while (this.pending !== undefined && this.pending !== sent) {
				const v = this.pending;
				if (!(await command(() => kaset.setVolume(v)))) {
					alert(a);
					break;
				}
				sent = v;
				store.patch((s) => {
					if (s.info) s.info.volume = v;
				});
			}
		} finally {
			this.sending = false;
		}
		clearTimeout(this.release);
		this.release = setTimeout(() => {
			if (this.sending) return;
			this.pending = undefined;
			this.renderAll();
		}, 1500);
	}

	override async onDialDown(ev: DialDownEvent<DialSettings>): Promise<void> {
		await this.mute(ev.action);
	}
	override async onTouchTap(ev: TouchTapEvent<DialSettings>): Promise<void> {
		await this.mute(ev.action);
	}

	private async mute(a: Action<DialSettings>): Promise<void> {
		const info = store.state.info;
		if (info) store.patch(() => (info.muted = !info.muted));
		if (!(await command(() => kaset.toggleMute()))) alert(a);
	}
}

// ---------------------------------------------------------------- Queue

const LAYOUT_TWO = "layouts/explorer.json";
const LAYOUT_SOLO = "layouts/explorer-solo.json";
const BLANK = iconSvg("", "#000000");
const THUMB_LOADING = iconSvg(glyph.cassette, DIM);
const THUMB_NONE = iconSvg(glyph.cassette, "#ffffff");
/** Covers fetched ahead of the cursor in each direction. */
const PREFETCH = 4;
/** After this long without touching the dial, the cursor follows the playing track again. */
const IDLE_MS = 6000;
const QUEUE_TTL = 4000;

/** Browse Kaset's play queue: rotate to scroll, press to play the selected track, tap to return. */
@action({ UUID: "com.protomothis.kaset-deck.queue-dial" })
export class QueueDial extends PlayerAction {
	protected override marqueeMs = 400;
	private queue?: Queue;
	private loadedAt = 0;
	private loading?: Promise<void>;
	/** 0-based cursor per action. */
	private cursors = new Map<string, number>();
	private touched = new Map<string, number>();
	private lastVideo?: string;

	/** Reloads the queue when it is stale or the playing track changed. */
	private load(s: PlayerState): void {
		const video = s.info?.currentTrack?.videoId;
		const stale = Date.now() - this.loadedAt > QUEUE_TTL || video !== this.lastVideo;
		if (!s.running || this.loading || !stale) return;
		this.lastVideo = video;
		this.loading = kaset
			.queue()
			.then((q) => {
				this.queue = q;
				this.loadedAt = Date.now();
			})
			.catch(() => {
				this.loadedAt = Date.now();
			})
			.finally(() => {
				this.loading = undefined;
				this.renderAll();
			});
	}

	protected async render(a: Action<JsonObject>, s: PlayerState): Promise<void> {
		this.load(s);
		const tracks = this.queue?.tracks ?? [];
		const header = t("queue");
		if (!s.running || !tracks.length) {
			await this.layout(a, LAYOUT_SOLO);
			const msg = !s.running ? (s.error ?? t("notRunning")) : this.loading ? t("loading") : t("queueEmpty");
			return this.feedback(a, { header, pos: "", thumb: BLANK, prev: "", cur: { value: this.scroll(a, "cur", msg, 146, 16), color: DIM }, next: "" });
		}

		const playing = Math.max(0, (this.queue?.currentIndex ?? 1) - 1);
		let cur = this.cursors.get(a.id) ?? playing;
		if (Date.now() - (this.touched.get(a.id) ?? 0) > IDLE_MS) cur = playing;
		cur = Math.max(0, Math.min(cur, tracks.length - 1));
		this.cursors.set(a.id, cur);

		const label = (i: number) => (tracks[i] ? `${i === playing ? "▶ " : ""}${tracks[i].name}` : "");
		const track = tracks[cur];
		await this.layout(a, track.artist ? LAYOUT_TWO : LAYOUT_SOLO);
		// Never wait for a cover: text moves with the dial, the cover follows when it arrives.
		const thumb = artOrLoading(artworkAt(track.artworkURL, 68), THUMB_LOADING, () => void this.render(a, store.state)) ?? THUMB_NONE;
		prefetchArt(tracks.slice(Math.max(0, cur - PREFETCH), cur + PREFETCH + 1).map((x) => artworkAt(x.artworkURL, 68)));
		return this.feedback(a, {
			header,
			pos: `${cur + 1}/${tracks.length}`,
			thumb,
			prev: label(cur - 1),
			cur: { value: this.scroll(a, "cur", label(cur), 146, 16), color: cur === playing ? ACCENT : "#ffffff" },
			...(track.artist ? { sub: this.scroll(a, "sub", track.artist, 146, 11) } : {}),
			next: label(cur + 1),
		});
	}

	override onDialRotate(ev: DialRotateEvent): void {
		const n = this.queue?.tracks.length ?? 0;
		if (!n) return;
		const cur = this.cursors.get(ev.action.id) ?? 0;
		this.cursors.set(ev.action.id, Math.max(0, Math.min(n - 1, cur + ev.payload.ticks)));
		this.touched.set(ev.action.id, Date.now());
		void this.render(ev.action, store.state);
	}

	/** Press: play the selected track (captured on press, so a slight turn can't change it). */
	override async onDialDown(ev: DialDownEvent): Promise<void> {
		const cur = this.cursors.get(ev.action.id);
		if (cur === undefined || !this.queue?.tracks[cur]) return void ev.action.showAlert();
		this.touched.set(ev.action.id, 0);
		this.loadedAt = 0;
		if (!(await command(() => kaset.playIndex(cur + 1)))) alert(ev.action);
	}

	/** Tap: jump back to the playing track. */
	override onTouchTap(ev: TouchTapEvent): void {
		this.touched.set(ev.action.id, 0);
		this.loadedAt = 0;
		void this.render(ev.action, store.state);
	}
}
