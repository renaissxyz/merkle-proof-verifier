import { existsSync, readFileSync } from "fs";
import { createPublicClient, http } from "viem";
import { bsc } from "viem/chains";
import { verifyMerkleProof } from "./merkle-utils";
import { TokenVendingMachineABI } from "./TokenVendingMachine";

// V1 ("Gacha V1") TokenVendingMachine. Gacha V2 packs are registered on a
// different contract - override with TOKEN_VENDING_MACHINE_ADDRESS once you
// have the V2 address.
const tokenVendingMachineAddress = (process.env.TOKEN_VENDING_MACHINE_ADDRESS ??
  "0xAAb5F5FA75437a6e9E7004c12C9c56CdA4b4885A") as `0x${string}`;

// Create public client
const publicClient = createPublicClient({
  chain: bsc,
  transport: http(process.env.BSC_RPC_URL),
});

interface GachaMerkleProof {
  merkleSystem?: string;
  gachaPackId: string;
  gachaPackMerkleRoot: string;
  cardTokenId: string;
  merkleLeafSalt: string;
  proof: string[];
}

async function main() {
  try {
    // 1. Read gacha-merkle-proof.json
    let jsonFilePath = process.argv[2] ?? "gacha-merkle-proof.json";
    if (!existsSync(jsonFilePath)) {
      jsonFilePath = "gacha-merkle-proof.example.json";
      console.log(`gacha-merkle-proof.json not found, using ${jsonFilePath} instead`);
    }
    console.log(`Reading ${jsonFilePath}...`);
    const jsonData = readFileSync(jsonFilePath, "utf-8");
    const data: GachaMerkleProof = JSON.parse(jsonData);

    console.log("Data loaded:");
    console.log(`  Merkle system: ${data.merkleSystem ?? "v1 (field absent)"}`);
    console.log(`  Pack ID: ${data.gachaPackId}`);
    console.log(`  Merkle Root (JSON): ${data.gachaPackMerkleRoot}`);
    console.log(`  Token ID: ${data.cardTokenId}`);
    console.log(`  Salt: ${data.merkleLeafSalt}`);
    console.log(`  Proof length: ${data.proof.length}`);

    // 2. Verify the merkle proof itself. This is pure maths - do it first so a
    //    chain/RPC problem can never stop you from checking the proof.
    console.log("\nVerifying merkle proof (offline)...");
    const isValid = verifyMerkleProof(
      data.gachaPackMerkleRoot,
      data.proof,
      data.cardTokenId,
      data.merkleLeafSalt,
    );

    if (isValid) {
      console.log("✅ Merkle proof is valid! (card is committed to the root in this file)");
    } else {
      console.log("❌ Merkle proof is invalid!");
    }

    // 3. Get the merkle root using pack id on chain
    console.log(`\nFetching merkle root from chain (${tokenVendingMachineAddress})...`);
    let onChainMerkleRoot: string | undefined;
    let chainError: string | undefined;
    try {
      onChainMerkleRoot = (await publicClient.readContract({
        address: tokenVendingMachineAddress,
        abi: TokenVendingMachineABI,
        functionName: "getMerkleRoot",
        args: [data.gachaPackId as `0x${string}`],
      })) as string;
      console.log(`  Merkle Root (On-chain): ${onChainMerkleRoot}`);
    } catch (error: any) {
      chainError = error?.shortMessage ?? error?.message ?? String(error);
      // viem surfaces the decoded custom-error name in metaMessages / the cause
      // chain, not in shortMessage - search the whole error for it.
      const haystack = [chainError, error?.message, ...(error?.metaMessages ?? [])].join("\n");
      const notSet = /MerkleRootNotSet|0x9f8a28f2/.test(haystack);
      console.log(`⚠️  Could not read the root from chain: ${notSet ? "MerkleRootNotSet()" : chainError}`);
      if (notSet) {
        console.log(
          `     This pack has no merkle root on ${tokenVendingMachineAddress}.\n` +
            `     ${data.merkleSystem && data.merkleSystem !== "v1"
              ? `This file is merkleSystem "${data.merkleSystem}", but that address is the Gacha V1\n     TokenVendingMachine. Ask Renaiss for the V2 contract address and re-run with:\n       TOKEN_VENDING_MACHINE_ADDRESS=0x... pnpm start`
              : `Check that the pack ID is correct.`}`,
        );
      }
    }

    // 4. Compare the merkle root in JSON vs on chain
    let rootsMatch: boolean | undefined;
    if (onChainMerkleRoot) {
      console.log("\nComparing merkle roots...");
      rootsMatch =
        data.gachaPackMerkleRoot.toLowerCase() === onChainMerkleRoot.toLowerCase();

      if (rootsMatch) {
        console.log("✅ Merkle roots match!");
      } else {
        console.log("❌ Merkle roots do NOT match!");
        console.log(`  JSON root: ${data.gachaPackMerkleRoot}`);
        console.log(`  On-chain root: ${onChainMerkleRoot}`);
      }
    }

    // Summary
    console.log("\n=== Summary ===");
    console.log(`Merkle proof valid: ${isValid ? "✅" : "❌"}`);
    console.log(
      `Merkle roots match: ${rootsMatch === undefined ? "⚠️  not checked (root unavailable on chain)" : rootsMatch ? "✅" : "❌"}`,
    );

    process.exit(isValid && rootsMatch !== false ? 0 : 1);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

main();
