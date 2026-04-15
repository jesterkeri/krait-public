// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/KraitVault.sol";
import "../src/KraitVaultFactory.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

/// @dev Simple ERC20 for testing
contract MockToken is ERC20 {
    constructor() ERC20("Mock USDC", "mUSDC") {
        _mint(msg.sender, 1_000_000e18);
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

/// @dev V2 implementation for upgrade tests
contract KraitVaultV2 is KraitVault {
    function version() external pure override returns (uint256) {
        return 2;
    }
}

contract KraitVaultTest is Test {
    KraitVault impl;
    KraitVaultFactory factory;
    MockToken token;
    KraitVault vault;

    address owner = address(0xA);
    address trader = address(0xB);
    address nobody = address(0xC);

    // Risk: 2% max trade, 5% daily loss, 15% drawdown
    uint256 maxTradeBps = 200;
    uint256 dailyLossLimitBps = 500;
    uint256 drawdownHaltBps = 1500;
    uint256 timelockDuration = 12 hours;

    function setUp() public {
        // Deploy token and mint to owner
        vm.startPrank(owner);
        token = new MockToken();

        // Deploy implementation (initializers disabled)
        impl = new KraitVault();

        // Deploy factory with implementation
        factory = new KraitVaultFactory(address(impl));

        // Create vault via factory (deploys UUPS proxy)
        address vaultAddr = factory.createVault(
            trader,
            address(token),
            maxTradeBps,
            dailyLossLimitBps,
            drawdownHaltBps,
            timelockDuration
        );
        vault = KraitVault(vaultAddr);

        // Approve vault to spend owner's tokens
        token.approve(address(vault), type(uint256).max);
        vm.stopPrank();
    }

    // ================================================================
    // ===== UUPS Proxy Tests =====
    // ================================================================

    function test_proxy_cannotReinitialize() public {
        vm.prank(owner);
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        vault.initialize(owner, trader, address(token), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, timelockDuration);
    }

    function test_proxy_cannotInitImplementationDirectly() public {
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        impl.initialize(owner, trader, address(token), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, timelockDuration);
    }

    function test_proxy_ownerCanUpgrade() public {
        KraitVaultV2 implV2 = new KraitVaultV2();

        vm.prank(owner);
        vault.upgradeToAndCall(address(implV2), "");

        // Cast to V2 and verify new function works
        KraitVaultV2 vaultV2 = KraitVaultV2(address(vault));
        assertEq(vaultV2.version(), 2);

        // Existing state is preserved
        assertEq(vaultV2.owner(), owner);
        assertEq(vaultV2.trader(), trader);
        assertEq(address(vaultV2.token()), address(token));
    }

    function test_proxy_nonOwnerCannotUpgrade() public {
        KraitVaultV2 implV2 = new KraitVaultV2();

        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.upgradeToAndCall(address(implV2), "");
    }

    // ================================================================
    // ===== Deposit =====
    // ================================================================

    function test_deposit() public {
        vm.prank(owner);
        vault.deposit(1000e18);

        assertEq(vault.vaultBalance(), 1000e18);
        assertEq(vault.peakBalance(), 1000e18);
    }

    function test_deposit_notOwner_reverts() public {
        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.deposit(1000e18);
    }

    function test_deposit_zeroAmount_reverts() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.ZeroAmount.selector);
        vault.deposit(0);
    }

    // ================================================================
    // ===== Whitelist =====
    // ================================================================

    function test_whitelist_ownerAutoWhitelisted() public view {
        assertTrue(vault.whitelisted(owner));
        assertEq(vault.whitelistCount(), 1);
    }

    function test_whitelist_addAddress() public {
        address newAddr = address(0xD);
        vm.prank(owner);
        vault.addToWhitelist(newAddr);

        assertTrue(vault.whitelisted(newAddr));
        assertEq(vault.whitelistCount(), 2);
    }

    function test_whitelist_removeAddress() public {
        address newAddr = address(0xD);
        vm.startPrank(owner);
        vault.addToWhitelist(newAddr);
        vault.removeFromWhitelist(newAddr);
        vm.stopPrank();

        assertFalse(vault.whitelisted(newAddr));
        assertEq(vault.whitelistCount(), 1);
    }

    function test_whitelist_cannotRemoveOwner() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.CannotRemoveOwner.selector);
        vault.removeFromWhitelist(owner);
    }

    function test_whitelist_cannotAddDuplicate() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.AlreadyWhitelisted.selector);
        vault.addToWhitelist(owner); // owner is already whitelisted
    }

    function test_whitelist_cannotRemoveNonWhitelisted() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.NotWhitelisted.selector);
        vault.removeFromWhitelist(nobody);
    }

    function test_whitelist_notOwner_reverts() public {
        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.addToWhitelist(nobody);
    }

    function test_whitelist_capAt10() public {
        vm.startPrank(owner);
        // Owner is already #1. Add 9 more to reach cap of 10.
        for (uint256 i = 1; i <= 9; i++) {
            vault.addToWhitelist(address(uint160(0x100 + i)));
        }
        assertEq(vault.whitelistCount(), 10);

        // 11th should revert
        vm.expectRevert(KraitVault.WhitelistFull.selector);
        vault.addToWhitelist(address(uint160(0x200)));
        vm.stopPrank();
    }

    // ================================================================
    // ===== Withdraw (Timelock) =====
    // ================================================================

    function test_withdraw_requestAndExecute() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);
        assertEq(requestId, 0);

        // Fast-forward past timelock
        vm.warp(block.timestamp + 12 hours);
        vault.executeWithdraw(requestId);
        vm.stopPrank();

        assertEq(vault.vaultBalance(), 600e18);
        assertEq(token.balanceOf(owner), 999_400e18); // 1M - 1000 deposited + 400 withdrawn
    }

    function test_withdraw_notOwner_reverts() public {
        vm.prank(owner);
        vault.deposit(1000e18);

        vm.prank(trader);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.requestWithdraw(500e18, owner);
    }

    function test_withdraw_insufficientBalance_reverts() public {
        vm.startPrank(owner);
        vault.deposit(100e18);

        vm.expectRevert(KraitVault.InsufficientBalance.selector);
        vault.requestWithdraw(200e18, owner);
        vm.stopPrank();
    }

    function test_withdraw_timelockNotExpired_reverts() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);

        // Try to execute immediately (before timelock expires)
        vm.expectRevert(KraitVault.TimelockNotExpired.selector);
        vault.executeWithdraw(requestId);
        vm.stopPrank();
    }

    function test_withdraw_cancelRequest() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);
        vault.cancelWithdraw(requestId);

        // Cannot execute cancelled request
        vm.warp(block.timestamp + 12 hours);
        vm.expectRevert(KraitVault.RequestAlreadyCancelled.selector);
        vault.executeWithdraw(requestId);
        vm.stopPrank();
    }

    function test_withdraw_cannotDoubleExecute() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);
        vm.warp(block.timestamp + 12 hours);
        vault.executeWithdraw(requestId);

        vm.expectRevert(KraitVault.RequestAlreadyExecuted.selector);
        vault.executeWithdraw(requestId);
        vm.stopPrank();
    }

    function test_withdraw_cannotDoubleCancelRequest() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);
        vault.cancelWithdraw(requestId);

        vm.expectRevert(KraitVault.RequestAlreadyCancelled.selector);
        vault.cancelWithdraw(requestId);
        vm.stopPrank();
    }

    function test_withdraw_nonWhitelistedDestination_reverts() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);

        vm.expectRevert(KraitVault.NotWhitelisted.selector);
        vault.requestWithdraw(400e18, nobody); // nobody is not whitelisted
        vm.stopPrank();
    }

    function test_withdraw_toWhitelistedAddress() public {
        address recipient = address(0xD);
        vm.startPrank(owner);
        vault.deposit(1000e18);
        vault.addToWhitelist(recipient);

        uint256 requestId = vault.requestWithdraw(400e18, recipient);
        vm.warp(block.timestamp + 12 hours);
        vault.executeWithdraw(requestId);
        vm.stopPrank();

        assertEq(vault.vaultBalance(), 600e18);
        assertEq(token.balanceOf(recipient), 400e18);
    }

    function test_withdraw_invalidRequestId_reverts() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.InvalidRequestId.selector);
        vault.executeWithdraw(999);
    }

    function test_withdraw_resetspeakBalance() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);
        assertEq(vault.peakBalance(), 1000e18);

        uint256 requestId = vault.requestWithdraw(400e18, owner);
        vm.warp(block.timestamp + 12 hours);
        vault.executeWithdraw(requestId);
        vm.stopPrank();

        // Peak should be reset to current balance after withdrawal
        assertEq(vault.peakBalance(), 600e18);
    }

    // ================================================================
    // ===== Emergency Withdraw =====
    // ================================================================

    function test_emergencyWithdraw() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);
        vault.emergencyWithdraw();
        vm.stopPrank();

        assertEq(vault.vaultBalance(), 0);
        assertTrue(vault.paused());
    }

    function test_emergencyWithdraw_bypassesTimelock() public {
        // Emergency withdraw goes directly to owner, no timelock needed
        vm.startPrank(owner);
        vault.deposit(1000e18);

        // No need for requestWithdraw or waiting — just call emergencyWithdraw
        vault.emergencyWithdraw();
        vm.stopPrank();

        assertEq(vault.vaultBalance(), 0);
        assertEq(token.balanceOf(owner), 1_000_000e18); // got everything back
        assertTrue(vault.paused());
    }

    // ================================================================
    // ===== Trade =====
    // ================================================================

    function test_tradeWithinLimits() public {
        // Owner deposits
        vm.prank(owner);
        vault.deposit(1000e18);

        // Trader takes 2% (20 tokens) — max allowed
        vm.startPrank(trader);
        vault.takeForTrade(20e18);

        // Simulate profitable trade — return more than taken
        token.mint(trader, 2e18); // profit
        token.approve(address(vault), type(uint256).max);
        vault.returnTradeProceeds(20e18, 22e18);
        vm.stopPrank();

        assertEq(vault.vaultBalance(), 1002e18); // 1000 - 20 + 22
        assertEq(vault.peakBalance(), 1002e18);
    }

    function test_trade_exceedsMaxSize_reverts() public {
        vm.prank(owner);
        vault.deposit(1000e18);

        // Try to trade 3% — exceeds 2% max
        vm.prank(trader);
        vm.expectRevert(KraitVault.ExceedsMaxTradeSize.selector);
        vault.takeForTrade(30e18);
    }

    function test_trade_notTrader_reverts() public {
        vm.prank(owner);
        vault.deposit(1000e18);

        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotTrader.selector);
        vault.takeForTrade(10e18);
    }

    function test_trade_whenPaused_reverts() public {
        vm.startPrank(owner);
        vault.deposit(1000e18);
        vault.pause();
        vm.stopPrank();

        vm.prank(trader);
        vm.expectRevert(KraitVault.VaultIsPaused.selector);
        vault.takeForTrade(10e18);
    }

    function test_trade_tracksLoss() public {
        vm.prank(owner);
        vault.deposit(1000e18);

        // Losing trade: take 20, return 15
        vm.startPrank(trader);
        vault.takeForTrade(20e18);

        token.approve(address(vault), type(uint256).max);
        vault.returnTradeProceeds(20e18, 15e18);
        vm.stopPrank();

        assertEq(vault.dailyLoss(), 5e18);
        assertEq(vault.vaultBalance(), 995e18); // 1000 - 20 + 15
    }

    // ================================================================
    // ===== Pause / Resume =====
    // ================================================================

    function test_pauseResume() public {
        vm.startPrank(owner);
        vault.pause();
        assertTrue(vault.paused());

        vault.resume();
        assertFalse(vault.paused());
        vm.stopPrank();
    }

    // ================================================================
    // ===== Set Trader =====
    // ================================================================

    function test_setTrader() public {
        address newTrader = address(0xD);
        vm.prank(owner);
        vault.setTrader(newTrader);

        assertEq(vault.trader(), newTrader);
    }

    function test_setTrader_notOwner_reverts() public {
        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.setTrader(nobody);
    }

    function test_setTrader_zeroAddress_reverts() public {
        vm.prank(owner);
        vm.expectRevert(KraitVault.ZeroAddress.selector);
        vault.setTrader(address(0));
    }

    // ================================================================
    // ===== Version =====
    // ================================================================

    function test_version() public view {
        assertEq(vault.version(), 1);
    }

    // ================================================================
    // ===== Set Risk Config =====
    // ================================================================

    function test_setRiskConfig() public {
        vm.prank(owner);
        vault.setRiskConfig(500, 1000, 2000);

        assertEq(vault.maxTradeBps(), 500);
        assertEq(vault.dailyLossLimitBps(), 1000);
        assertEq(vault.drawdownHaltBps(), 2000);
    }

    // ================================================================
    // ===== Factory =====
    // ================================================================

    function test_factory_createsVault() public view {
        assertEq(factory.getVault(owner, address(token)), address(vault));
        assertEq(factory.totalVaults(), 1);
    }

    function test_factory_duplicateReverts() public {
        vm.prank(owner);
        vm.expectRevert(KraitVaultFactory.VaultAlreadyExists.selector);
        factory.createVault(trader, address(token), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, timelockDuration);
    }

    function test_factory_storesImplementation() public view {
        assertEq(factory.implementation(), address(impl));
    }

    // ================================================================
    // ===== Configurable Timelock =====
    // ================================================================

    function test_timelock_configuredDuration() public view {
        assertEq(vault.timelockDuration(), 12 hours);
    }

    function test_timelock_noTimelock_instantExecution() public {
        // Create a vault with 0 timelock
        vm.startPrank(owner);
        MockToken token2 = new MockToken();
        address vaultAddr = factory.createVault(
            trader, address(token2), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, 0
        );
        KraitVault noTimelockVault = KraitVault(vaultAddr);

        token2.approve(address(noTimelockVault), type(uint256).max);
        noTimelockVault.deposit(1000e18);

        // Request and execute immediately — no waiting
        uint256 requestId = noTimelockVault.requestWithdraw(400e18, owner);
        noTimelockVault.executeWithdraw(requestId);
        vm.stopPrank();

        assertEq(noTimelockVault.vaultBalance(), 600e18);
    }

    function test_timelock_24hDuration() public {
        // Create a vault with 24h timelock
        vm.startPrank(owner);
        MockToken token2 = new MockToken();
        address vaultAddr = factory.createVault(
            trader, address(token2), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, 24 hours
        );
        KraitVault vault24h = KraitVault(vaultAddr);

        token2.approve(address(vault24h), type(uint256).max);
        vault24h.deposit(1000e18);

        uint256 requestId = vault24h.requestWithdraw(400e18, owner);

        // 12h is not enough for 24h timelock
        vm.warp(block.timestamp + 12 hours);
        vm.expectRevert(KraitVault.TimelockNotExpired.selector);
        vault24h.executeWithdraw(requestId);

        // 24h works
        vm.warp(block.timestamp + 12 hours); // total 24h
        vault24h.executeWithdraw(requestId);
        vm.stopPrank();

        assertEq(vault24h.vaultBalance(), 600e18);
    }

    function test_timelock_invalidDuration_reverts() public {
        vm.startPrank(owner);
        MockToken token2 = new MockToken();

        // 6 hours — below minimum
        vm.expectRevert(KraitVault.InvalidTimelockDuration.selector);
        factory.createVault(trader, address(token2), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, 6 hours);

        // 30 hours — above maximum
        vm.expectRevert(KraitVault.InvalidTimelockDuration.selector);
        factory.createVault(trader, address(token2), maxTradeBps, dailyLossLimitBps, drawdownHaltBps, 30 hours);
        vm.stopPrank();
    }

    function test_setTimelockDuration_afterCooldown() public {
        // Warp past 7-day cooldown
        vm.warp(block.timestamp + 7 days);

        vm.prank(owner);
        vault.setTimelockDuration(24 hours);

        assertEq(vault.timelockDuration(), 24 hours);
    }

    function test_setTimelockDuration_withinCooldown_reverts() public {
        // Try to change immediately after creation (within 7-day cooldown)
        vm.prank(owner);
        vm.expectRevert(KraitVault.TimelockChangeCooldown.selector);
        vault.setTimelockDuration(24 hours);
    }

    function test_setTimelockDuration_disableAfterCooldown() public {
        // Can disable timelock after cooldown
        vm.warp(block.timestamp + 7 days);

        vm.prank(owner);
        vault.setTimelockDuration(0);

        assertEq(vault.timelockDuration(), 0);
    }

    function test_setTimelockDuration_invalidRange_reverts() public {
        vm.warp(block.timestamp + 7 days);

        vm.prank(owner);
        vm.expectRevert(KraitVault.InvalidTimelockDuration.selector);
        vault.setTimelockDuration(6 hours);
    }

    function test_setTimelockDuration_notOwner_reverts() public {
        vm.warp(block.timestamp + 7 days);

        vm.prank(nobody);
        vm.expectRevert(KraitVault.NotOwner.selector);
        vault.setTimelockDuration(24 hours);
    }

    function test_setTimelockDuration_consecutiveChanges_cooldown() public {
        // First change after cooldown
        vm.warp(block.timestamp + 7 days);
        vm.prank(owner);
        vault.setTimelockDuration(24 hours);

        // Second change immediately — should fail
        vm.prank(owner);
        vm.expectRevert(KraitVault.TimelockChangeCooldown.selector);
        vault.setTimelockDuration(12 hours);

        // Second change after another 7 days — should work
        vm.warp(block.timestamp + 7 days);
        vm.prank(owner);
        vault.setTimelockDuration(12 hours);

        assertEq(vault.timelockDuration(), 12 hours);
    }
}
