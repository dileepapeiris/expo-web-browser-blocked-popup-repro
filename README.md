# expo-web-browser: `openBrowserAsync` reports "opened" when the popup is blocked

Reproduction for [expo/expo#40123](https://github.com/expo/expo/issues/40123) (web). On web, `WebBrowser.openBrowserAsync()` calls `window.open()` and returns `{ type: 'opened' }` without looking at the result. When the browser blocks the popup, or an in-app browser returns `null` from `window.open()`, nothing opens but the app is told it worked. `openAuthSessionAsync()` already throws `ERR_WEB_BROWSER_BLOCKED` in the same situation.

Fix PR: expo/expo#<PR_NUMBER> (replaces #41179).

## Versions

| What | Version |
| --- | --- |
| expo | 58.1.0 |
| expo-web-browser | 58.1.0 |
| react-native-web | 0.21.4 |
| react | 19.3.0 |
| Browser used for the recordings | Chromium 159.0.8154.6 (headless, via Playwright 1.65.1) |
| macOS | 27.2 |
| Recorded | 12/01/26 |

## Run

```sh
npm install
npx expo start --web --port 8083
```

Open http://localhost:8083 and press the three buttons. To record the same thing headless:

```sh
cd tools && npm init -y && npm i playwright && npx playwright install chromium
node record.mjs http://localhost:8083/ ../media before          # popup blocker as in a normal browser
BLOCK_ALL=1 node record.mjs http://localhost:8083/ ../media before-blocked   # every popup blocked (--block-new-web-contents)
```

