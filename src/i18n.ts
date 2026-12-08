import streamDeck from "@elgato/streamdeck";

/** Languages with full translations; anything else falls back to English. */
export const LANGS = ["en", "ko", "ja"] as const;
export type Lang = (typeof LANGS)[number];

const en = {
	notRunning: "Kaset is not running",
	pressToStart: "Press play to start it",
	nothingPlaying: "Nothing playing",
	notInstalled: "Kaset is not installed",
	needsPermission: "Allow Stream Deck to control Kaset",
	commandFailed: "Kaset didn't respond",
	loading: "Loading…",
	queue: "Queue",
	queueEmpty: "Queue is empty",
	tapCurrent: "Tap: back to current",
	volume: "Volume",
	shuffleOn: "Shuffle on",
	shuffleOff: "Shuffle off",
	repeatOff: "Repeat off",
	repeatAll: "Repeat all",
	repeatOne: "Repeat one",
	openKaset: "Kaset",
	radio: "Radio",
};

export type Key = keyof typeof en;

const ko: Record<Key, string> = {
	notRunning: "Kaset 꺼져 있음",
	pressToStart: "재생을 누르면 실행돼요",
	nothingPlaying: "재생 중인 곡 없음",
	notInstalled: "Kaset 이 설치되어 있지 않음",
	needsPermission: "Stream Deck 의 Kaset 제어를 허용하세요",
	commandFailed: "Kaset 응답 없음",
	loading: "불러오는 중…",
	queue: "대기열",
	queueEmpty: "대기열이 비어 있음",
	tapCurrent: "탭: 지금 곡으로",
	volume: "볼륨",
	shuffleOn: "셔플 켬",
	shuffleOff: "셔플 끔",
	repeatOff: "반복 끔",
	repeatAll: "전체 반복",
	repeatOne: "한 곡 반복",
	openKaset: "Kaset",
	radio: "라디오",
};

const ja: Record<Key, string> = {
	notRunning: "Kaset が起動していません",
	pressToStart: "再生を押すと起動します",
	nothingPlaying: "再生中の曲なし",
	notInstalled: "Kaset がインストールされていません",
	needsPermission: "Stream Deck による Kaset の操作を許可してください",
	commandFailed: "Kaset が応答しません",
	loading: "読み込み中…",
	queue: "キュー",
	queueEmpty: "キューは空です",
	tapCurrent: "タップ: 再生中の曲へ",
	volume: "音量",
	shuffleOn: "シャッフル オン",
	shuffleOff: "シャッフル オフ",
	repeatOff: "リピート オフ",
	repeatAll: "全曲リピート",
	repeatOne: "1曲リピート",
	openKaset: "Kaset",
	radio: "ラジオ",
};

const dict: Record<Lang, Record<Key, string>> = { en, ko, ja };

/** Normalizes a language tag ("ko-KR", "ja", "en_US") to a supported language. */
export function pickLang(tag: string | undefined | null): Lang | undefined {
	const base = tag?.toLowerCase().split(/[-_]/)[0];
	return LANGS.find((l) => l === base);
}

/** The Stream Deck app's UI language. */
export function lang(): Lang {
	try {
		return pickLang(streamDeck.info.application.language) ?? "en";
	} catch {
		return "en";
	}
}

export function tIn(l: Lang, key: Key, ...args: (string | number)[]): string {
	return dict[l][key].replace(/\{(\d)\}/g, (_, i) => String(args[Number(i)] ?? ""));
}

/** Translates `key` into the Stream Deck language, replacing `{0}`, `{1}`… with `args`. */
export const t = (key: Key, ...args: (string | number)[]) => tIn(lang(), key, ...args);
