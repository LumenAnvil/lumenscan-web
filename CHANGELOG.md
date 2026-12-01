# Changelog

All notable changes to lumenscan-web are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project aims to follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0]

### Added

- Core browser-based Soroban contract inspector: paste a contract ID or drop a `.wasm` file to see the decoded interface.
- Decodes `contractspecv0` XDR: functions (names, argument types, return types), structs, unions, enums, and events.
- Contract ID lookup via Stellar RPC `getLedgerEntries`: fetches the WASM hash from the instance entry, then fetches the code entry.
- `.wasm` file drop: decodes the spec sections directly in the browser — no network request needed.
- Shareable URLs: each inspection result is encoded in the URL fragment so the view can be linked and bookmarked.
- GitHub Pages deployment via `pages.yml` CI workflow.
- TypeScript strict mode; Vite build; Vitest unit tests running against committed `.wasm` fixtures (no network needed in CI).
- Bug report and feature request issue templates, with security reports routed to GitHub private advisories.

[Unreleased]: https://github.com/LumenAnvil/lumenscan-web/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/LumenAnvil/lumenscan-web/releases/tag/v0.1.0
