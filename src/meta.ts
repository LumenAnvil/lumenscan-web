// Decoding a contract's embedded metadata.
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
// This mirrors the `Meta` the Rust `lumenscan` crate prints, so the web output
// reads the same. Sections are parsed out of the raw WASM bytes directly, which
// avoids compiling the module — browsers cap synchronous `WebAssembly.Module`
// compilation at 4 KiB, and most contracts are larger.

import { xdr } from "@stellar/stellar-sdk";
import { Reader } from "@stellar/js-xdr";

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

// Enough of a js-xdr generated type to read a stream of it: the same two members
// the SDK's own stream decoder uses. The SDK does not export that decoder, and
// its `xdr` typings do not surface these members, so we name them here and cast.
interface Streamable<T> {
  name: string;
  schema: { name?: string; _read(reader: Reader, path: string): unknown };
  fromXdrObject(obj: unknown): T;
}

/** Decode a concatenated XDR stream of one type, reading until the bytes run out. */
function decodeStream<T>(type: Streamable<T>, bytes: Uint8Array): T[] {
  const reader = new Reader(bytes);
  const path = type.schema.name ?? type.name;
  const out: T[] = [];
  while (reader.remaining > 0) {
    out.push(type.fromXdrObject(type.schema._read(reader, path)));
  }
  return out;
}

/**
 * Pull every WASM custom section out of `bytes`, keyed by name.
 *
 * A minimal reader of the WASM binary format: it walks the section list and
 * collects the payload of each custom (id 0) section. It does not validate or
 * compile the module, so it works for a contract of any size and never executes
 * anything.
 */
function wasmCustomSections(bytes: Uint8Array): Map<string, Uint8Array[]> {
  const sections = new Map<string, Uint8Array[]>();
  let offset = 0;

  const read = (length: number): Uint8Array => {
    if (offset + length > bytes.byteLength) {
      throw new Error("not valid WebAssembly: read past the end of the module");
    }
    const slice = bytes.subarray(offset, offset + length);
    offset += length;
    return slice;
  };

  // LEB128 unsigned, as the WASM format encodes section lengths and name lengths.
  const readVarUint32 = (): number => {
    let value = 0;
    let shift = 0;
    for (;;) {
      const byte = read(1)[0];
      value |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) break;
      shift += 7;
      if (shift >= 32) {
        throw new Error("not valid WebAssembly: malformed LEB128 value");
      }
    }
    return value >>> 0;
  };

  if ([...read(4)].join() !== "0,97,115,109") {
    throw new Error("not valid WebAssembly: wrong magic number");
  }
  if ([...read(4)].join() !== "1,0,0,0") {
    throw new Error("not valid WebAssembly: unsupported version");
  }

  const nameDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

  while (offset < bytes.byteLength) {
    const sectionId = read(1)[0];
    const sectionLength = readVarUint32();
    const start = offset;

    if (sectionId === 0) {
      const nameLength = readVarUint32();
      if (nameLength > 0 && offset + nameLength <= start + sectionLength) {
        const nameBytes = read(nameLength);
        const payload = read(sectionLength - (offset - start));
        try {
          const name = nameDecoder.decode(nameBytes);
          sections.set(name, (sections.get(name) ?? []).concat(payload));
        } catch {
          // A custom section whose name is not valid UTF-8 is not one of ours.
        }
      }
    }

    offset = start + sectionLength;
  }

  return sections;
}

/** Decode a contract's metadata from the bytes of its WASM. */
export function metaFromWasm(bytes: Uint8Array): Meta {
  const sections = wasmCustomSections(bytes);
  const meta = emptyMeta();

  for (const section of sections.get("contractmetav0") ?? []) {
    for (const entry of decodeStream(
      xdr.ScMetaEntry as unknown as Streamable<xdr.ScMetaEntry>,
      section,
    )) {
      // The only variant is `scMetaV0`, a `{ key, val }` pair.
      const v0 = (entry as unknown as { value: { key: unknown; val: unknown } })
        .value;
      meta.entries.push({ key: String(v0.key), value: String(v0.val) });
    }
  }

  for (const section of sections.get("contractenvmetav0") ?? []) {
    for (const entry of decodeStream(
      xdr.ScEnvMetaEntry as unknown as Streamable<xdr.ScEnvMetaEntry>,
      section,
    )) {
      // The interface-version arm is currently the only kind; a future kind
      // would not carry `protocol`, so read defensively and skip if absent.
      const arm = (
        entry as unknown as {
          value?: { protocol?: number; preRelease?: number };
        }
      ).value;
      if (arm && typeof arm.protocol === "number") {
        meta.interfaceVersion = {
          protocol: arm.protocol,
          preRelease: typeof arm.preRelease === "number" ? arm.preRelease : 0,
        };
      }
    }
  }

  return meta;
}
