// Network definitions and a cheap, SDK-free contract-ID shape check.
//
// This module is deliberately free of any `@stellar/stellar-sdk` import so it
// can sit in the initial bundle: the app needs the network list to render its
// form, and a quick shape check to decide whether a typed ID is worth a lookup,
// long before the heavy SDK is pulled in (see inspect.ts, loaded on demand).

export interface Network {
  id: string;
  label: string;
  rpcUrl: string;
  passphrase: string;
}

// Passphrases are the canonical Stellar network identifiers; the default RPC
// URLs are the public endpoints. Both can be overridden in the UI.
export const NETWORKS: Network[] = [
  {
    id: "testnet",
    label: "Testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    passphrase: "Test SDF Network ; September 2015",
  },
  {
    id: "mainnet",
    label: "Mainnet",
    rpcUrl: "https://mainnet.sorobanrpc.com",
    passphrase: "Public Global Stellar Network ; September 2015",
  },
];

/**
 * A cheap, allocation-light check for the *shape* of a contract ID: a leading
 * `C` followed by 55 base32 (RFC 4648, no padding) characters, 56 in all.
 *
 * This is not the authoritative check — it does not verify the version byte or
 * the CRC16 checksum. `StrKey.isValidContract` in inspect.ts does, but that
 * lives in the lazily loaded SDK chunk. This lets the UI reject obvious
 * non-IDs without paying to load the SDK; a shape-valid but checksum-invalid
 * ID is caught by `fetchContractSpec` once the SDK is in hand.
 */
export function looksLikeContractId(id: string): boolean {
  return /^C[A-Z2-7]{55}$/.test(id.trim());
}
