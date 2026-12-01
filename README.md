# expo-web-browser: `openBrowserAsync` reports "opened" when the popup is blocked

Reproduction for [expo/expo#40123](https://github.com/expo/expo/issues/40123) (web). On web, `WebBrowser.openBrowserAsync()` calls `window.open()` and returns `{ type: 'opened' }` without looking at the result. When the browser blocks the popup, or an in-app browser returns `null` from `window.open()`, nothing opens but the app is told it worked. `openAuthSessionAsync()` already throws `ERR_WEB_BROWSER_BLOCKED` in the same situation.

Fix PR: expo/expo#<PR_NUMBER> (replaces #41179).

