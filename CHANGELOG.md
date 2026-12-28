# Changelog

## 0.3.0 — 2026-12-28

### Added

- Start from built-in Markdown templates when the library is empty: code review, research writing, and meeting notes. Each creates an editable preset and a workspace backup, stays unloaded, and passes the silent check.
- Local search when the library has more than three presets. Matches name, original filename, and preset content; includes a clear control, filtered count, and empty-result state. Search does not change selection.
- High-resolution, real-interface screenshots and a rewritten quick-start README.
- Compatibility with DeepSeek Harness `0.4.0-rc.1` (`engines.dsh` is now `^0.4.0-rc.1`).

### Verified

- Real UI acceptance on DSH 0.4.0-rc.1 in an isolated profile: template add, backup creation, search filtering, clear, empty result, filtered load, and three-state indicator.
- `npm test`: store, host, HTTP, and client suites all pass.

## 0.2.3 — 2026-12-22

- Removed the embedded body editor. "View / update content" opens the workspace backup in the system default local reader.
- Automatically syncs external edits and re-runs silent checks when DSH regains focus or becomes visible.
- Added a closable alert dialog when no local reader is associated with Markdown files.

## 0.2.2 — 2026-12-22

- Three-state indicator: green only when healthy and enabled in the current conversation; gray when healthy but not enabled; red when there is an issue, regardless of enabled state.

## 0.2.1 — 2026-12-22

- Removed the duplicate host-rendered section title and the panel subtitle. Preserved the scope/backup statement in the README and plugin description.

## 0.2.0 — 2026-12-22

- Moved the preset library to the Host profile with a persistent JSON store and workspace backups.
- Added stable IDs, silent Markdown checks, context-token estimates, local-reader integration, a quiet same-origin HTTP API, legacy localStorage migration, and Node regression tests.

## 0.1.4 — 2026-12-21

- Loaded state derived from the session projection; removed localStorage loaded state.

## 0.1.3

- Added unload and removed duplicate lightweight status chrome.

## 0.1.2

- Theme-aware buttons, long-name wrapping, and footer counts.

## 0.1.1

- Initial version: add, load, rename, and delete browser-local presets.
