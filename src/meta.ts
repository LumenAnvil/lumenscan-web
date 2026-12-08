// The contract-metadata model: plain types and helpers, SDK-free.
//
// A Soroban contract carries two metadata sections in its WASM alongside the
// `contractspecv0` interface that model.ts decodes:
//
//   - `contractmetav0`     — a stream of `ScMetaEntry` key/value pairs, the
//                            `contractmeta!` entries a contract declares (SDK
//                            version, and anything else it chooses to record).
//   - `contractenvmetav0`  — a stream of `ScEnvMetaEntry`, carrying the
//                            environment interface version the contract was
//                            built against.
//
// The decoder that reads those sections out of raw WASM lives in meta-decode.ts
// and pulls in the SDK; it is loaded on demand. These types and helpers carry
// no SDK dependency so the view layer can name a `Meta` without that cost.

export interface MetaEntry {
  key: string;
  value: string;
}

export interface InterfaceVersion {
  protocol: number;
  preRelease: number;
}

export interface Meta {
  entries: MetaEntry[];
  // The environment interface version, when the contract records one.
  interfaceVersion: InterfaceVersion | null;
}

export function emptyMeta(): Meta {
  return { entries: [], interfaceVersion: null };
}

export function isEmptyMeta(m: Meta): boolean {
  return m.entries.length === 0 && m.interfaceVersion === null;
}
