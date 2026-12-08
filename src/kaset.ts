/**
 * Kaset client. Kaset (a native YouTube Music app for macOS) is controlled through its AppleScript
 * dictionary: https://github.com/sozercan/kaset/blob/main/docs/applescript.md
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { t } from "./i18n";

const run = promisify(execFile);

export type Track = {
	name: string;
	artist: string;
	album: string;
	/** Seconds. */
	duration: number;
	videoId: string;
	artworkURL: string;
};

export type PlayerInfo = {
	isPlaying: boolean;
	isPaused: boolean;
	/** Seconds. */
	position: number;
	duration: number;
	volume: number;
	shuffling: boolean;
	repeating: "off" | "all" | "one";
	muted: boolean;
	likeStatus: "liked" | "disliked" | "none" | string;
	currentTrack: Track | null;
};

export type Queue = {
	/** 1-based index of the playing track, 0 when the queue is empty. */
	currentIndex: number;
	tracks: Track[];
};

export class KasetError extends Error {
	constructor(
		message: string,
		readonly code: "not-installed" | "not-authorized" | "failed",
	) {
		super(message);
	}
}

/** Maps an osascript failure to a short, translated message. */
export function classifyError(stderr: string): KasetError {
	if (/-1743|not authori[sz]ed/i.test(stderr)) return new KasetError(t("needsPermission"), "not-authorized");
	if (/-1728|can.t get application|application isn.t running|-600|-10814/i.test(stderr) && /Kaset/.test(stderr)) {
		return new KasetError(t("notInstalled"), "not-installed");
	}
	return new KasetError(t("commandFailed"), "failed");
}

/** Runs `tell application "Kaset" to <command>` and returns its text result. */
async function tell(command: string): Promise<string> {
	try {
		const { stdout } = await run("/usr/bin/osascript", ["-e", `tell application "Kaset" to ${command}`], { timeout: 8000 });
		return stdout.trim();
	} catch (e) {
		throw classifyError(String((e as { stderr?: string }).stderr ?? (e as Error).message));
	}
}

/** Whether Kaset is running. Checked before polling so that polling never launches the app. */
export async function isRunning(): Promise<boolean> {
	try {
		await run("/usr/bin/pgrep", ["-x", "Kaset"]);
		return true;
	} catch {
		return false;
	}
}

let launching: Promise<void> | undefined;

/** Starts Kaset in the background if needed and waits until it answers AppleScript. */
export function ensureRunning(): Promise<void> {
	return (launching ??= (async () => {
		if (await isRunning()) return;
		try {
			await run("/usr/bin/open", ["-g", "-a", "Kaset"]);
		} catch {
			throw new KasetError(t("notInstalled"), "not-installed");
		}
		for (let i = 0; i < 40; i++) {
			await new Promise((r) => setTimeout(r, 250));
			if (await isRunning()) {
				try {
					await tell("get player info");
					return;
				} catch {
					/* still starting */
				}
			}
		}
	})().finally(() => (launching = undefined)));
}

/** Parses Kaset's JSON answer (AppleScript returns it as plain text). */
export function parseJson<T>(text: string): T {
	return JSON.parse(text) as T;
}

/** Commands that start Kaset first when it isn't running. */
const command = async (cmd: string) => {
	await ensureRunning();
	await tell(cmd);
};

export const kaset = {
	info: async (): Promise<PlayerInfo> => parseJson<PlayerInfo>(await tell("get player info")),
	queue: async (): Promise<Queue> => parseJson<Queue>(await tell("get play queue")),
	play: () => command("play"),
	pause: () => tell("pause"),
	playPause: () => command("playpause"),
	next: () => command("next track"),
	previous: () => command("previous track"),
	setVolume: (v: number) => tell(`set volume ${Math.max(0, Math.min(100, Math.round(v)))}`),
	toggleMute: () => tell("toggle mute"),
	toggleShuffle: () => command("toggle shuffle"),
	cycleRepeat: () => command("cycle repeat"),
	like: () => command("like track"),
	dislike: () => command("dislike track"),
	/** Plays a track and replaces the queue with a radio of related songs. */
	radio: (videoId: string) => {
		if (!/^[\w-]{6,20}$/.test(videoId)) throw new KasetError(t("commandFailed"), "failed");
		return command(`play video "${videoId}"`);
	},
	/** Plays the queue entry at `index` (1-based). */
	playIndex: (index: number) => command(`play track at index ${Math.max(1, Math.round(index))}`),
	/** Brings Kaset to the front. */
	open: () => run("/usr/bin/open", ["-a", "Kaset"]).then(() => undefined),
};

/** Artwork URL resized for small displays (YouTube image URLs carry their size as `=wN-hN`). */
export const artworkAt = (url: string | undefined, px: number): string | undefined => (url ? url.replace(/=w\d+-h\d+/, `=w${px}-h${px}`) : undefined);
