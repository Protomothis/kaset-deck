<div align="center">

# Kaset Deck

**macOS 用 YouTube Music アプリ [Kaset](https://github.com/sozercan/kaset) のための Stream Deck + コントロール**

キーにはアルバムアート、タッチストリップには再生中の曲、ダイヤルにはキュー。<br>
アカウントも API キーも不要。Mac の中で Kaset と直接やり取りします。

[![Latest release](https://img.shields.io/github/v/release/Protomothis/kaset-deck?label=download&color=ff4e45)](https://github.com/Protomothis/kaset-deck/releases/latest)
![macOS](https://img.shields.io/badge/macOS-15.4%2B-lightgrey)
![Stream Deck](https://img.shields.io/badge/Stream%20Deck-7.1%2B-blue)
[![CI](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml/badge.svg)](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<img src="docs/deck.png" width="560" alt="Stream Deck + で動く Kaset Deck">

[English](README.md) · [한국어](README.ko.md) · **日本語**

</div>

---

## 特長

|                                  |                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| 🎵 **設定不要**                  | ログインも、デベロッパーアプリも、Premium も不要。インストールしてキーを置くだけ。 |
| 📼 **Kaset を自動起動**          | Kaset が起動していなくても、再生を押すとバックグラウンドで起動します。             |
| 🎨 **タッチストリップ**          | アルバムアートの背景、リアルタイムの進行バー。長いタイトルはゆっくりスクロール。   |
| 📜 **ダイヤルでキューを探索**    | 次の曲をカバーとアーティスト付きでめくり、押すとその曲へジャンプします。           |
| 👍 **評価**                      | 再生中の曲に合わせて点灯する高評価・低評価キー。                                   |
| 🌐 **English · 한국어 · 日本語** | Stream Deck の言語に合わせて表示します。                                           |

## クイックスタート

1. [Kaset](https://github.com/sozercan/kaset) をインストールし、YouTube Music にログインします。
2. [最新リリース](https://github.com/Protomothis/kaset-deck/releases/latest)から `com.protomothis.kaset-deck.streamDeckPlugin` を**ダウンロード**し、ダブルクリックします。
3. Stream Deck アプリで **Kaset Deck** カテゴリを開き、アクションをデッキにドラッグします。
4. 再生を押します。macOS が Stream Deck による Kaset の操作を許可するか尋ねたら **許可** をクリックします。

> **必要なもの:** macOS 15.4 以降 (Kaset の要件)、Kaset、Stream Deck アプリ 7.1 以降。ダイヤルには Stream Deck + が必要で、キーはどの Stream Deck でも使えます。

## 操作方法

### キー

| キー                    | 押すと                                       |
| ----------------------- | -------------------------------------------- |
| **再生 / 一時停止**     | 再生・一時停止。アルバムアートを表示します。 |
| **前の曲 / 次の曲**     | 曲の移動                                     |
| **高く評価 / 低く評価** | 再生中の曲を評価。もう一度押すと解除         |
| **ラジオ**              | 再生中の曲に関連する曲でキューを作り直す     |
| **シャッフル**          | シャッフルのオン/オフ                        |
| **リピート**            | オフ → 全曲 → 1曲                            |
| **Kaset を開く**        | Kaset を前面に表示 (起動していなければ起動)  |

### ダイヤル

| ダイヤル   | 回す               | 押す             | タッチストリップ                |
| ---------- | ------------------ | ---------------- | ------------------------------- |
| **再生中** | 前 / 次の曲        | 再生 / 一時停止  | タップ: 次の曲 · 長押し: 前の曲 |
| **音量**   | 音量 (2%、変更可)  | ミュート / 解除  | ミュート / 解除                 |
| **キュー** | キューをスクロール | 選択した曲を再生 | タップ: 再生中の曲へ            |

Stream Deck アプリで音量ダイヤルを選ぶと、ステップ (1〜10%) を変更できます。

## トラブルシューティング

<details>
<summary><b>キーがグレーのまま / 「Stream Deck による Kaset の操作を許可してください」</b></summary>

プラグインは AppleScript で Kaset を操作するため、macOS が最初に一度だけ許可を求めます。**許可しない** を押した場合は **システム設定 › プライバシーとセキュリティ › オートメーション › Stream Deck › Kaset** でオンにしてください。

</details>

<details>
<summary><b>「Kaset がインストールされていません」</b></summary>

Kaset の [リリースページ](https://github.com/sozercan/kaset/releases) からインストールし、一度起動してください。

</details>

<details>
<summary><b>ダイヤルで曲の中をシークできないのは?</b></summary>

Kaset の AppleScript にはまだシークのコマンドがないため、再生中ダイヤルは代わりに曲をスキップします。

</details>

## ソースからビルド

```bash
git clone https://github.com/Protomothis/kaset-deck.git
cd kaset-deck
npm install
npm run build && npm run link   # その後 Stream Deck アプリを再起動
```

開発の流れは [CONTRIBUTING.md](CONTRIBUTING.md) を参照してください。バグ報告やアイデアは [Issues](https://github.com/Protomothis/kaset-deck/issues) へどうぞ。

Spotify をお使いなら [Spotify Deck+](https://github.com/Protomothis/spotify-deck-plus) をどうぞ。

## 免責事項

Kaset Deck は独立したプロジェクトであり、Kaset の開発者、YouTube、Google、Elgato (Corsair) とは関係がありません。YouTube Music は Google LLC の商標です。Stream Deck は Corsair Memory, Inc. の商標です。

## ライセンス

[MIT](LICENSE) © Protomothis
