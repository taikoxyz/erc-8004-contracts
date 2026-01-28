# Deploying ERC-8004 Contracts to Taiko Hoodi

## Prerequisites

- `OWNER_PRIVATE_KEY` in `.env` - private key for the owner address in MinimalUUPS.sol
- `TAIKO_HOODI_RPC_URL` in `.env` - Taiko Hoodi RPC endpoint
- `TAIKO_HOODI_PRIVATE_KEY` in `.env` - private key for deployment (needs ETH for gas)

## Background

Since the owner in `MinimalUUPS.sol` was changed, the bytecode changed, which means:
- MinimalUUPS will deploy to a **different** CREATE2 address
- The existing vanity salts are now **invalid**
- New vanity salts must be calculated to get `0x8004A/B/C` addresses

## Step-by-Step Deployment

### Step 1: Recompile contracts

```bash
npx hardhat compile --force
```

### Step 2: Recalculate vanity salts

This finds new salts that produce `0x8004A/B/C` addresses with the new bytecode:

```bash
npx hardhat run scripts/find-vanity-salts-parallel.ts --network taiko
```

This will output:
- New `MinimalUUPS` address
- New salts for each proxy
- New `0x8004A/B/C` addresses

```
Vanity Proxy Salts Found!
================================================================================

MinimalUUPS Address: 0x498780724A5a04aDf24bE098D39c63c6E1E3817F

IdentityRegistry Proxy:
  Salt:     0x0000000000000000000000000000000000000000000000000000000000029154
  Address:  0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
  Init:     MinimalUUPS.initialize(0x0000000000000000000000000000000000000000)

ReputationRegistry Proxy:
  Salt:     0x0000000000000000000000000000000000000000000000000000000000136bff
  Address:  0x8004BeBB718920854944ADdDeB6e431E117bBc44
  Init:     MinimalUUPS.initialize(0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2)

ValidationRegistry Proxy:
  Salt:     0x000000000000000000000000000000000000000000000000000000000090b20a
  Address:  0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F
  Init:     MinimalUUPS.initialize(0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2)

================================================================================
```

### Step 3: Update deploy-vanity.ts

Update these constants in `scripts/deploy-vanity.ts` with the output from Step 2:

```typescript
const VANITY_SALTS = {
  identityRegistry: "0x..." as Hex,    // New salt from Step 2
  reputationRegistry: "0x..." as Hex,  // New salt from Step 2
  validationRegistry: "0x..." as Hex,  // New salt from Step 2
} as const;

const EXPECTED_ADDRESSES = {
  identityRegistry: "0x8004A...",      // New address from Step 2
  reputationRegistry: "0x8004B...",    // New address from Step 2
  validationRegistry: "0x8004C...",    // New address from Step 2
} as const;
```

### Step 4: Deploy to Taiko Hoodi

```bash
npx hardhat run scripts/deploy-vanity.ts --network taikohoodi
```

This deploys:
- MinimalUUPS placeholder
- Three vanity proxies pointing to MinimalUUPS
- Three real implementation contracts

```
================================================================================
Deployment Summary
================================================================================

Vanity Proxy Addresses:
  IdentityRegistry:     0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2 (0x8004A...)
  ReputationRegistry:   0x8004BeBB718920854944ADdDeB6e431E117bBc44 (0x8004B...)
  ValidationRegistry:   0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F (0x8004C...)

Implementation Addresses:
  IdentityRegistry:     0x5fccEB0b1Bc2bcFb0F087211bEeEF094C90C1313
  ReputationRegistry:   0xCAafad96d6e034d23FC61dE0593ee198272947C0
  ValidationRegistry:   0xda252Dd35A5D32Cb445c71a0Be4702a571071FEC

================================================================================
```

### Step 5: Generate pre-signed upgrade transactions

```bash
npx hardhat run scripts/generate-triple-presigned-upgrade.ts --network taikohoodi
```

This uses your `OWNER_PRIVATE_KEY` from `.env` to create signed upgrade transactions.

Output: `triple-presigned-upgrade-chain-167013.json`

```
================================================================================
✅ All 3 Transactions Signed
================================================================================

Output saved to: triple-presigned-upgrade-chain-167013.json

📦 PACKAGE:
  Transaction 1 (nonce 0): IdentityRegistry upgrade
  Transaction 2 (nonce 1): ReputationRegistry upgrade
  Transaction 3 (nonce 2): ValidationRegistry upgrade

  Total funding needed: 0.006302 ETH
  Owner address: 0x01ae790382bFE848DDbAF8045c309783C7F044a9

================================================================================
```

### Step 6: Broadcast the upgrades

```bash
npx hardhat run scripts/upgrade-vanity-presigned.ts --network taikohoodi
```

