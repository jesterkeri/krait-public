// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./KraitVault.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/// @title KraitVaultFactory
/// @notice Deploys new KraitVault UUPS proxies for users. Each user gets one vault per token.
contract KraitVaultFactory {
    // ===== State =====

    /// @notice The KraitVault implementation that all proxies delegate to.
    address public implementation;

    /// @notice Maps user => token => vault proxy address
    mapping(address => mapping(address => address)) public vaults;

    /// @notice All vaults ever created (for enumeration)
    address[] public allVaults;

    // ===== Events =====
    event VaultCreated(
        address indexed owner,
        address indexed token,
        address vault,
        address trader
    );

    // ===== Errors =====
    error VaultAlreadyExists();

    // ===== Constructor =====
    constructor(address _implementation) {
        implementation = _implementation;
    }

    // ===== Create =====

    /// @notice Create a new vault for a specific token. Deploys a UUPS proxy.
    /// @param trader The address authorized to trade (agent wallet).
    /// @param token The ERC20 token this vault holds.
    /// @param maxTradeBps Max single trade size in basis points of vault balance.
    /// @param dailyLossLimitBps Max daily loss in basis points before halting.
    /// @param drawdownHaltBps Max drawdown from peak in basis points before halting.
    /// @param timelockDuration Withdrawal timelock in seconds. 0 = disabled, otherwise 12–24 hours.
    function createVault(
        address trader,
        address token,
        uint256 maxTradeBps,
        uint256 dailyLossLimitBps,
        uint256 drawdownHaltBps,
        uint256 timelockDuration
    ) external returns (address) {
        if (vaults[msg.sender][token] != address(0)) revert VaultAlreadyExists();

        bytes memory initData = abi.encodeCall(
            KraitVault.initialize,
            (msg.sender, trader, token, maxTradeBps, dailyLossLimitBps, drawdownHaltBps, timelockDuration)
        );

        ERC1967Proxy proxy = new ERC1967Proxy(implementation, initData);

        address vaultAddr = address(proxy);
        vaults[msg.sender][token] = vaultAddr;
        allVaults.push(vaultAddr);

        emit VaultCreated(msg.sender, token, vaultAddr, trader);

        return vaultAddr;
    }

    // ===== View =====

    /// @notice Get a user's vault for a specific token.
    function getVault(address user, address token) external view returns (address) {
        return vaults[user][token];
    }

    /// @notice Total number of vaults created.
    function totalVaults() external view returns (uint256) {
        return allVaults.length;
    }
}
