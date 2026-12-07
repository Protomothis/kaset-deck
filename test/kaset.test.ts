import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { LANGS, pickLang, tIn } from "../src/i18n";
import { artworkAt, classifyError, parseJson, type PlayerInfo } from "../src/kaset";
import { stepSetting, VOLUME_STEPS } from "../src/settings";
import { POLL, pollDelay, type PlayerState } from "../src/store";

const PLUGIN_DIR = path.resolve(__dirname, "../com.protomothis.kaset-deck.sdPlugin");
const manifest = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, "manifest.json"), "utf8"));

describe("Kaset client", () => {
	it("parses player info", () => {
		const info = parseJson<PlayerInfo>('{"isPlaying":true,"position":12.5,"duration":194,"repeating":"all","currentTrack":{"name":"A","artist":"B"}}');
		expect(info.isPlaying).toBe(true);
		expect(info.currentTrack?.name).toBe("A");
	});

	it("resizes YouTube artwork URLs", () => {
		expect(artworkAt("https://x.googleusercontent.com/abc=w544-h544-l90-rj", 120)).toBe("https://x.googleusercontent.com/abc=w120-h120-l90-rj");
		expect(artworkAt(undefined, 120)).toBeUndefined();
	});

	it("recognises automation permission errors", () => {
		expect(classifyError("execution error: Not authorized to send Apple events to Kaset. (-1743)").code).toBe("not-authorized");
		expect(classifyError("something else").code).toBe("failed");
	});
});

describe("polling", () => {
	const now = 1_000_000;
	const idle = now - POLL.activeWindow - 1;
	const state = (running: boolean, isPlaying?: boolean): PlayerState => ({
		running,
		fetchedAt: 0,
		info: isPlaying === undefined ? undefined : ({ isPlaying, currentTrack: { name: "x" } } as unknown as PlayerInfo),
	});

	it("adapts to what is happening", () => {
		expect(pollDelay(state(true, true), now, now)).toBe(POLL.active);
		expect(pollDelay(state(true, true), now, idle)).toBe(POLL.playing);
		expect(pollDelay(state(true, false), now, idle)).toBe(POLL.paused);
		expect(pollDelay(state(false), now, idle)).toBe(POLL.stopped);
	});
});

describe("settings", () => {
	it("falls back to the default volume step", () => {
		expect(stepSetting(5, VOLUME_STEPS, 2)).toBe(5);
		expect(stepSetting("3", VOLUME_STEPS, 2)).toBe(2);
	});
});

describe("i18n", () => {
	it("maps language tags and formats", () => {
		expect(pickLang("ko-KR")).toBe("ko");
		expect(pickLang("de")).toBeUndefined();
		expect(tIn("ja", "queue")).toBe("キュー");
	});

	for (const l of LANGS) {
		it(`${l}.json covers every action`, () => {
			const loc = JSON.parse(fs.readFileSync(path.join(PLUGIN_DIR, `${l}.json`), "utf8"));
			expect(loc.Name).toBeTruthy();
			for (const a of manifest.Actions) {
				const entry = loc[a.UUID];
				expect(entry, a.UUID).toBeDefined();
				expect(entry.Name && entry.Tooltip).toBeTruthy();
				if (a.Controllers.includes("Encoder")) {
					expect(Object.keys(entry.Encoder.TriggerDescription).sort()).toEqual(Object.keys(a.Encoder.TriggerDescription).sort());
				}
			}
		});
	}
});
