export const TokenVendingMachineABI = [
  {
    type: "function",
    inputs: [{ name: "packId", internalType: "bytes32", type: "bytes32" }],
    name: "getMerkleRoot",
    outputs: [{ name: "", internalType: "bytes32", type: "bytes32" }],
    stateMutability: "view",
  },
] as const;
