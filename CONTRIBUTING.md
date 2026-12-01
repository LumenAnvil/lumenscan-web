# Contributing to lumenscan-web

Thanks for helping out. The app is a TypeScript + React + Vite single-page application; there is no backend and no build server — `npm run build` produces a static site.

## Getting set up

```bash
git clone https://github.com/LumenAnvil/lumenscan-web
cd lumenscan-web
npm ci
npm run dev      # starts Vite dev server on http://localhost:5173
```

Node 22 is what CI uses. Earlier versions may work but are untested.

## Before opening a pull request

```bash
npm run typecheck   # tsc --noEmit: must pass with zero errors
npm test            # vitest run: all tests must pass
npm run build       # production build must succeed without warnings
```

All three must be clean. If the build emits TypeScript errors, the PR will not pass CI.

## Project structure

```
src/
  components/     React components (ContractView, FileDropZone, …)
  lib/
    decode.ts     XDR decoder: turns contractspecv0 bytes into plain objects
    rpc.ts        Stellar RPC wrappers (getLedgerEntries, getContractWasm)
    parse.ts      WASM custom section extraction
  App.tsx
  main.tsx
fixtures/         Committed .wasm files used in unit tests (no network needed)
```

The decoder (`src/lib/decode.ts`) is the core logic. It maps the XDR `SCSpecEntry` union onto a plain-object AST that the components render. If you are fixing a display bug, start there.

## Working on a contract metadata feature

The `contractmetav0` custom section holds a stream of `SCMetaEntry` XDR, separate from `contractspecv0`. The XDR types are in `@stellar/stellar-base`. The decode path for specs lives in `src/lib/decode.ts`; a metadata decoder would live alongside it. See issue [#5](https://github.com/LumenAnvil/lumenscan-web/issues/5) for context.

## Code style

- TypeScript strict mode is on (`"strict": true` in `tsconfig.json`). Every type must be explicit or inferable.
- No `any`. Use `unknown` and narrow it.
- Keep components small and stateless where possible. Side effects belong in `src/lib/`, not in components.
- Prefer named exports over default exports for everything except the top-level `App`.

## Testing

Tests live alongside the files they test (`*.test.ts`). The test runner is Vitest with `jsdom`. The decoder tests run against committed `.wasm` fixtures so they need no network — adding a new XDR type means adding a fixture.

## Reporting problems

If the app displays a contract incorrectly, please include:
- The contract ID (or the `.wasm` file, if you have it)
- Which field is wrong (function name, type, return type)
- What you expected to see

## License

Contributions are licensed under Apache-2.0, matching the project.
