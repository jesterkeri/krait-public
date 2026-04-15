// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/KraitVault.sol";
import "../src/KraitVaultFactory.sol";
import {Upgrades} from "openzeppelin-foundry-upgrades/Upgrades.sol";

/// @title DeployKraitVault
/// @notice Deploys the KraitVault implementation and KraitVaultFactory.
///         Run with:
///           forge script script/DeployKraitVault.s.sol --rpc-url $BASE_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY --broadcast --ffi
///           forge script script/DeployKraitVault.s.sol --rpc-url $MONAD_RPC_URL --private-key $DEPLOYER_PRIVATE_KEY --broadcast --ffi
contract DeployKraitVault is Script {
    function run() external {
        // Validate storage layout before deploying
        Upgrades.validateImplementation("KraitVault.sol");

        vm.startBroadcast();

        // 1. Deploy KraitVault implementation (initializers disabled in constructor)
        KraitVault implementation = new KraitVault();
        console.log("KraitVault implementation:", address(implementation));

        // 2. Deploy KraitVaultFactory with implementation address
        KraitVaultFactory factory = new KraitVaultFactory(address(implementation));
        console.log("KraitVaultFactory:", address(factory));

        vm.stopBroadcast();
    }
}
