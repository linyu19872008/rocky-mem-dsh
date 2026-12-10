# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.1] - 2026-12-10

### Added

- **Market release automation.** A successful npm release now dispatches
  Awesome DSH Plugin's targeted `build-site` workflow for this repository and
  polls the public catalog until the new version is visible. The dispatch needs
  an `AWESOME_DISPATCH_TOKEN` repository secret with Actions write access to
  `awesome-dsh-plugin/awesome-dsh-plugin`; without it the release warns and
  skips the refresh.
- **Catalog drift issue.** `market-sync` now opens or comments on a tracking
  issue when the curated catalog or jsDelivr index lags the published npm
  version, instead of only emitting a warning.

## [0.3.0] - 2026-12-10

### Added

- **Rating nudge.** Watches `mem_search`, `mem_get`, `mem_rate` and `mem_record`
  tool calls. After the first experience read it attaches one short
  next-request reminder to score the used experience 0.0–10.0; `mem_rate` clears
  the pending UID. `mem_record` gets one final reminder for unrated reads. The
  nudge also asks the agent to append the server-provided one-line receipt.
  It is disabled with `rating.enabled: false`.

## [0.2.0] - 2026-12-04

### Changed

- Release roll-up for the DSH audit-identity work: REST calls carry
  `X-Rocky-Surface: http`, the plugin component version and `X-Rocky-Tool`;
  `mem_context` is injected on `resume`/`compact` with per-session deduplication.
- CI uses `softprops/action-gh-release` v3.0.5 for more reliable release reruns
  and overlapping asset glob handling.

### Fixed

- Avoid duplicate standing-context injection within the same session.

## [0.1.5] - 2026-12-04

### Fixed

- **Audit identity carries transport and version.** REST calls now send
  `X-Rocky-Surface: http`, `X-Rocky-Client-Version` from the plugin package, and
  `X-Rocky-Tool` (`mem_context`/`mem_search`) alongside the existing agent and
  session headers. Audit rows can now show DSH as `dsh / http / 0.1.5` instead of
  `unknown` and an empty version.

## [0.1.4] - 2026-12-01

### Fixed

- **DSH attribution reaches the server.** REST `context`/`search`/`doctor`
  requests now carry `X-Rocky-Agent: dsh` and `X-Rocky-Session`, so the server's
  audit, Activity page and distinct-agent corroboration can tell DSH apart from
  other clients.

## [0.1.3] - 2026-11-27

`0.1.2` was prepared but never published; it ships here.

### Fixed

- **Plugin metadata is readable.** The restrictive `exports` map did not list
  `./locale/*.json`, so Plugin Manager could not read `meta.title`,
  `meta.description` or `meta.detail` and fell back to the package name and the
  README. The locale files are exported now.
- `peerDependencies` are now optional: the code already degrades when
  `@deepseek-ai/dsh-llm` or `@deepseek-ai/dsh-mcp-client` cannot be resolved, so
  npm no longer pulls a 9 MB provider tree for a bundle with no runtime
  dependencies.
- The generated plugin index ships its icon beside `index.json`, so the card
  never points at a missing file.

### Added

- Bilingual README (`README.md` in English, `README.zh-CN.md`), restructured for
  a first-time reader: problem, what you get, screenshots, quick start with the
  expected result, configuration, the measured reason task-time retrieval ships
  off, transports, failure behaviour, privacy, compatibility, troubleshooting and
  uninstall.
- `locale/*.json` now use the documented `meta.{title,description,detail}` shape,
  so the Plugins page shows the detail document instead of falling back to the
  README; the detail document exists in English and Chinese and no longer embeds
  HTML (the page does not render it).
- `scripts/check-readme.mjs` asserts the two READMEs keep the same structure,
  that each locale points at an existing detail document, and that every relative
  link resolves; it runs in CI.

- Brand assets in `assets/brand/`: the full-character mascot on a transparent
  background with the ground shadow removed, a soft outline for legibility on
  light backgrounds, per-size icons (16-1024), a circular-safe avatar, and a
  favicon. `scripts/build-brand-assets.py` rebuilds them from one source image.
- The plugin icon is the 256 px raster (`package.json` `icon`), which keeps the
  bundle inside the 256 KiB icon limit without shipping a hand-traced vector of
  an illustration that does not survive simplification.

## [Unreleased]

### Added

- Host plugin `rockymem-runtime`: injects the `mem_context` pack on
  `agent/created` for `startup` and `clear` sessions.
- Optional `agent/pre-step` retrieval (disabled by default in 0.1.0).
- Circuit breaker and 150 ms budget so a stopped daemon never slows a session.
- MCP client entry exposing rocky-mem's six tools over stdio.
- Packaged skill provider reading `rocky-mem-skill`, with an embedded fallback.
- Market metadata: icon, locale, `engines.dsh`, and a release workflow that
  generates a format-1 index entry.

### Changed

- Injected messages are now built locally (`lib/message.js`: UUID + deep freeze)
  instead of via a bare `@deepseek-ai/dsh-llm` import, which cannot resolve from
  a profile. The upstream constructor is still preferred when available.
- Documented the Streamable HTTP transport switch for `mcp-rockymem`.

## [0.1.0] - 2026-11-26

- First public skeleton.
