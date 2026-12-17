// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @notice Lifecycle states of an SLA contract.
/// @dev Values are appended (never reordered) so off-chain consumers can rely on numeric codes.
enum SLAStatus {
    CREATED,   // 0 - deployed, waiting for deposits
    FUNDED,    // 1 - one party has deposited
    ACTIVE,    // 2 - both parties funded, monitoring period running
    BREACHED,  // 3 - provider breached the SLA, client paid out
    SUCCESS,   // 4 - SLA period ended without breach, provider paid out
    DISPUTED,  // 5 - a party raised a dispute, awaiting arbitration
    RESOLVED,  // 6 - dispute resolved by the arbitrator
    DECLINED   // 7 - provider declined the offer, client refunded
}

enum DisputeStatus { NONE, PENDING, RESOLVED_CLIENT, RESOLVED_PROVIDER }

/// @title SLAContract
/// @notice Escrow contract for a single parametric Service Level Agreement.
/// @dev The client deposits the service payment, the provider deposits a stake.
///      Once both are funded the SLA becomes ACTIVE and the designated oracle
///      (the arbitrator address, normally the factory owner) submits metric readings.
///      A metric value below `threshold` counts as a breach; `BREACH_THRESHOLD`
///      consecutive breaches settle the SLA in favour of the client.
contract SLAContract {
    // ---------------------------------------------------------------------
    // Constants
    // ---------------------------------------------------------------------

    /// @notice Number of consecutive breaches required to settle in favour of the client.
    uint256 public constant BREACH_THRESHOLD = 3;

    // ---------------------------------------------------------------------
    // Core state
    // ---------------------------------------------------------------------

    address public client;
    address public provider;
    address public arbitrator;
    string public metric;
    uint256 public threshold;
    uint256 public startTime;
    uint256 public duration;
    uint256 public clientPayment;
    uint256 public providerStake;
    uint256 public currentMetricValue;
    SLAStatus public status;

    bool public clientFunded;
    bool public providerFunded;
    bool public paused;
    bool public settled;

    // ---------------------------------------------------------------------
    // Tracking
    // ---------------------------------------------------------------------

    uint256 public breachCount; // consecutive breaches
    uint256 public totalBreaches;
    uint256 public avgMetricValue;
    uint256 public metricCount;

    // ---------------------------------------------------------------------
    // Dispute management
    // ---------------------------------------------------------------------

    DisputeStatus public disputeStatus = DisputeStatus.NONE;
    string public disputeReason;
    address public disputeInitiator;

    struct MetricRecord {
        uint256 timestamp;
        uint256 value;
        bool breached;
    }

    MetricRecord[] public metricHistory;

    struct PerformanceMetrics {
        uint256 totalMetricsSubmitted;
        uint256 metricsAboveThreshold;
        uint256 metricsBelowThreshold;
        uint256 lastUpdateTime;
        uint256 uptime;
    }

    PerformanceMetrics public performance;

    // Reentrancy guard state (1 = unlocked, 2 = locked)
    uint256 private _reentrancyStatus = 1;

    // ---------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------

    event SLACreated(address indexed client, address indexed provider, string metric, uint256 threshold);
    event SLAActivated(uint256 startTime, uint256 endTime);
    event ClientFunded(address indexed client, uint256 amount);
    event ProviderFunded(address indexed provider, uint256 amount);
    event ProviderAccepted(address indexed provider, uint256 stake);
    event ProviderDeclined(address indexed provider);
    event MetricUpdated(uint256 value, uint256 timestamp);
    event MetricHistoryRecorded(uint256 value, bool breached);
    event SLABreached(string reason, uint256 timestamp);
    event SLASucceeded();
    event FundsDistributed(address indexed recipient, uint256 amount, string reason);
    event DisputeInitiated(address indexed initiator, string reason);
    event DisputeResolved(address indexed winner, string resolution);
    event PerformanceUpdated(uint256 uptime, uint256 compliance);
    event EmergencyPaused(address indexed pauser);
    event EmergencyResumed(address indexed resumer);

    // ---------------------------------------------------------------------
    // Modifiers
    // ---------------------------------------------------------------------

    modifier onlyClient() {
        require(msg.sender == client, "Only client can call this");
        _;
    }

    modifier onlyProvider() {
        require(msg.sender == provider, "Only provider can call this");
        _;
    }

    modifier onlyArbitrator() {
        require(msg.sender == arbitrator, "Only arbitrator can call this");
        _;
    }

    modifier onlyActive() {
        require(status == SLAStatus.ACTIVE, "SLA is not active");
        require(!paused, "SLA is paused");
        _;
    }

    modifier nonReentrant() {
        require(_reentrancyStatus != 2, "Reentrant call");
        _reentrancyStatus = 2;
        _;
        _reentrancyStatus = 1;
    }

    // ---------------------------------------------------------------------
    // Construction
    // ---------------------------------------------------------------------

    constructor(
        address _client,
        address _provider,
        string memory _metric,
        uint256 _threshold,
        uint256 _duration,
        uint256 _clientPayment,
        uint256 _providerStake,
        address _arbitrator
    ) {
        require(_client != address(0), "Invalid client");
        require(_provider != address(0), "Invalid provider");
        require(_provider != _client, "Provider cannot be client");
        require(_arbitrator != address(0), "Invalid arbitrator");
        require(bytes(_metric).length > 0, "Metric required");
        require(_duration > 0, "Duration must be positive");
        require(_clientPayment > 0, "Client payment must be positive");
        require(_providerStake > 0, "Provider stake must be positive");

        client = _client;
        provider = _provider;
        arbitrator = _arbitrator;
        metric = _metric;
        threshold = _threshold;
        duration = _duration;
        clientPayment = _clientPayment;
        providerStake = _providerStake;
        status = SLAStatus.CREATED;

        performance = PerformanceMetrics(0, 0, 0, 0, 100);

        emit SLACreated(_client, _provider, _metric, _threshold);
    }

    // ---------------------------------------------------------------------
    // Funding
    // ---------------------------------------------------------------------

    /// @notice Client deposits the service payment into escrow.
    function depositClientFunds() public payable onlyClient nonReentrant {
        require(msg.value == clientPayment, "Incorrect payment amount");
        require(!clientFunded, "Client already funded");
        require(status == SLAStatus.CREATED || status == SLAStatus.FUNDED, "SLA cannot be funded");

        clientFunded = true;
        emit ClientFunded(client, msg.value);

        _syncFundingState();
    }

    /// @notice Provider deposits the stake into escrow.
    function depositProviderStake() public payable onlyProvider nonReentrant {
        require(msg.value == providerStake, "Incorrect stake amount");
        require(!providerFunded, "Provider already funded");
        require(status == SLAStatus.CREATED || status == SLAStatus.FUNDED, "SLA cannot be funded");

        _fundProvider();
    }

    /// @notice Provider accepts the offer and deposits the stake in a single transaction.
    function acceptSLA() public payable onlyProvider nonReentrant {
        require(status == SLAStatus.CREATED || status == SLAStatus.FUNDED, "SLA cannot be accepted");
        require(clientFunded, "Client funds not deposited yet");
        require(!providerFunded, "Provider has already funded");
        require(msg.value == providerStake, "Incorrect stake amount");

        _fundProvider();
        emit ProviderAccepted(provider, providerStake);
    }

    /// @notice Provider declines the offer. Any client deposit is refunded.
    function declineSLA() public onlyProvider nonReentrant {
        require(status == SLAStatus.CREATED || status == SLAStatus.FUNDED, "SLA cannot be declined");
        require(!providerFunded, "Cannot decline after funding");

        if (clientFunded) {
            clientFunded = false;
            _transfer(client, clientPayment);
            emit FundsDistributed(client, clientPayment, "SLA declined - client refunded");
        }

        status = SLAStatus.DECLINED;
        emit ProviderDeclined(provider);
    }

    function _fundProvider() internal {
        providerFunded = true;
        emit ProviderFunded(provider, msg.value);
        _syncFundingState();
    }

    function _syncFundingState() internal {
        if (clientFunded && providerFunded) {
            status = SLAStatus.ACTIVE;
            startTime = block.timestamp;
            emit SLAActivated(startTime, startTime + duration);
        } else if (clientFunded || providerFunded) {
            status = SLAStatus.FUNDED;
        }
    }

    // ---------------------------------------------------------------------
    // Oracle / metric reporting
    // ---------------------------------------------------------------------

    /// @notice Submit a metric reading. Only the arbitrator (oracle) may call this.
    /// @dev A value below `threshold` counts as a breach.
    function updateMetric(uint256 _value) public onlyArbitrator onlyActive {
        currentMetricValue = _value;
        bool isBreach = _value < threshold;

        metricHistory.push(MetricRecord(block.timestamp, _value, isBreach));

        performance.totalMetricsSubmitted += 1;
        performance.lastUpdateTime = block.timestamp;

        if (isBreach) {
            performance.metricsBelowThreshold += 1;
            breachCount += 1;
        } else {
            performance.metricsAboveThreshold += 1;
        }

        // Running arithmetic mean over all submitted metrics.
        uint256 newCount = metricCount + 1;
        avgMetricValue = (avgMetricValue * metricCount + _value) / newCount;
        metricCount = newCount;

        uint256 compliance = (performance.metricsAboveThreshold * 100) / performance.totalMetricsSubmitted;
        performance.uptime = compliance;

        emit MetricUpdated(_value, block.timestamp);
        emit MetricHistoryRecorded(_value, isBreach);
        emit PerformanceUpdated(compliance, compliance);

        _evaluateCondition(_value);
    }

    function _evaluateCondition(uint256 _value) internal {
        if (_value < threshold) {
            totalBreaches += 1;

            if (breachCount >= BREACH_THRESHOLD) {
                status = SLAStatus.BREACHED;
                emit SLABreached("Consecutive metric breaches detected", block.timestamp);
                _settleBreach();
            }
        } else {
            breachCount = 0;
        }
    }

    /// @notice Permissionless trigger: settle as breached if the breach threshold is met.
    function checkBreach() public onlyActive {
        require(breachCount >= BREACH_THRESHOLD, "Breach threshold not reached");

        status = SLAStatus.BREACHED;
        emit SLABreached("SLA threshold breached - provider forfeits stake", block.timestamp);
        _settleBreach();
    }

    /// @notice Permissionless trigger: settle as successful once the SLA period has elapsed.
    function checkDeadline() public onlyActive {
        require(block.timestamp >= startTime + duration, "SLA period not ended");

        status = SLAStatus.SUCCESS;
        emit SLASucceeded();
        _settleSuccess();
    }

    function _settleBreach() internal nonReentrant {
        require(!settled, "SLA already settled");
        settled = true;

        uint256 payout = _escrowPayout();
        _transfer(client, payout);
        emit FundsDistributed(client, payout, "SLA breach - provider failed to meet threshold");
    }

    function _settleSuccess() internal nonReentrant {
        require(!settled, "SLA already settled");
        settled = true;

        uint256 payout = _escrowPayout();
        _transfer(provider, payout);
        emit FundsDistributed(provider, payout, "SLA success - provider met all requirements");
    }

    function _escrowPayout() internal view returns (uint256) {
        uint256 pool = clientPayment + providerStake;
        uint256 balance = address(this).balance;
        return pool < balance ? pool : balance;
    }

    function _transfer(address _to, uint256 _amount) internal {
        (bool success, ) = payable(_to).call{value: _amount}("");
        require(success, "Transfer failed");
    }

    // ---------------------------------------------------------------------
    // Dispute resolution
    // ---------------------------------------------------------------------

    /// @notice Either party can raise a dispute while the SLA is active.
    function initiateSLADispute(string memory _reason) public {
        require(msg.sender == client || msg.sender == provider, "Only parties can initiate");
        require(status == SLAStatus.ACTIVE, "SLA must be active");
        require(disputeStatus == DisputeStatus.NONE, "Dispute already exists");
        require(!paused, "SLA is paused");

        status = SLAStatus.DISPUTED;
        disputeStatus = DisputeStatus.PENDING;
        disputeReason = _reason;
        disputeInitiator = msg.sender;

        emit DisputeInitiated(msg.sender, _reason);
    }

    /// @notice Arbitrator resolves a pending dispute.
    /// @dev If the client wins, the client receives the payment plus half of the
    ///      provider stake; the remainder is returned to the provider.
    function resolveDispute(bool _isClientWinner) public onlyArbitrator nonReentrant {
        require(disputeStatus == DisputeStatus.PENDING, "No pending dispute");
        require(!settled, "SLA already settled");

        settled = true;
        uint256 balance = address(this).balance;

        if (_isClientWinner) {
            disputeStatus = DisputeStatus.RESOLVED_CLIENT;
            status = SLAStatus.RESOLVED;

            uint256 clientShare = clientPayment + (providerStake / 2);
            if (clientShare > balance) {
                clientShare = balance;
            }
            uint256 providerShare = balance - clientShare;

            _transfer(client, clientShare);
            emit FundsDistributed(client, clientShare, "Dispute resolved for client");

            if (providerShare > 0) {
                _transfer(provider, providerShare);
                emit FundsDistributed(provider, providerShare, "Dispute resolved remainder");
            }

            emit DisputeResolved(client, "Dispute arbitrated");
        } else {
            disputeStatus = DisputeStatus.RESOLVED_PROVIDER;
            status = SLAStatus.RESOLVED;

            _transfer(provider, balance);
            emit FundsDistributed(provider, balance, "Dispute resolved for provider");
            emit DisputeResolved(provider, "Dispute arbitrated");
        }
    }

    /// @notice Arbitrator override: settle an active or disputed SLA in favour of either party.
    function adminSettle(bool _isClientWinner, string memory _reason) public onlyArbitrator nonReentrant {
        require(status == SLAStatus.ACTIVE || status == SLAStatus.DISPUTED, "SLA not settleable");
        require(!settled, "SLA already settled");

        uint256 balance = address(this).balance;
        require(balance > 0, "No funds in SLA contract");

        settled = true;

        if (_isClientWinner) {
            status = SLAStatus.BREACHED;
            disputeStatus = DisputeStatus.RESOLVED_CLIENT;
            _transfer(client, balance);
            emit FundsDistributed(client, balance, _reason);
            emit DisputeResolved(client, _reason);
        } else {
            status = SLAStatus.SUCCESS;
            disputeStatus = DisputeStatus.RESOLVED_PROVIDER;
            _transfer(provider, balance);
            emit FundsDistributed(provider, balance, _reason);
            emit DisputeResolved(provider, _reason);
        }
    }

    // ---------------------------------------------------------------------
    // Emergency controls
    // ---------------------------------------------------------------------

    function emergencyPause() public {
        require(
            msg.sender == client || msg.sender == provider || msg.sender == arbitrator,
            "Unauthorized"
        );
        require(!paused, "Already paused");
        paused = true;
        emit EmergencyPaused(msg.sender);
    }

    function emergencyResume() public {
        require(msg.sender == client || msg.sender == arbitrator, "Unauthorized");
        require(paused, "Not paused");
        paused = false;
        emit EmergencyResumed(msg.sender);
    }

    /// @notice Client may change the arbitrator before the SLA becomes active.
    function setArbitrator(address _arbitrator) public onlyClient {
        require(status == SLAStatus.CREATED, "Arbitrator locked after funding");
        require(disputeStatus == DisputeStatus.NONE, "Dispute in progress");
        require(_arbitrator != address(0), "Invalid arbitrator");
        arbitrator = _arbitrator;
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }

    function getSLADetails()
        public
        view
        returns (
            address,
            address,
            string memory,
            uint256,
            uint256,
            SLAStatus
        )
    {
        return (client, provider, metric, threshold, currentMetricValue, status);
    }

    function getBreachStatus() public view returns (uint256 current, uint256 total) {
        return (breachCount, totalBreaches);
    }

    function getMetricHistory() public view returns (MetricRecord[] memory) {
        return metricHistory;
    }

    function getMetricHistoryLength() public view returns (uint256) {
        return metricHistory.length;
    }

    function getMetricAt(uint256 _index) public view returns (MetricRecord memory) {
        require(_index < metricHistory.length, "Index out of bounds");
        return metricHistory[_index];
    }

    function getPerformanceMetrics()
        public
        view
        returns (
            uint256 totalSubmitted,
            uint256 above,
            uint256 below,
            uint256 complianceRate
        )
    {
        if (performance.totalMetricsSubmitted == 0) {
            return (0, 0, 0, 100);
        }

        uint256 compliance = (performance.metricsAboveThreshold * 100) / performance.totalMetricsSubmitted;
        return (
            performance.totalMetricsSubmitted,
            performance.metricsAboveThreshold,
            performance.metricsBelowThreshold,
            compliance
        );
    }

    function getAnalytics()
        public
        view
        returns (
            uint256 avgValue,
            uint256 totalBreachCount,
            uint256 breachRate,
            uint256 timeElapsed
        )
    {
        uint256 elapsed = startTime == 0 ? 0 : block.timestamp - startTime;
        uint256 bRate = metricCount == 0 ? 0 : (totalBreaches * 100) / metricCount;

        return (avgMetricValue, totalBreaches, bRate, elapsed);
    }

    function getDisputeDetails()
        public
        view
        returns (
            DisputeStatus,
            string memory,
            address
        )
    {
        return (disputeStatus, disputeReason, disputeInitiator);
    }
}