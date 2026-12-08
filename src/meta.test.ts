import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { metaFromWasm } from "./meta-decode";
import { emptyMeta, isEmptyMeta } from "./meta";

// Decode the metadata of the same committed fixture model.test.ts uses, so the
// metadata decoder is pinned to real contract bytes, not hand-built XDR. The
// expected values match what the Rust `lumenscan` crate prints for it.
function oracleMeta() {
  const path = fileURLToPath(
    new URL("../tests/fixtures/oracle.wasm", import.meta.url),
  );
  return metaFromWasm(new Uint8Array(readFileSync(path)));
}

describe("metaFromWasm on the oracle fixture", () => {
  it("decodes the environment interface version", () => {
    const meta = oracleMeta();
    expect(meta.interfaceVersion).toEqual({ protocol: 21, preRelease: 0 });
  });

  it("decodes the contractmeta key/value entries", () => {
    const { entries } = oracleMeta();
    const byKey = Object.fromEntries(entries.map((e) => [e.key, e.value]));
    expect(byKey["rsver"]).toBe("1.95.0");
    expect(byKey["rssdkver"]).toBe(
      "21.6.0#f57d2454e520ae11dc9c8d55db610557a24a556e",
    );
  });

  it("reports a non-empty meta", () => {
    expect(isEmptyMeta(oracleMeta())).toBe(false);
  });
});

describe("meta helpers", () => {
  it("treats a freshly built meta as empty", () => {
    expect(isEmptyMeta(emptyMeta())).toBe(true);
  });

  it("rejects bytes that are not WebAssembly", () => {
    expect(() => metaFromWasm(new Uint8Array([1, 2, 3, 4]))).toThrow(
      /WebAssembly/,
    );
  });
});
