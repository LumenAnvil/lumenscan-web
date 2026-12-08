# Lumenscan Web

Lumenscan in the browser: paste a deployed Soroban contract ID, or drop in a
local `.wasm` build, and see its interface — functions, user-defined types,
events and embedded metadata — decoded from the contract's own WASM. No install,
nothing to run.

It is the same idea as the
[`lumenscan`](https://github.com/LumenAnvil/lumenscan) CLI, as a small
single-page app, and it names types the same way (`Vec<String>`, `Option<u32>`,
`Result<(), Error>`), so the two read identically.

It is strictly **read-only**: it fetches and decodes, and never deploys,
invokes, signs, or changes anything.

## Stack

- **TypeScript + React + Vite** — a static SPA, deployable to any static host.
- **[`@stellar/stellar-sdk`](https://www.npmjs.com/package/@stellar/stellar-sdk)**
  does the heavy lifting: `contract.Client.from` fetches and decodes a deployed
  contract's spec over RPC, and `contract.Spec.fromWasm` reads the
  `contractspecv0` custom section out of raw `.wasm` bytes. Both yield the same
  `ScSpecEntry[]`, which [`src/model.ts`](src/model.ts) turns into a render-ready
  shape.

## Develop

```bash
npm install
npm run dev        # start the dev server
```

Other scripts:

```bash
npm run typecheck  # tsc --noEmit
npm test           # vitest: decodes the committed oracle.wasm fixture
npm run build      # production build into dist/
```

The test suite decodes the repository's own
[`tests/fixtures/oracle.wasm`](tests/fixtures) — the same fixture the Rust
`lumenscan` crate tests against — so the decoder is pinned to real contract
bytes rather than hand-built XDR, with no network needed.

## How the pieces fit

```
contract ID ─▶ contract.Client.from ─┐
                                      ├─▶ ScSpecEntry[] ─▶ buildInterface ─▶ <InterfaceView/>
 .wasm file ─▶ contract.Spec.fromWasm ┘        (model.ts)        (React)

contract ID ─▶ getContractWasmByContractId ─┐
                                             ├─▶ metaFromWasm ─▶ <MetaView/>
 .wasm file ─────────────── bytes ───────────┘   (meta-decode.ts)   (React)
```

| File | Responsibility |
| --- | --- |
| [`src/networks.ts`](src/networks.ts) | Network list and a cheap, SDK-free contract-ID shape check (initial bundle) |
| [`src/inspect.ts`](src/inspect.ts) | Get spec entries and raw WASM, from the network or a `.wasm` file (SDK; loaded on demand) |
| [`src/model.ts`](src/model.ts) | Decode `ScSpecEntry[]` into the view model; name types like the CLI |
| [`src/meta.ts`](src/meta.ts) | The metadata model: plain types and helpers, SDK-free |
| [`src/meta-decode.ts`](src/meta-decode.ts) | Decode `contractmetav0` / `contractenvmetav0` out of WASM (SDK; loaded on demand) |
| [`src/InterfaceView.tsx`](src/InterfaceView.tsx) | Render the decoded interface |
| [`src/MetaView.tsx`](src/MetaView.tsx) | Render the decoded metadata |
| [`src/App.tsx`](src/App.tsx) | The form, network selection, and state |

### Loading

The `@stellar/stellar-sdk` is large — around two thirds of the compiled code —
and nothing on screen needs it until an inspection runs. So the SDK-backed
modules ([`src/inspect.ts`](src/inspect.ts) and
[`src/meta-decode.ts`](src/meta-decode.ts)) are pulled in with dynamic
`import()` from [`src/App.tsx`](src/App.tsx), only when a lookup starts.
Everything the first paint needs — the form, the network list, the view
components, the type model — is SDK-free and stays in the entry chunk. The
result: the initial download is about **240 KB** of JavaScript instead of
**~910 KB**, with the SDK fetched in the background on the first inspection.
The type model reaches the SDK only through `import type`, which erases at
build time, so naming XDR shapes costs the entry chunk nothing.

## Deploy

Pushing to `main` builds and publishes the app to GitHub Pages automatically —
see [`.github/workflows/pages.yml`](.github/workflows/pages.yml). The live site
is:

**<https://lumenanvil.github.io/lumenscan-web/>**

`npm run build` emits a static `dist/` you can host anywhere. For a project site
served from a sub-path, set the base path at build time so assets resolve under
it (the Pages workflow passes `/lumenscan-web/`):

```bash
BASE_PATH=/lumenscan-web/ npm run build
```

## Scope and next steps

A deliberately small core, with room to grow.

The initial bundle is now kept small by loading the SDK on demand — see
[Loading](#loading) above; the entry chunk is about 240 KB rather than ~910 KB.

Contract metadata is now shown: the `contractmetav0` entries (SDK version and
any other `contractmeta!` the contract records) and the `contractenvmetav0`
environment interface version appear in a **Meta** section below the interface,
matching the CLI's `meta` view. It is read straight from the WASM custom
sections — see [`src/meta-decode.ts`](src/meta-decode.ts).

### Shareable links

A network inspection is captured in the URL as
`?contract=<id>&network=<testnet|mainnet>`, and the **Copy link** button copies
it. Opening such a link pre-fills the form and inspects automatically, so an
inspection can be bookmarked or shared. File inspections stay local and have no
link. The parse/build round trip lives in [`src/share.ts`](src/share.ts) and is
unit-tested.
