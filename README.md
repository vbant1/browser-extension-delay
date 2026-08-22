# Bilibili-Live-Delay

**B站直播延时神器**

Chromium Manifest V3 extension for configurable Bilibili Live audio delay.

## Project layout

- `src/` — extension code (`manifest.json`, content script, popup, shared delay logic).
- `tests/` — offline unit tests for the shared delay logic.
- Root — `README.md`, `package.json`, `LICENSE` (AGPL-3.0-or-later), `.gitignore`, `eslint.config.yaml`.

## Current behavior

- Room list starts empty; add the room you are viewing with "添加当前直播间".
- Each room shows `直播间名（房间号）`; the room id is a link that navigates the current tab.
- Each room shows a delay status: blue `（未延时）` or red `（延时X.XXX s）`.
- Per-room delay and enabled switch, persisted in `chrome.storage.local`.
- `±0.1s`, `±0.5s`, `±1s`, `±5s`, manual input, Reset, and two-click Set timer.
- Audio-only delay via a Web Audio `DelayNode` (max 179 s, Chromium limit).

## Install (development)

1. Open `chrome://extensions/` in Chromium.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this repository's `src/` directory.
5. Open or refresh a Bilibili Live room, then use the extension popup.

## Development

```bash
npm install        # installs eslint (optional)
npm test           # unit tests
npm run check      # node --check on all source files
npm run lint       # eslint src tests (requires npm install)
npm run verify     # test + check + lint
```

Load the unpacked extension from `src/` after any change; refresh the live page afterwards.

## Limitation

This extension delays audio only. The video image remains at the live edge. A fully synchronized A/V delay would require buffering and replacing the site's media pipeline, which is substantially more invasive.

## License

AGPL-3.0-or-later. See `LICENSE`.
