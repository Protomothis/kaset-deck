<div align="center">

# Kaset Deck

**macOS 용 YouTube Music 앱 [Kaset](https://github.com/sozercan/kaset) 을 위한 Stream Deck + 컨트롤**

키에는 앨범 아트, 터치 스트립에는 지금 재생 중인 곡, 다이얼에는 대기열.<br>
계정도 API 키도 필요 없어요. 맥 안에서 Kaset 과 바로 통신해요.

[![Latest release](https://img.shields.io/github/v/release/Protomothis/kaset-deck?label=download&color=ff4e45)](https://github.com/Protomothis/kaset-deck/releases/latest)
![macOS](https://img.shields.io/badge/macOS-15.4%2B-lightgrey)
![Stream Deck](https://img.shields.io/badge/Stream%20Deck-7.1%2B-blue)
[![CI](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml/badge.svg)](https://github.com/Protomothis/kaset-deck/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<img src="docs/deck.png" width="560" alt="Stream Deck + 에서 실행 중인 Kaset Deck">

[English](README.md) · **한국어** · [日本語](README.ja.md)

</div>

---

## 이런 점이 좋아요

|                                  |                                                                             |
| -------------------------------- | --------------------------------------------------------------------------- |
| 🎵 **설정 없음**                 | 로그인도, 개발자 앱도, Premium 도 필요 없어요. 설치하고 키를 놓으면 끝.     |
| 📼 **Kaset 자동 실행**           | Kaset 이 꺼져 있어도 재생을 누르면 백그라운드로 실행해요.                   |
| 🎨 **터치 스트립**               | 앨범 아트 배경, 실시간 진행 바, 긴 제목은 천천히 흘러가요.                  |
| 📜 **다이얼로 대기열 탐색**      | 다음 곡들을 커버·아티스트와 함께 넘겨 보고, 누르면 그 곡으로 바로 이동해요. |
| 👍 **평가**                      | 지금 곡에 맞춰 불이 들어오는 좋아요·싫어요 키.                              |
| 🌐 **English · 한국어 · 日本語** | Stream Deck 언어를 따라가요.                                                |

## 빠른 시작

1. [Kaset](https://github.com/sozercan/kaset) 을 설치하고 YouTube Music 에 로그인하세요.
2. [최신 릴리스](https://github.com/Protomothis/kaset-deck/releases/latest)에서 `com.protomothis.kaset-deck.streamDeckPlugin` 을 **내려받아** 더블클릭하세요.
3. Stream Deck 앱에서 **Kaset Deck** 카테고리를 열고 액션을 덱에 끌어다 놓으세요.
4. 재생을 누르세요. macOS 가 Stream Deck 의 Kaset 제어를 허용할지 물으면 **허용** 을 누르세요.

> **필요한 것:** macOS 15.4 이상 (Kaset 의 요구 사항), Kaset, Stream Deck 앱 7.1 이상. 다이얼은 Stream Deck + 가 있어야 하고, 키는 모든 Stream Deck 에서 동작해요.

## 조작법

### 키

| 키                    | 누르면                                       |
| --------------------- | -------------------------------------------- |
| **재생 / 일시정지**   | 재생·일시정지. 앨범 아트를 보여 줘요.        |
| **이전 곡 / 다음 곡** | 곡 이동                                      |
| **좋아요 / 싫어요**   | 지금 곡 평가. 한 번 더 누르면 해제           |
| **라디오**            | 지금 곡과 비슷한 곡들로 대기열을 새로 채우기 |
| **셔플**              | 셔플 켜기/끄기                               |
| **반복**              | 끔 → 전체 → 한 곡                            |
| **Kaset 열기**        | Kaset 을 앞으로 가져오기 (꺼져 있으면 실행)  |

### 다이얼

| 다이얼           | 돌리기               | 누르기          | 터치 스트립                 |
| ---------------- | -------------------- | --------------- | --------------------------- |
| **지금 재생 중** | 이전 / 다음 곡       | 재생 / 일시정지 | 탭: 다음 곡 · 길게: 이전 곡 |
| **볼륨**         | 볼륨 (2%, 변경 가능) | 음소거 / 해제   | 음소거 / 해제               |
| **대기열**       | 대기열 스크롤        | 선택한 곡 재생  | 탭: 지금 곡으로             |

Stream Deck 앱에서 볼륨 다이얼을 선택하면 단위(1~10%)를 바꿀 수 있어요.

## 문제 해결

<details>
<summary><b>키가 회색이에요 / "Stream Deck 의 Kaset 제어를 허용하세요"</b></summary>

플러그인은 AppleScript 로 Kaset 을 제어하는데, macOS 가 처음 한 번 허용을 물어봐요. **허용 안 함** 을 눌렀다면 **시스템 설정 › 개인정보 보호 및 보안 › 자동화 › Stream Deck › Kaset** 에서 켜세요.

</details>

<details>
<summary><b>"Kaset 이 설치되어 있지 않음"</b></summary>

Kaset [릴리스 페이지](https://github.com/sozercan/kaset/releases)에서 설치하고 한 번 실행하세요.

</details>

<details>
<summary><b>다이얼로 곡 안에서 탐색은 안 되나요?</b></summary>

Kaset 의 AppleScript 에 아직 탐색 명령이 없어서, 지금 재생 중 다이얼은 대신 곡을 넘겨요.

</details>

## 소스에서 빌드

```bash
git clone https://github.com/Protomothis/kaset-deck.git
cd kaset-deck
npm install
npm run build && npm run link   # 그다음 Stream Deck 앱 재시작
```

개발 방법은 [CONTRIBUTING.md](CONTRIBUTING.md) 를 보세요. 버그 제보와 아이디어는 [Issues](https://github.com/Protomothis/kaset-deck/issues) 에 남겨 주세요.

Spotify 를 쓰신다면 [Spotify Deck+](https://github.com/Protomothis/spotify-deck-plus) 를 보세요.

## 고지

Kaset Deck 은 독립적으로 만든 프로젝트로, Kaset 개발자, YouTube, Google, Elgato(Corsair)와 관련이 없어요. YouTube Music 은 Google LLC 의 상표이고, Stream Deck 은 Corsair Memory, Inc. 의 상표예요.

## 라이선스

[MIT](LICENSE) © Protomothis
