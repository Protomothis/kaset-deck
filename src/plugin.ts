import streamDeck from "@elgato/streamdeck";

import { PlaybackDial, QueueDial, VolumeDial } from "./actions/dials";
import { DislikeKey, LikeKey, NextKey, OpenKey, PlayPauseKey, PreviousKey, RadioKey, RepeatKey, ShuffleKey } from "./actions/keys";

streamDeck.logger.setLevel("info");

for (const a of [
	new PlayPauseKey(),
	new PreviousKey(),
	new NextKey(),
	new LikeKey(),
	new DislikeKey(),
	new RadioKey(),
	new ShuffleKey(),
	new RepeatKey(),
	new OpenKey(),
	new PlaybackDial(),
	new VolumeDial(),
	new QueueDial(),
]) {
	streamDeck.actions.registerAction(a);
}

streamDeck.connect().then(() => streamDeck.logger.info("Kaset Deck connected"));
