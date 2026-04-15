// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {Upgrades} from "openzeppelin-foundry-upgrades/Upgrades.sol";

/// @title UpgradeKraitVault
/// @notice Upgrades an existing KraitVault proxy to a new implementation.
///         Run with:
///           forge script script/UpgradeKraitVault.s.sol --rpc-url $RPC_URL --private-key $DEPLOYER_PRIVATE_KEY --broadcast --ffi
contract UpgradeKraitVault is Script {
    function run(address proxy) external {
        vm.startBroadcast();

        // Validates storage layout compatibility and deploys new implementation
        Upgrades.upgradeProxy(proxy, "KraitVault.sol", "");

        vm.stopBroadcast();
    }
}
