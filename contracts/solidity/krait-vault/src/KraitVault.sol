// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/proxy/utils/UUPSUpgradeable.sol";

/// @title KraitVault
/// @notice Non-custodial trading vault. Owner deposits funds, trader can only swap
///         (not withdraw). Risk limits enforced on-chain.
/// @dev One vault per user per token. Deployed as UUPS proxy via KraitVaultFactory.
contract KraitVault is Initializable, UUPSUpgradeable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ===== State =====
    address public owner;
    address public trader;
    IERC20 public token;

    // Risk config (in basis points, 100 = 1%)
    uint256 public maxTradeBps;
    uint256 public dailyLossLimitBps;
    uint256 public drawdownHaltBps;

    // Tracking
    uint256 public peakBalance;
    uint256 public dailyLoss;
    uint256 public lastLossDay;
    bool public paused;

    // Whitelist
    mapping(address => bool) public whitelisted;
    uint256 public whitelistCount;

    // Timelock
    struct WithdrawalRequest {
        address to;
        uint256 amount;
        uint256 executeAfter;
        bool executed;
        bool cancelled;
    }

    uint256 public timelockDuration;
    uint256 public timelockDurationLastChanged;
    mapping(uint256 => WithdrawalRequest) public withdrawalRequests;
    uint256 public nextRequestId;

    uint256 public constant MIN_TIMELOCK = 12 hours;
    uint256 public constant MAX_TIMELOCK = 24 hours;
    uint256 public constant TIMELOCK_CHANGE_COOLDOWN = 7 days;

    // ===== Events =====
    event Deposited(address indexed owner, uint256 amount);
    event Withdrawn(address indexed owner, uint256 amount);
    event TradeStarted(address indexed trader, uint256 amount);
    event TradeCompleted(address indexed trader, uint256 sent, uint256 received);
    event TraderUpdated(address indexed oldTrader, address indexed newTrader);
    event RiskConfigUpdated(uint256 maxTradeBps, uint256 dailyLossLimitBps, uint256 drawdownHaltBps);
    event VaultPaused();
    event VaultResumed();
    event EmergencyWithdraw(address indexed owner, uint256 amount);
    event AddressWhitelisted(address indexed addr);
    event AddressRemovedFromWhitelist(address indexed addr);
    event WithdrawalRequested(uint256 indexed requestId, address indexed to, uint256 amount, uint256 executeAfter);
    event WithdrawalExecuted(uint256 indexed requestId, address indexed to, uint256 amount);
    event WithdrawalCancelled(uint256 indexed requestId);
    event TimelockDurationChanged(uint256 newDuration);

    // ===== Errors =====
    error NotOwner();
    error NotTrader();
    error VaultIsPaused();
    error ZeroAmount();
    error InvalidBps();

    uint256 public constant MAX_BPS = 10_000;
    uint256 public constant MAX_TRADE_BPS_CAP = 5_000; // 50% absolute max
    uint256 public constant VAULT_VERSION = 1;
    error InsufficientBalance();
    error ExceedsMaxTradeSize();
    error DailyLossLimitReached();
    error DrawdownHalt();
    error NotWhitelisted();
    error AlreadyWhitelisted();
    error CannotRemoveOwner();
    error TimelockNotExpired();
    error RequestAlreadyExecuted();
    error RequestAlreadyCancelled();
    error InvalidRequestId();
    error InvalidTimelockDuration();
    error TimelockChangeCooldown();
    error ZeroAddress();
    error WhitelistFull();

    // ===== Modifiers =====
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyTrader() {
        if (msg.sender != trader) revert NotTrader();
        _;
    }

    modifier whenNotPaused() {
        if (paused) revert VaultIsPaused();
        _;
    }

    // ===== Constructor (disabled for proxy) =====
    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    // ===== Initialize =====
    function initialize(
        address _owner,
        address _trader,
        address _token,
        uint256 _maxTradeBps,
        uint256 _dailyLossLimitBps,
        uint256 _drawdownHaltBps,
        uint256 _timelockDuration
    ) external initializer {
        if (_token == address(0)) revert ZeroAddress();
        if (_maxTradeBps == 0 || _maxTradeBps > MAX_TRADE_BPS_CAP) revert InvalidBps();
        if (_dailyLossLimitBps == 0 || _dailyLossLimitBps > MAX_BPS) revert InvalidBps();
        if (_drawdownHaltBps == 0 || _drawdownHaltBps > MAX_BPS) revert InvalidBps();
        if (_timelockDuration != 0 && (_timelockDuration < MIN_TIMELOCK || _timelockDuration > MAX_TIMELOCK)) {
            revert InvalidTimelockDuration();
        }

        owner = _owner;
        trader = _trader;
        token = IERC20(_token);
        maxTradeBps = _maxTradeBps;
        dailyLossLimitBps = _dailyLossLimitBps;
        drawdownHaltBps = _drawdownHaltBps;
        timelockDuration = _timelockDuration;
        timelockDurationLastChanged = block.timestamp;

        // Auto-whitelist owner
        whitelisted[_owner] = true;
        whitelistCount = 1;
        emit AddressWhitelisted(_owner);
    }

    // ===== UUPS Authorization =====
    function _authorizeUpgrade(address) internal override onlyOwner {}

    // ===== Deposit (owner only) =====

    /// @notice Deposit tokens into the vault.
    function deposit(uint256 amount) external onlyOwner whenNotPaused {
        if (amount == 0) revert ZeroAmount();

        token.safeTransferFrom(msg.sender, address(this), amount);

        uint256 currentBalance = token.balanceOf(address(this));
        if (currentBalance > peakBalance) {
            peakBalance = currentBalance;
        }

        emit Deposited(msg.sender, amount);
    }

    // ===== Withdrawal Whitelist =====

    /// @notice Add an address to the withdrawal whitelist.
    function addToWhitelist(address addr) external onlyOwner {
        if (whitelistCount >= 10) revert WhitelistFull();
        if (whitelisted[addr]) revert AlreadyWhitelisted();
        whitelisted[addr] = true;
        whitelistCount++;
        emit AddressWhitelisted(addr);
    }

    /// @notice Remove an address from the withdrawal whitelist. Owner cannot be removed.
    function removeFromWhitelist(address addr) external onlyOwner {
        if (addr == owner) revert CannotRemoveOwner();
        if (!whitelisted[addr]) revert NotWhitelisted();
        whitelisted[addr] = false;
        whitelistCount--;
        emit AddressRemovedFromWhitelist(addr);
    }

    // ===== Withdraw (timelock) =====

    /// @notice Request a withdrawal. Subject to configured timelock (0 = instant). Destination must be whitelisted.
    function requestWithdraw(uint256 amount, address to) external onlyOwner returns (uint256) {
        if (amount == 0) revert ZeroAmount();
        if (token.balanceOf(address(this)) < amount) revert InsufficientBalance();
        if (!whitelisted[to]) revert NotWhitelisted();

        uint256 requestId = nextRequestId++;
        uint256 executeAfter = block.timestamp + timelockDuration;

        withdrawalRequests[requestId] = WithdrawalRequest({
            to: to,
            amount: amount,
            executeAfter: executeAfter,
            executed: false,
            cancelled: false
        });

        emit WithdrawalRequested(requestId, to, amount, executeAfter);
        return requestId;
    }

    /// @notice Execute a pending withdrawal after the timelock has expired.
    function executeWithdraw(uint256 requestId) external onlyOwner nonReentrant {
        if (requestId >= nextRequestId) revert InvalidRequestId();

        WithdrawalRequest storage req = withdrawalRequests[requestId];
        if (req.executed) revert RequestAlreadyExecuted();
        if (req.cancelled) revert RequestAlreadyCancelled();
        if (block.timestamp < req.executeAfter) revert TimelockNotExpired();
        if (token.balanceOf(address(this)) < req.amount) revert InsufficientBalance();

        req.executed = true;
        token.safeTransfer(req.to, req.amount);

        // Reset peak to current balance so withdrawals don't trigger false drawdown
        peakBalance = token.balanceOf(address(this));

        emit WithdrawalExecuted(requestId, req.to, req.amount);
        emit Withdrawn(req.to, req.amount);
    }

    /// @notice Cancel a pending withdrawal request.
    function cancelWithdraw(uint256 requestId) external onlyOwner {
        if (requestId >= nextRequestId) revert InvalidRequestId();

        WithdrawalRequest storage req = withdrawalRequests[requestId];
        if (req.executed) revert RequestAlreadyExecuted();
        if (req.cancelled) revert RequestAlreadyCancelled();

        req.cancelled = true;
        emit WithdrawalCancelled(requestId);
    }

    /// @notice Emergency withdraw — pull everything out to owner and pause. Bypasses timelock.
    function emergencyWithdraw() external onlyOwner nonReentrant {
        uint256 balance = token.balanceOf(address(this));

        if (balance > 0) {
            token.safeTransfer(owner, balance);
        }

        paused = true;
        peakBalance = 0;

        emit EmergencyWithdraw(owner, balance);
        emit VaultPaused();
    }

    // ===== Trade (trader only) =====

    /// @notice Take tokens out for a trade. Enforces all risk limits.
    /// @param amount The amount of tokens to take for the trade.
    /// @return The actual amount taken (for the caller to send to a DEX).
    function takeForTrade(uint256 amount)
        external
        onlyTrader
        whenNotPaused
        nonReentrant
        returns (uint256)
    {
        if (amount == 0) revert ZeroAmount();

        uint256 bal = token.balanceOf(address(this));
        if (bal < amount) revert InsufficientBalance();

        // Risk check: max trade size
        uint256 maxTrade = (bal * maxTradeBps) / 10_000;
        if (amount > maxTrade) revert ExceedsMaxTradeSize();

        // Risk check: drawdown halt
        if (peakBalance > 0) {
            uint256 drawdownBps = ((peakBalance - bal) * 10_000) / peakBalance;
            if (drawdownBps >= drawdownHaltBps) revert DrawdownHalt();
        }

        // Risk check: daily loss limit
        uint256 today = block.timestamp / 1 days;
        if (lastLossDay != today) {
            lastLossDay = today;
            dailyLoss = 0;
        }
        uint256 maxDailyLoss = (peakBalance * dailyLossLimitBps) / 10_000;
        if (dailyLoss >= maxDailyLoss) revert DailyLossLimitReached();

        token.safeTransfer(trader, amount);

        emit TradeStarted(trader, amount);

        return amount;
    }

    /// @notice Return trade proceeds back to the vault after a DEX swap.
    /// @param amountSent How much was originally taken from the vault.
    /// @param amountReceived How much came back from the DEX (caller transfers this in).
    function returnTradeProceeds(uint256 amountSent, uint256 amountReceived)
        external
        onlyTrader
        nonReentrant
    {
        // Transfer proceeds back into the vault
        if (amountReceived > 0) {
            token.safeTransferFrom(trader, address(this), amountReceived);
        }

        // Track losses
        if (amountReceived < amountSent) {
            uint256 loss = amountSent - amountReceived;
            uint256 today = block.timestamp / 1 days;
            if (lastLossDay != today) {
                lastLossDay = today;
                dailyLoss = 0;
            }
            dailyLoss += loss;
        }

        // Update peak if profitable
        uint256 currentBalance = token.balanceOf(address(this));
        if (currentBalance > peakBalance) {
            peakBalance = currentBalance;
        }

        emit TradeCompleted(trader, amountSent, amountReceived);
    }

    // ===== Admin (owner only) =====

    /// @notice Update the trader address.
    function setTrader(address newTrader) external onlyOwner {
        if (newTrader == address(0)) revert ZeroAddress();
        emit TraderUpdated(trader, newTrader);
        trader = newTrader;
    }

    /// @notice Update risk parameters.
    function setRiskConfig(
        uint256 _maxTradeBps,
        uint256 _dailyLossLimitBps,
        uint256 _drawdownHaltBps
    ) external onlyOwner {
        if (_maxTradeBps == 0 || _maxTradeBps > MAX_TRADE_BPS_CAP) revert InvalidBps();
        if (_dailyLossLimitBps == 0 || _dailyLossLimitBps > MAX_BPS) revert InvalidBps();
        if (_drawdownHaltBps == 0 || _drawdownHaltBps > MAX_BPS) revert InvalidBps();

        maxTradeBps = _maxTradeBps;
        dailyLossLimitBps = _dailyLossLimitBps;
        drawdownHaltBps = _drawdownHaltBps;

        emit RiskConfigUpdated(_maxTradeBps, _dailyLossLimitBps, _drawdownHaltBps);
    }

    /// @notice Update the timelock duration. 0 = disabled, otherwise 12–24 hours.
    ///         Cannot be changed more than once per 7 days.
    function setTimelockDuration(uint256 newDuration) external onlyOwner {
        if (newDuration != 0 && (newDuration < MIN_TIMELOCK || newDuration > MAX_TIMELOCK)) {
            revert InvalidTimelockDuration();
        }
        if (block.timestamp < timelockDurationLastChanged + TIMELOCK_CHANGE_COOLDOWN) {
            revert TimelockChangeCooldown();
        }

        timelockDuration = newDuration;
        timelockDurationLastChanged = block.timestamp;

        emit TimelockDurationChanged(newDuration);
    }

    /// @notice Pause the vault. Prevents all trades.
    function pause() external onlyOwner {
        paused = true;
        emit VaultPaused();
    }

    /// @notice Resume the vault.
    function resume() external onlyOwner {
        paused = false;
        emit VaultResumed();
    }

    // ===== View =====

    function vaultBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }

    function version() external pure virtual returns (uint256) {
        return VAULT_VERSION;
    }

    // ===== Storage Gap (UUPS upgrade safety) =====
    uint256[50] private __gap;
}
