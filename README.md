# expo-web-browser: `openBrowserAsync` reports "opened" when the popup is blocked

Reproduction for [expo/expo#40123](https://github.com/expo/expo/issues/40123) (web). On web, `WebBrowser.openBrowserAsync()` calls `window.open()` and returns `{ type: 'opened' }` without looking at the result. When the browser blocks the popup, or an in-app browser returns `null` from `window.open()`, nothing opens but the app is told it worked. `openAuthSessionAsync()` already throws `ERR_WEB_BROWSER_BLOCKED` in the same situation.

Fix PR: expo/expo#54665 (replaces #41179).

## Versions

| What | Version |
| --- | --- |
| expo | 58.1.0 |
| expo-web-browser | 58.1.0 |
| react-native-web | 0.21.4 |
| react | 19.3.0 |
| Browser used for the recordings | Google Chrome 158.0.8127.88 with its own popup blocker (window driven by Playwright 1.65.1, screen recorded with `screencapture`) |
| macOS | 27.2 |
| Recorded | 12/01/26 |

## Run

```sh
npm install
npx expo start --web --port 8083
```

Open http://localhost:8083 and press the three buttons. To record the same thing in Chrome (macOS, Chrome installed):

```sh
cd tools && npm init -y && npm i playwright
node record.mjs http://localhost:8083/ ../media before
```

The script opens a Chrome window, presses the three buttons, records that window with `screencapture`, and writes the app log and every popup Chrome really opened to `before-log.txt`.

## What the screen shows

Three buttons and a log:

1. **Open now (user gesture)** calls `openBrowserAsync` from the press.
2. **Open after 6 s (popup blocker)** calls it from a `setTimeout`. Chrome keeps the user activation from a click for 5 s, so after 6 s Chrome's popup blocker blocks the call, the same as calling it on mount.
3. **Open where window.open returns null (in-app browser)** replaces `window.open` with a function that returns `null`, like Instagram's or Facebook's in-app browser does, then calls `openBrowserAsync`.

Each line in the log shows what the promise did.

## Results

| Button | Popup opened in Chrome? | Before (expo-web-browser 58.1.0) | After (fix applied to `build/ExpoWebBrowser.web.js`) |
| --- | --- | --- | --- |
| 1. Open now (user gesture) | yes | `{ type: 'opened' }` | `{ type: 'opened' }` |
| 2. Open after 6 s (popup blocker) | no, Chrome blocked it | `{ type: 'opened' }` (wrong) | throws `ERR_WEB_BROWSER_BLOCKED` |
| 3. window.open returns null (in-app browser) | no | `{ type: 'opened' }` (wrong) | throws `ERR_WEB_BROWSER_BLOCKED` |

## Media

| File | What it is |
| --- | --- |
| [before.mp4](media/before.mp4), [before.png](media/before.png), [before-log.txt](media/before-log.txt) | Unfixed package in Chrome |
| [after.mp4](media/after.mp4), [after.png](media/after.png), [after-log.txt](media/after-log.txt) | Fixed package in Chrome |
| [before-after.png](media/before-after.png) | Final screens side by side |

The `-log.txt` files list the clicks, every popup Chrome actually opened, and the app log.

### Before the fix

Chrome blocks the popup for buttons 2 and 3, but every call resolves `{ type: 'opened' }`.

![before](media/before.gif)

### After the fix

Buttons 2 and 3 throw `ERR_WEB_BROWSER_BLOCKED`; button 1 still opens the popup and resolves `opened`.

![after](media/after.gif)

### Side by side

![before and after](media/before-after.png)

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
