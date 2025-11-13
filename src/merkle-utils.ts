import { encodePacked, keccak256 } from "viem";
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";

export const generateLeaf = (tokenId: string, salt: string) => {
  const innerHash = keccak256(
    encodePacked(["uint256", "uint256"], [BigInt(tokenId), BigInt(salt)]),
  );
  const leaf = keccak256(encodePacked(["bytes32"], [innerHash]));
  return leaf;
};

export const generateMerkleTree = (tokenIds: string[], salts: string[]) => {
  if (tokenIds.length !== salts.length) {
    throw new Error("tokenIds and salts must have the same length");
  }

  // Generate leaves with salt - explicitly type as tuple array
  const values: [string, string][] = tokenIds.map((tokenId, index) => [
    tokenId,
    salts[index] ?? "",
  ]);

  // Create merkle tree with ["uint256", "uint256"] encoding
  const tree = StandardMerkleTree.of(values, ["uint256", "uint256"]);

  return tree as StandardMerkleTree<["uint256", "uint256"]>;
};

export const getMerkleProofFromTree = (
  tree: StandardMerkleTree<["uint256", "uint256"]>,
  targetTokenId: string,
  targetSalt: string,
) => {
  // Iterate through entries to find the matching tokenId and salt
  for (const [i, v] of tree.entries()) {
    if (v[0] === targetTokenId && v[1] === targetSalt) {
      return tree.getProof(i);
    }
  }

  throw new Error("Token ID and salt not found in tree");
};

export const verifyMerkleProof = (
  root: string,
  proof: string[],
  tokenId: string,
  salt: string,
): boolean => {
  const values = [tokenId, salt];
  return StandardMerkleTree.verify(
    root,
    ["uint256", "uint256"] as const,
    values,
    proof,
  );
};
