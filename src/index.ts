import { existsSync, readFileSync } from "fs";
import { createPublicClient, http } from "viem";
import { bsc } from "viem/chains";
import { verifyMerkleProof } from "./merkle-utils";
import { TokenVendingMachineABI } from "./TokenVendingMachine";

const tokenVendingMachineAddress = "0xAAb5F5FA75437a6e9E7004c12C9c56CdA4b4885A" as const;

// Create public client
const publicClient = createPublicClient({
  chain: bsc,
  transport: http(),
});

interface GachaMerkleProof {
  gachaPackId: string;
  gachaPackMerkleRoot: string;
  cardTokenId: string;
  merkleLeafSalt: string;
  proof: string[];
}

async function main() {
  try {
    // 1. Read gacha-merkle-proof.json
    let jsonFilePath = "gacha-merkle-proof.json";
    if (!existsSync(jsonFilePath)) {
      jsonFilePath = "gacha-merkle-proof.example.json";
      console.log(`gacha-merkle-proof.json not found, using ${jsonFilePath} instead`);
    }
    console.log(`Reading ${jsonFilePath}...`);
    const jsonData = readFileSync(jsonFilePath, "utf-8");
    const data: GachaMerkleProof = JSON.parse(jsonData);
    
    console.log("Data loaded:");
    console.log(`  Pack ID: ${data.gachaPackId}`);
    console.log(`  Merkle Root (JSON): ${data.gachaPackMerkleRoot}`);
    console.log(`  Token ID: ${data.cardTokenId}`);
    console.log(`  Salt: ${data.merkleLeafSalt}`);
    console.log(`  Proof length: ${data.proof.length}`);

    // 2. Get the merkle root using pack id on chain
    console.log("\nFetching merkle root from chain...");
    const onChainMerkleRoot = await publicClient.readContract({
      address: tokenVendingMachineAddress,
      abi: TokenVendingMachineABI,
      functionName: "getMerkleRoot",
      args: [data.gachaPackId as `0x${string}`],
    });

    console.log(`  Merkle Root (On-chain): ${onChainMerkleRoot}`);

    // 3. Compare the merkle root in JSON vs on chain
    console.log("\nComparing merkle roots...");
    const rootsMatch = 
      data.gachaPackMerkleRoot.toLowerCase() === 
      (onChainMerkleRoot as string).toLowerCase();
    
    if (rootsMatch) {
      console.log("✅ Merkle roots match!");
    } else {
      console.log("❌ Merkle roots do NOT match!");
      console.log(`  JSON root: ${data.gachaPackMerkleRoot}`);
      console.log(`  On-chain root: ${onChainMerkleRoot}`);
    }

    // 4. Verify merkle proof
    console.log("\nVerifying merkle proof...");
    const isValid = verifyMerkleProof(
      data.gachaPackMerkleRoot,
      data.proof,
      data.cardTokenId,
      data.merkleLeafSalt,
    );

    if (isValid) {
      console.log("✅ Merkle proof is valid!");
    } else {
      console.log("❌ Merkle proof is invalid!");
    }

    // Summary
    console.log("\n=== Summary ===");
    console.log(`Merkle roots match: ${rootsMatch ? "✅" : "❌"}`);
    console.log(`Merkle proof valid: ${isValid ? "✅" : "❌"}`);
    
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

main();