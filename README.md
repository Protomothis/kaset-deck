<div align="center">

# Kaset Deck

**Stream Deck + controls for [Kaset](https://github.com/sozercan/kaset), the native YouTube Music app for macOS**

Album art on your keys, now playing on the touch strip, and your queue on a dial.<br>
No account, no API key: it talks to Kaset right on your Mac.

[![Latest release](https://img.shields.io/github/v/release/Protomothis/kaset-deck?label=download&color=ff4e45)](https://github.com/Protomothis/kaset-deck/releases/latest)
![macOS](https://img.shields.io/badge/macOS-15.4%2B-lightgrey)
![Stream Deck](https://img.shields.io/badge/Stream%20Deck-7.1%2B-blue)
[![CI](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml/badge.svg)](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<img src="docs/deck.png" width="560" alt="Kaset Deck on a Stream Deck +">

**English** · [한국어](README.ko.md) · [日本語](README.ja.md)

</div>

---

## Why Kaset Deck?

|                                  |                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| 🎵 **Zero setup**                | No login, no developer app, no Premium. Install, place the keys, play.                   |
| 📼 **Starts Kaset for you**      | Press play while Kaset is closed and it starts in the background.                        |
| 🎨 **Touch strip**               | Album art backdrop, live progress, and smooth scrolling for long titles.                 |
| 📜 **Queue on a dial**           | Scroll through what's coming up, see covers and artists, and press to jump to any track. |
| 👍 **Ratings**                   | Like and dislike keys that light up for the current track.                               |
| 🌐 **English · 한국어 · 日本語** | Follows your Stream Deck language.                                                       |

## Quick start

1. Install [Kaset](https://github.com/sozercan/kaset) and sign in to YouTube Music in it.
2. **Download** `com.protomothis.kaset-deck.streamDeckPlugin` from the [latest release](https://github.com/Protomothis/kaset-deck/releases/latest) and double-click it.
3. In the Stream Deck app, open the **Kaset Deck** category and drag the actions onto your deck.
4. Press play. When macOS asks whether Stream Deck may control Kaset, click **Allow**.

> **Requirements:** macOS 15.4+ (Kaset's own requirement), Kaset, and the Stream Deck app 7.1+. The dials need a Stream Deck +; the keys work on any Stream Deck.

## Controls

### Keys

| Key                 | Press                                                    |
| ------------------- | -------------------------------------------------------- |
| **Play / Pause**    | Play or pause. Shows the album art.                      |
| **Previous / Next** | Skip tracks                                              |
| **Like / Dislike**  | Rate the current track. Press again to clear.            |
| **Radio**           | Refill the queue with songs related to the current track |
| **Shuffle**         | Turn shuffle on or off                                   |
| **Repeat**          | Off → All → One                                          |
| **Open Kaset**      | Bring Kaset to the front, starting it if needed          |

### Dials

| Dial            | Rotate                   | Press               | Touch strip                |
| --------------- | ------------------------ | ------------------- | -------------------------- |
| **Now Playing** | Previous / next track    | Play / Pause        | Tap: next · Hold: previous |
| **Volume**      | Volume (2 %, adjustable) | Mute / Unmute       | Mute / Unmute              |
| **Queue**       | Scroll the queue         | Play selected track | Tap: back to current       |

Select the Volume dial in the Stream Deck app to choose its step (1–10 %).

## Troubleshooting

<details>
<summary><b>The keys stay grey / "Allow Stream Deck to control Kaset"</b></summary>

The plugin controls Kaset through AppleScript, which macOS asks you to approve once. If you clicked **Don't Allow**, turn it on in **System Settings › Privacy & Security › Automation › Stream Deck › Kaset**.

</details>

<details>
<summary><b>"Kaset is not installed"</b></summary>

Install Kaset from its [releases page](https://github.com/sozercan/kaset/releases) and open it once.

</details>

<details>
<summary><b>Why can't I seek with the dial?</b></summary>

Kaset's AppleScript interface has no seek command yet, so the Now Playing dial skips tracks instead.

</details>

## Build from source

```bash
git clone https://github.com/Protomothis/kaset-deck.git
cd kaset-deck
npm install
npm run build && npm run link   # then restart the Stream Deck app
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow. Bug reports and ideas are welcome in [Issues](https://github.com/Protomothis/kaset-deck/issues).

Looking for Spotify? See [Spotify Deck+](https://github.com/Protomothis/spotify-deck-plus).

## Disclaimer

Kaset Deck is an independent project. It is not affiliated with Kaset's developers, YouTube, Google or Elgato (Corsair). YouTube Music is a trademark of Google LLC. Stream Deck is a trademark of Corsair Memory, Inc.

## License

[MIT](LICENSE) © Protomothis
