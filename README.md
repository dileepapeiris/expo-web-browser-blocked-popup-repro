# expo-web-browser: `openBrowserAsync` reports "opened" when the popup is blocked

Reproduction for [expo/expo#40123](https://github.com/expo/expo/issues/40123) (web). On web, `WebBrowser.openBrowserAsync()` calls `window.open()` and returns `{ type: 'opened' }` without looking at the result. When the browser blocks the popup, or an in-app browser returns `null` from `window.open()`, nothing opens but the app is told it worked. `openAuthSessionAsync()` already throws `ERR_WEB_BROWSER_BLOCKED` in the same situation.

Fix PR: expo/expo#pull request create failed: GraphQL: Something went wrong while executing your query on 2026-12-01T14:32:46Z. Please include `CC49:E81B0:273A0D:3DE4BB:6B0EDA8C` when reporting this issue. (replaces #41179).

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

## What the screen shows

Three buttons and a log:

1. **Open now (user gesture)** calls `openBrowserAsync` from the press.
2. **Open after 2 s (popup blocker)** calls it from a `setTimeout`, outside the user gesture.
3. **Open where window.open returns null (in-app browser)** replaces `window.open` with a function that returns `null`, like Instagram's or Facebook's in-app browser does, then calls `openBrowserAsync`.

Each line in the log shows what the promise did.

## Results

"Blocked" runs use Chromium's `--block-new-web-contents` flag, so no popup can open at all. Headless Chromium did not block the delayed call in the normal run, so button 2 only shows the bug in the blocked run.

| Button | Popup opened? | Before (expo-web-browser 58.1.0) | After (fix applied to `build/ExpoWebBrowser.web.js`) |
| --- | --- | --- | --- |
| 1. Open now, normal run | yes | `{ type: 'opened' }` | `{ type: 'opened' }` |
| 1. Open now, blocked run | no | `{ type: 'opened' }` (wrong) | throws `ERR_WEB_BROWSER_BLOCKED` |
| 2. Delayed, normal run | yes (not blocked by headless Chromium) | `{ type: 'opened' }` | `{ type: 'opened' }` |
| 2. Delayed, blocked run | no | `{ type: 'opened' }` (wrong) | throws `ERR_WEB_BROWSER_BLOCKED` |
| 3. In-app browser, both runs | no | `{ type: 'opened' }` (wrong) | throws `ERR_WEB_BROWSER_BLOCKED` |

## Media

| File | What it is |
| --- | --- |
| [before.mp4](media/before.mp4), [before.png](media/before.png), [before-log.txt](media/before-log.txt) | Normal run, unfixed package |
| [before-blocked.mp4](media/before-blocked.mp4), [before-blocked.png](media/before-blocked.png), [before-blocked-log.txt](media/before-blocked-log.txt) | Blocked run, unfixed package |
| [after.mp4](media/after.mp4), [after.png](media/after.png), [after-log.txt](media/after-log.txt) | Normal run, fixed package |
| [after-blocked.mp4](media/after-blocked.mp4), [after-blocked.png](media/after-blocked.png), [after-blocked-log.txt](media/after-blocked-log.txt) | Blocked run, fixed package |
| [before-after-blocked.png](media/before-after-blocked.png), [before-after-blocked.gif](media/before-after-blocked.gif) | Blocked run side by side |

The `-log.txt` files list the clicks, every popup Chromium actually opened, and the app log.

![before and after, blocked run](media/before-after-blocked.png)

## Cause

`packages/expo-web-browser/src/ExpoWebBrowser.web.ts`, `openBrowserAsync`:

```ts
window.open(url, windowName, features);
return { type: WebBrowserResultType.OPENED };
```

The handle returned by `window.open()` is never checked. `openAuthSessionAsync` in the same file checks it and throws `ERR_WEB_BROWSER_BLOCKED`.

## Fix

Keep the handle, throw `ERR_WEB_BROWSER_BLOCKED` when it is `null` or already closed, and focus it otherwise. That is what the "after" recordings use.

## Workaround

Until the fix ships, call `window.open()` yourself on web and check its return value, or wrap `openBrowserAsync` and treat a result that arrives while `document.hasFocus()` is still true as blocked.
