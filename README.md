# TopicTube — YouTube Topic Focus

A tiny browser extension that makes YouTube show **only the topics you choose**.
Out of the box: **Data Engineering** and **AI & Machine Learning**. Everything
else on the home feed, search results, watch-page sidebar and channel pages is hidden.

- ~25 KB, no dependencies, no build step, no tracking, no network requests
- Manifest V3. Works in Chrome, Brave, Arc, Edge, Opera, Vivaldi and Firefox (121+)
- One switch to turn it on and off; changes apply instantly with no reload

## Features

| | |
|---|---|
| **Topics** | Keyword lists you can turn on/off, edit, add or delete from the popup |
| **Always-allowed channels** | Videos from these channels always show |
| **Blocked keywords** | Hide a video even if it matches a topic (e.g. `reaction`) |
| **Hide Shorts** | Removes Shorts shelves, Shorts results and the Shorts nav entry |
| **Dim mode** | Fade off-topic videos instead of hiding them (handy for tuning keywords) |
| **Watch-page guard** | Opening an off-topic video pauses it behind a "Go back / Watch anyway" screen |

Your own playlists and history (`/playlist`, `/feed/history`, `/feed/you`…) are never filtered.

### How matching works

A video is shown if its **title, channel name or description snippet** contains
any keyword from an enabled topic, or its channel is in the allow list.
Keywords match whole words, case-insensitively (`AI` matches "AI agents" but not
"Thailand" or "Email"). Wrap a line in slashes for a regex: `/gpt-?\d/`.

## Install (developer mode)

1. Download or clone this repo:
   ```bash
   git clone https://github.com/GokulArumugam/topictube.git
   ```
2. Load it:
   - **Chrome / Brave / Arc / Edge:** open `chrome://extensions` (`brave://extensions`, `edge://extensions`),
     turn on **Developer mode**, click **Load unpacked**, and pick the repo folder.
     In Arc: *Extensions → Manage extensions*, which is the same page.
   - **Firefox:** open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** →
     pick `manifest.json`. (Temporary add-ons are removed on restart. For a permanent install,
     sign it through [addons.mozilla.org](https://addons.mozilla.org/developers/) as an unlisted add-on.)
3. Pin the extension and open YouTube. Click the icon to change settings.

Safari isn't supported (it needs an Xcode wrapper app).

## Development

```
manifest.json        MV3 manifest (Chrome + Firefox)
src/shared.js        default topics/keywords, settings storage, matcher
src/content.js       finds video cards on YouTube and hides off-topic ones
src/content.css      hiding rules, Shorts rules, watch-guard overlay
popup/               settings popup
scripts/make_icons.py  regenerates icons (no dependencies)
scripts/package.sh     builds dist/topictube-<version>.zip for store upload
test/matcher.test.mjs  keyword matcher tests: node test/matcher.test.mjs
```

YouTube changes its markup often. If videos stop being filtered, the card and
title selectors at the top of `src/content.js` are what need updating.

## License

MIT