This broadcasts the pre-signed transactions to upgrade each proxy from MinimalUUPS to the real implementation.

```
================================================================================
Upgrading ERC-8004 Vanity Proxies (Pre-Signed Transactions)
================================================================================
Chain ID: 167013
Deployer: 0xf1df8bba0ea78542728ef8caa6744b1920bdd9e3

STEP 1: Checking Contract Deployment Status
================================================================================

Checking proxies...
  ✅ IdentityRegistry proxy deployed at 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
  ✅ ReputationRegistry proxy deployed at 0x8004BeBB718920854944ADdDeB6e431E117bBc44
  ✅ ValidationRegistry proxy deployed at 0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F

Checking implementations...
  ✅ IdentityRegistry implementation deployed at 0x5fccEB0b1Bc2bcFb0F087211bEeEF094C90C1313
  ✅ ReputationRegistry implementation deployed at 0xCAafad96d6e034d23FC61dE0593ee198272947C0
  ✅ ValidationRegistry implementation deployed at 0xda252Dd35A5D32Cb445c71a0Be4702a571071FEC

✅ All contracts are deployed

STEP 2: Checking Current Implementation Status
================================================================================

IdentityRegistry:
  Proxy: 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
  Current implementation: 0x498780724a5a04adf24be098d39c63c6e1e3817f
  Expected implementation: 0x5fccEB0b1Bc2bcFb0F087211bEeEF094C90C1313
  Status: ⚠️  Needs upgrade

ReputationRegistry:
  Proxy: 0x8004BeBB718920854944ADdDeB6e431E117bBc44
  Current implementation: 0x498780724a5a04adf24be098d39c63c6e1e3817f
  Expected implementation: 0xCAafad96d6e034d23FC61dE0593ee198272947C0
  Status: ⚠️  Needs upgrade

ValidationRegistry:
  Proxy: 0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F
  Current implementation: 0x498780724a5a04adf24be098d39c63c6e1e3817f
  Expected implementation: 0xda252Dd35A5D32Cb445c71a0Be4702a571071FEC
  Status: ⚠️  Needs upgrade

⚠️  Some proxies need upgrading. Checking for pre-signed transactions...

STEP 3: Loading Pre-Signed Transactions
================================================================================
Loading from: triple-presigned-upgrade-chain-167013.json

Package Details:
  Owner: 0x01ae790382bFE848DDbAF8045c309783C7F044a9
  Starting nonce: 0
  Transactions: 3
  Total funding: 0.006302 ETH
  Generated: 2026-01-28T10:54:54.453Z

✅ Pre-signed transactions loaded successfully

STEP 4: Broadcasting Pre-Signed Transactions
================================================================================
Total funding needed: 0.006302 ETH

Current owner balance: 0.010000 ETH
✅ Owner has sufficient balance

Broadcasting transactions...

Broadcasting IdentityRegistry upgrade...
  Transaction: 0x0b5b787380fe2572b2368f2580f76321af6fe40f4ce99cbc862bb7f6108ee5b0
Broadcasting ReputationRegistry upgrade...
  Transaction: 0x5f7ae4698f9f05c66d496d907381beeb1dea55f591fe3d432d6ef8bbfaff7233
Broadcasting ValidationRegistry upgrade...
  Transaction: 0xb7f479fbbf89b8b18d40d4b77e51ad968fe1b6b536cf6e9316e0f140ed9bc008

Waiting for confirmations...

Confirming IdentityRegistry...
  Block: 3627373
  Gas used: 140321
  Status: ✅ SUCCESS
Confirming ReputationRegistry...
  Block: 3627373
  Gas used: 47262
  Status: ✅ SUCCESS
Confirming ValidationRegistry...
  Block: 3627373
  Gas used: 47172
  Status: ✅ SUCCESS

STEP 5: Verifying Upgrades
================================================================================

IdentityRegistry:
  Current implementation: 0x5fcceb0b1bc2bcfb0f087211beeef094c90c1313
  Expected: 0x5fccEB0b1Bc2bcFb0F087211bEeEF094C90C1313
  Status: ✅ VERIFIED

ReputationRegistry:
  Current implementation: 0xcaafad96d6e034d23fc61de0593ee198272947c0
  Expected: 0xCAafad96d6e034d23FC61dE0593ee198272947C0
  Status: ✅ VERIFIED

ValidationRegistry:
  Current implementation: 0xda252dd35a5d32cb445c71a0be4702a571071fec
  Expected: 0xda252Dd35A5D32Cb445c71a0Be4702a571071FEC
  Status: ✅ VERIFIED

================================================================================
✅ ALL UPGRADES COMPLETED SUCCESSFULLY
================================================================================

All three proxies upgraded:
  ✅ IdentityRegistry
  ✅ ReputationRegistry
  ✅ ValidationRegistry
```

