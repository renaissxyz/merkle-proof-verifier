export const TokenVendingMachineABI = [
  {
    type: "function",
    inputs: [{ name: "packId", internalType: "bytes32", type: "bytes32" }],
    name: "getMerkleRoot",
    outputs: [{ name: "", internalType: "bytes32", type: "bytes32" }],
    stateMutability: "view",
  },
  // Thrown by getMerkleRoot when the pack has no root registered on this
  // contract - e.g. a Gacha V2 pack queried against the V1 vending machine.
  { type: "error", inputs: [], name: "MerkleRootNotSet" },
] as const;
