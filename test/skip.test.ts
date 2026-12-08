import { describe, expect, it } from "vitest";

import { Accel } from "../src/accel";
import type { PlayerInfo, Queue, Track } from "../src/kaset";
import { predictSkip } from "../src/store";

const track = (id: string): Track => ({ name: id, artist: "", album: "", duration: 200, videoId: id, artworkURL: "" });
const queue: Queue = { currentIndex: 2, tracks: [track("a"), track("b"), track("c")] };
const info = (over: Partial<PlayerInfo> = {}): PlayerInfo => ({
	isPlaying: true,
	isPaused: false,
	position: 10,
	duration: 200,
	volume: 50,
	shuffling: false,
	repeating: "off",
	muted: false,
	likeStatus: "none",
	currentTrack: track("b"),
	...over,
});

describe("predictSkip", () => {
	it("moves to the neighbouring queue entry", () => {
		expect(predictSkip(info(), queue, 1, 1)).toMatchObject({ videoId: "c" });
		expect(predictSkip(info(), queue, 1, -1)).toMatchObject({ videoId: "a" });
	});
	it("restarts the track when previous is pressed after 3 seconds", () => {
		expect(predictSkip(info(), queue, 30, -1)).toBe("restart");
	});
	it("does not guess the next track while shuffling", () => {
		expect(predictSkip(info({ shuffling: true }), queue, 1, 1)).toBeUndefined();
	});
	it("wraps to the start only with repeat all", () => {
		const last = info({ currentTrack: track("c") });
		expect(predictSkip(last, { ...queue, currentIndex: 3 }, 1, 1)).toBeUndefined();
		expect(predictSkip({ ...last, repeating: "all" }, { ...queue, currentIndex: 3 }, 1, 1)).toMatchObject({ videoId: "a" });
	});
	it("finds the track by id when the queue index is stale", () => {
		expect(predictSkip(info(), { ...queue, currentIndex: 1 }, 1, 1)).toMatchObject({ videoId: "c" });
	});
});

describe("Accel", () => {
	it("keeps single steps for slow turns and short lists", () => {
		const a = new Accel();
		expect([0, 200, 400].map((t) => a.ticks(1, 100, t))).toEqual([1, 1, 1]);
		const b = new Accel();
		expect([0, 10, 20, 30, 40].map((t) => b.ticks(1, 10, t))).toEqual([1, 1, 1, 1, 1]);
	});
	it("speeds up during a sustained fast spin", () => {
		const a = new Accel();
		const steps = Array.from({ length: 10 }, (_, i) => a.ticks(1, 500, 1000 + i * 30));
		expect(steps.slice(0, 3)).toEqual([1, 1, 1]);
		expect(steps[4]).toBe(2);
		expect(steps[9]).toBe(5);
	});
});