### Step 7: Verify deployment

```bash
npx hardhat run scripts/verify-vanity.ts --network taikohoodi
```

This verifies:
- All proxy addresses have code
- Contract versions are correct
- Ownership is correct
- Implementation addresses are correct
- Cross-registry references work

```
Verifying ERC-8004 Vanity Deployment
=====================================

1. Checking proxy addresses have code...
   ✅ identityRegistry: 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
   ✅ reputationRegistry: 0x8004BeBB718920854944ADdDeB6e431E117bBc44
   ✅ validationRegistry: 0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F

2. Checking contract versions...
   ✅ IdentityRegistry version: 1.1.0
   ✅ ReputationRegistry version: 1.1.0
   ✅ ValidationRegistry version: 1.1.0

3. Checking ownership...
   ✅ IdentityRegistry owner: 0x01ae790382bFE848DDbAF8045c309783C7F044a9
   ✅ ReputationRegistry owner: 0x01ae790382bFE848DDbAF8045c309783C7F044a9
   ✅ ValidationRegistry owner: 0x01ae790382bFE848DDbAF8045c309783C7F044a9

4. Checking implementation addresses...
   ✅ identityRegistry implementation: 0x5fcceb0b1bc2bcfb0f087211beeef094c90c1313
   ✅ reputationRegistry implementation: 0xcaafad96d6e034d23fc61de0593ee198272947c0
   ✅ validationRegistry implementation: 0xda252dd35a5d32cb445c71a0be4702a571071fec

5. Checking identity registry references...
   ✅ ReputationRegistry -> IdentityRegistry: 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
   ✅ ValidationRegistry -> IdentityRegistry: 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2

================================================================================
✅ ALL CHECKS PASSED
================================================================================

Deployment verified successfully!

Vanity Addresses:
  IdentityRegistry:     0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2
  ReputationRegistry:   0x8004BeBB718920854944ADdDeB6e431E117bBc44
  ValidationRegistry:   0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F
```

### Step 8: Verify contracts on Taikoscan

```
npx hardhat verify --network taikohoodi 0x498780724A5a04aDf24bE098D39c63c6E1E3817F 

npx hardhat verify --network taikohoodi 0x5fccEB0b1Bc2bcFb0F087211bEeEF094C90C1313
npx hardhat verify --network taikohoodi 0xCAafad96d6e034d23FC61dE0593ee198272947C0
npx hardhat verify --network taikohoodi 0xda252Dd35A5D32Cb445c71a0Be4702a571071FEC

npx hardhat verify --network taikohoodi --contract contracts/ERC1967Proxy.sol:ERC1967Proxy 0x8004Ac1BAA1Aa6B0D560a7Be6d32fe2f758b54f2 "0x498780724A5a04aDf24bE098D39c63c6E1E3817F" "0xc4d66de80000000000000000000000000000000000000000000000000000000000000000"

npx hardhat verify --network taikohoodi --contract contracts/ERC1967Proxy.sol:ERC1967Proxy 0x8004BeBB718920854944ADdDeB6e431E117bBc44 "0x498780724A5a04aDf24bE098D39c63c6E1E3817F" "0xc4d66de80000000000000000000000008004ac1baa1aa6b0d560a7be6d32fe2f758b54f2"

npx hardhat verify --network taikohoodi --contract contracts/ERC1967Proxy.sol:ERC1967Proxy 0x8004C0f2406207C77Ee28EBf7a2BC7F014fb013F "0x498780724A5a04aDf24bE098D39c63c6E1E3817F" "0xc4d66de80000000000000000000000008004ac1baa1aa6b0d560a7be6d32fe2f758b54f2"
```

## Quick Reference

| Step | Command |
|------|---------|
| 1. Compile | `npx hardhat compile --force` |
| 2. Find salts | `npx hardhat run scripts/find-vanity-salts-parallel.ts --network taikohoodi` |
| 3. Update | Edit `scripts/deploy-vanity.ts` with new salts/addresses |
| 4. Deploy | `npx hardhat run scripts/deploy-vanity.ts --network taikohoodi` |
| 5. Generate | `npx hardhat run scripts/generate-triple-presigned-upgrade.ts --network taikohoodi` |
| 6. Upgrade | `npx hardhat run scripts/upgrade-vanity-presigned.ts --network taikohoodi` |
| 7. Verify | `npx hardhat run scripts/verify-vanity.ts --network taikohoodi` |

## Taiko Hoodi Network Info

- **Chain ID:** 167013
- **RPC:** https://rpc.hoodi.taiko.xyz
- **Explorer:** https://hoodi.taikoscan.io
