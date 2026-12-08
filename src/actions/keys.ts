import type { JsonObject } from "@elgato/utils";
import { action, type Action, type KeyDownEvent } from "@elgato/streamdeck";

import { t } from "../i18n";
import { artworkAt, kaset } from "../kaset";
import { ACCENT, DIM, fetchArt, glyph, keyImage } from "../render";
import { store, type PlayerState } from "../store";
import { PlayerAction } from "./base";

const hasTrack = (s: PlayerState) => !!s.info?.currentTrack;

@action({ UUID: "com.protomothis.kaset-deck.play-pause" })
export class PlayPauseKey extends PlayerAction {
	protected async render(a: Action<JsonObject>, s: PlayerState): Promise<void> {
		const playing = !!s.info?.isPlaying;
		const art = await fetchArt(artworkAt(s.info?.currentTrack?.artworkURL, 144));
		await this.image(a, keyImage({ glyph: playing ? glyph.pause : glyph.play, art, color: s.running ? "#ffffff" : DIM }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const info = store.state.info;
		if (info) store.patch(() => (info.isPlaying = !info.isPlaying));
		await this.run(ev.action, () => kaset.playPause());
	}
}

@action({ UUID: "com.protomothis.kaset-deck.previous" })
export class PreviousKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		return this.image(a, keyImage({ glyph: glyph.prev, color: hasTrack(s) ? "#ffffff" : DIM }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		store.skip(-1);
		await this.run(ev.action, () => kaset.previous());
	}
}

@action({ UUID: "com.protomothis.kaset-deck.next" })
export class NextKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		return this.image(a, keyImage({ glyph: glyph.next, color: hasTrack(s) ? "#ffffff" : DIM }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		store.skip(1);
		await this.run(ev.action, () => kaset.next());
	}
}

/** Thumbs up / down. Lit in the accent colour when the current track has that rating. */
abstract class RateKey extends PlayerAction {
	protected abstract readonly rating: "liked" | "disliked";
	protected abstract readonly glyph: string;
	protected abstract send(): Promise<void>;

	protected render(a: Action<JsonObject>, s: PlayerState) {
		const on = s.info?.likeStatus === this.rating;
		return this.image(a, keyImage({ glyph: this.glyph, color: on ? ACCENT : hasTrack(s) ? "#ffffff" : DIM }));
	}

	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const info = store.state.info;
		if (!info?.currentTrack) return void ev.action.showAlert();
		const next = info.likeStatus === this.rating ? "none" : this.rating;
		store.patch(() => (info.likeStatus = next));
		void this.pop(ev.action, next === this.rating);
		await this.run(ev.action, () => this.send());
	}

	/** Short "pop" when the rating is set, a small shrink when it's cleared. */
	private async pop(a: KeyDownEvent["action"], on: boolean): Promise<void> {
		for (const scale of on ? [1.25, 1.4, 1.15, 0.95, 1] : [0.8, 0.7, 0.9, 1]) {
			await a.setImage(keyImage({ glyph: this.glyph, color: on ? ACCENT : "#ffffff", scale }));
			await new Promise((r) => setTimeout(r, 45));
		}
	}
}

@action({ UUID: "com.protomothis.kaset-deck.like" })
export class LikeKey extends RateKey {
	protected readonly rating = "liked";
	protected readonly glyph = glyph.thumbUp;
	protected send = () => kaset.like();
}

@action({ UUID: "com.protomothis.kaset-deck.dislike" })
export class DislikeKey extends RateKey {
	protected readonly rating = "disliked";
	protected readonly glyph = glyph.thumbDown;
	protected send = () => kaset.dislike();
}

@action({ UUID: "com.protomothis.kaset-deck.shuffle" })
export class ShuffleKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		const on = !!s.info?.shuffling;
		return this.image(a, keyImage({ glyph: glyph.shuffle, color: on ? ACCENT : s.running ? "#ffffff" : DIM, label: on ? t("shuffleOn") : t("shuffleOff") }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const info = store.state.info;
		if (info) store.patch(() => (info.shuffling = !info.shuffling));
		await this.run(ev.action, () => kaset.toggleShuffle());
	}
}

const REPEAT_NEXT = { off: "all", all: "one", one: "off" } as const;
const REPEAT_LABEL = { off: "repeatOff", all: "repeatAll", one: "repeatOne" } as const;

@action({ UUID: "com.protomothis.kaset-deck.repeat" })
export class RepeatKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		const mode = (s.info?.repeating ?? "off") as keyof typeof REPEAT_LABEL;
		return this.image(
			a,
			keyImage({
				glyph: glyph.repeat,
				color: mode !== "off" ? ACCENT : s.running ? "#ffffff" : DIM,
				badge: mode === "one" ? "1" : undefined,
				label: t(REPEAT_LABEL[mode] ?? "repeatOff"),
			}),
		);
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const info = store.state.info;
		if (info) store.patch(() => (info.repeating = REPEAT_NEXT[info.repeating] ?? "off"));
		await this.run(ev.action, () => kaset.cycleRepeat());
	}
}

/** Rebuilds the queue as a radio of songs related to the current track. */
@action({ UUID: "com.protomothis.kaset-deck.radio" })
export class RadioKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		return this.image(a, keyImage({ glyph: glyph.radio, color: hasTrack(s) ? "#ffffff" : DIM, label: t("radio") }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		const id = store.state.info?.currentTrack?.videoId;
		if (!id) return void ev.action.showAlert();
		const ok = await this.run(ev.action, () => kaset.radio(id));
		if (ok) store.reloadQueueSoon();
		for (const scale of [1.2, 1.35, 1.1, 1]) {
			await ev.action.setImage(keyImage({ glyph: glyph.radio, color: ACCENT, label: t("radio"), scale }));
			await new Promise((r) => setTimeout(r, 50));
		}
		await this.render(ev.action, store.state);
	}
}

/** Brings Kaset to the front (starting it if needed). */
@action({ UUID: "com.protomothis.kaset-deck.open" })
export class OpenKey extends PlayerAction {
	protected render(a: Action<JsonObject>, s: PlayerState) {
		return this.image(a, keyImage({ glyph: glyph.cassette, color: s.running ? ACCENT : "#ffffff", label: t("openKaset") }));
	}
	override async onKeyDown(ev: KeyDownEvent): Promise<void> {
		await this.run(ev.action, () => kaset.open());
	}
}
