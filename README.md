# Renaiss Gacha Merkle Proof Verifier

1. replace your downloaded JSON file with `gacha-merkle-proof.json` in the root of this folder.
2. in you preferred terminal, run `pnpm install`, then `pnpm start`

You can also pass a path directly: `pnpm start path/to/verification-....json`

## What the two checks mean

- **Merkle proof valid** — pure maths, runs offline. Proves your card is committed
  to the merkle root written in the JSON file.
- **Merkle roots match** — reads `getMerkleRoot(packId)` from the TokenVendingMachine
  on BSC and compares it to the root in the JSON. Proves that root is the one Renaiss
  actually committed on-chain.

## Gacha V2 packs

Files containing `"merkleSystem": "v2"` come from Gacha V2. The default address
`0xAAb5F5FA75437a6e9E7004c12C9c56CdA4b4885A` is the **V1** TokenVendingMachine, so
V2 packs revert with `MerkleRootNotSet()` and only the offline proof check can run.
Once you have the V2 contract address:

```
TOKEN_VENDING_MACHINE_ADDRESS=0x... pnpm start
```

`BSC_RPC_URL=https://... ` can also be set if the default public RPC is rate-limiting.
