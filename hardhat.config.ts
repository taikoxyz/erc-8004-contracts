import "@nomicfoundation/hardhat-ethers";

import type { HardhatUserConfig } from "hardhat/config";

import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import dotenv from "dotenv";

dotenv.config();

const config: HardhatUserConfig = {
  plugins: [hardhatToolboxViemPlugin],
  verify: {
    etherscan: {
      apiKey: process.env.ETHERSCAN_API_KEY || "",
    }
  },
  chainDescriptors: {
    1: {
      name: "Ethereum Mainnet",
      blockExplorers: {
        etherscan: {
          url: "https://etherscan.io",
          apiUrl: "https://api.etherscan.io/v2/api",
        }
      }
    },
    11155111: {
      name: "Sepolia",
      blockExplorers: {
        etherscan: {
          url: "https://sepolia.etherscan.io",
          apiUrl: "https://api.etherscan.io/v2/api",
        }
      }
    },
    167013: {
      name: "Taiko Hoodi",
      blockExplorers: {
        etherscan: {
          url: "https://hoodi.taikoscan.io/",
          apiUrl: "https://api.etherscan.io/v2/api",
        }
      }
    }
  },
  solidity: {
    profiles: {
      default: {
        version: "0.8.24",
        settings: {
          evmVersion: "shanghai",
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true,

        },
      },
      production: {
        version: "0.8.24",
        settings: {
          evmVersion: "shanghai",
          optimizer: {
            enabled: true,
            runs: 200,
          },
          viaIR: true,
        },
      },
    },
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1",
    },
    hardhatOp: {
      type: "edr-simulated",
      chainType: "op",
    },
    anvil: {
      type: "http",
      chainId: 31337,
      chainType: "l1",
      url: "http://127.0.0.1:8545",
      accounts: [
        // Anvil's account #0 private key
        "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
      ],
    },
    ...(process.env.SEPOLIA_RPC_URL ? {
      sepolia: {
        type: "http",
        chainType: "l1",
        url: process.env.SEPOLIA_RPC_URL,
        accounts: process.env.SEPOLIA_PRIVATE_KEY ? [process.env.SEPOLIA_PRIVATE_KEY] : [],
      },
    } : {}),
    ...(process.env.MAINNET_RPC_URL ? {
      mainnet: {
        type: "http",
        chainType: "l1",
        url: process.env.MAINNET_RPC_URL,
        accounts: process.env.MAINNET_PRIVATE_KEY ? [process.env.MAINNET_PRIVATE_KEY] : [],
      },
    } : {}),
    ...(process.env.TAIKO_HOODI_RPC_URL ? {
      taikohoodi: {
        type: "http",
        chainId: 167013,
        chainType: "op",
        url: process.env.TAIKO_HOODI_RPC_URL,
        accounts: process.env.TAIKO_HOODI_PRIVATE_KEY ? [process.env.TAIKO_HOODI_PRIVATE_KEY] : [],
      },
    } : {}),
  },
};

export default config;
