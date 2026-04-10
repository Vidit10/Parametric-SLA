// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

enum SLAStatus { CREATED, FUNDED, ACTIVE, BREACHED, SUCCESS, DISPUTED, RESOLVED }
enum DisputeStatus { NONE, PENDING, RESOLVED_CLIENT, RESOLVED_PROVIDER }

contract SLAContract {
    // Core State variables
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
    
    // Advanced Features
    uint256 public breachCount;
    uint256 public totalBreaches;
    uint256 public avgMetricValue;
    uint256 public metricCount;
    
    // Dispute Management
    DisputeStatus public disputeStatus = DisputeStatus.NONE;
    string public disputeReason;
    address public disputeInitiator;
    
    // Metric History
    struct MetricRecord {
        uint256 timestamp;
        uint256 value;
        bool breached;
    }
    MetricRecord[] public metricHistory;
    
    // Performance Tracking
    struct PerformanceMetrics {
        uint256 totalMetricsSubmitted;
        uint256 metricsAboveThreshold;
        uint256 metricsBelowThreshold;
        uint256 lastUpdateTime;
        uint256 uptime;
    }
    PerformanceMetrics public performance;
    
    // Events
    event SLACreated(address indexed client, address indexed provider, string metric, uint256 threshold);
    event ClientFunded(address indexed client, uint256 amount);
    event ProviderFunded(address indexed provider, uint256 amount);
    event MetricUpdated(uint256 value, uint256 timestamp);
    event MetricHistoryRecorded(uint256 value, bool breached);
    event SLABreached(string reason, uint256 timestamp);
    event SLASucceeded();
    event FundsDistributed(address recipient, uint256 amount, string reason);
    event DisputeInitiated(address initiator, string reason);
    event DisputeResolved(address winner, string resolution);
    event PerformanceUpdated(uint256 uptime, uint256 compliance);
    event EmergencyPaused(address pauser);
    event EmergencyResumed(address resumer);
    
    // Modifiers
    modifier onlyClient() {
        require(msg.sender == client, "Only client can call this");
        _;
    }
    
    modifier onlyProvider() {
        require(msg.sender == provider, "Only provider can call this");
        _;
    }
    
    modifier onlyActive() {
        require(status == SLAStatus.ACTIVE, "SLA is not active");
        require(!paused, "SLA is paused");
        _;
    }
    
    modifier onlyArbitrator() {
        require(msg.sender == arbitrator, "Only arbitrator can call this");
        _;
    }
    
    modifier notPaused() {
        require(!paused, "Contract is paused");
        _;
    }
    
    // Constructor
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
        client = _client;
        provider = _provider;
        arbitrator = _arbitrator;
        metric = _metric;
        threshold = _threshold;
        duration = _duration;
        clientPayment = _clientPayment;
        providerStake = _providerStake;
        status = SLAStatus.CREATED;
        paused = false;
        breachCount = 0;
        totalBreaches = 0;
        metricCount = 0;
        
        // Initialize performance metrics
        performance = PerformanceMetrics(0, 0, 0, 0, 100);
        
        emit SLACreated(_client, _provider, _metric, _threshold);
    }
    
    // Client deposits funds
    function depositClientFunds() public payable onlyClient {
        require(msg.value == clientPayment, "Incorrect payment amount");
        require(!clientFunded, "Client already funded");
        
        clientFunded = true;
        emit ClientFunded(client, msg.value);
        
        checkIfBothFunded();
    }
    
    // Provider deposits stake
    function depositProviderStake() public payable onlyProvider {
        require(msg.value == providerStake, "Incorrect stake amount");
        require(!providerFunded, "Provider already funded");
        
        providerFunded = true;
        emit ProviderFunded(provider, msg.value);
        
        checkIfBothFunded();
    }
    
    // Check if both parties have funded
    function checkIfBothFunded() internal {
        if (clientFunded && providerFunded) {
            status = SLAStatus.ACTIVE;
            startTime = block.timestamp;
        }
    }
    
    // Provider accepts the SLA offer
    function acceptSLA() public onlyProvider {
        require(status == SLAStatus.CREATED, "SLA must be in CREATED status to accept");
        require(clientFunded, "Client funds not deposited yet");
        require(!providerFunded, "Provider has already funded or accepted");
        
        // Deposit provider stake
        depositProviderStake();
        
        emit ProviderAccepted(provider, providerStake);
    }
    
    // Provider declines the SLA offer
    function declineSLA() public onlyProvider {
        require(status == SLAStatus.CREATED, "SLA must be in CREATED status to decline");
        require(!providerFunded, "Cannot decline after funding");
        
        // Return client funds
        if (clientFunded) {
            (bool success, ) = payable(client).call{value: clientPayment}("");
            require(success, "Failed to refund client");
            clientFunded = false;
        }
        
        // Mark as declined
        status = SLAStatus.DISPUTED; // Use DISPUTED to indicate declined
        emit ProviderDeclined(provider);
    }
    
    // Event for provider acceptance
    event ProviderAccepted(address indexed provider, uint256 stake);
    
    // Event for provider decline
    event ProviderDeclined(address indexed provider);
    
    // Oracle submits metric data with enhanced tracking
    function updateMetric(uint256 _value) public onlyActive notPaused {
        currentMetricValue = _value;
        bool isBreach = _value < threshold;
        
        // Record metric history
        metricHistory.push(MetricRecord(block.timestamp, _value, isBreach));
        
        // Update performance metrics
        performance.totalMetricsSubmitted += 1;
        if (isBreach) {
            performance.metricsBelowThreshold += 1;
            breachCount += 1;
        } else {
            performance.metricsAboveThreshold += 1;
        }
        performance.lastUpdateTime = block.timestamp;
        
        // Update average
        if (avgMetricValue == 0) {
            avgMetricValue = _value;
        } else {
            avgMetricValue = (avgMetricValue + _value) / 2;
        }
        metricCount += 1;
        
        emit MetricUpdated(_value, block.timestamp);
        emit MetricHistoryRecorded(_value, isBreach);
        
        // Evaluate condition
        evaluateCondition(_value);
    }
    
    // Evaluate if SLA condition is violated with automatic pause
    function evaluateCondition(uint256 _value) internal {
        if (_value < threshold) {
            totalBreaches += 1;
            
            if (breachCount >= 3) {
                // Auto-breach after 3 consecutive breaches
                status = SLAStatus.BREACHED;
                emit SLABreached("Multiple metric breaches detected", block.timestamp);
                settleSLABreach();
            }
        } else {
            // Reset breach counter on successful metric
            breachCount = 0;
        }
    }
    
    // Check if breach should be triggered (provider loses stake)
    function checkBreach() public onlyActive {
        require(totalBreaches > 0, "No breaches recorded");
        
        if (breachCount >= 3) {
            status = SLAStatus.BREACHED;
            emit SLABreached("SLA threshold breached - provider lost stake", block.timestamp);
            settleSLABreach();
        }
    }
    
    // Get current breach count
    function getBreachStatus() public view returns (uint256 current, uint256 total) {
        return (breachCount, totalBreaches);
    }
    
    // Check if SLA period has ended
    function checkDeadline() public onlyActive {
        require(block.timestamp >= startTime + duration, "SLA period not ended");
        
        // If we reach here, SLA was successful
        status = SLAStatus.SUCCESS;
        emit SLASucceeded();
        
        settleSLASuccess();
    }
    
    // Settle SLA on breach (provider loses stake)
    function settleSLABreach() internal {
        uint256 totalCompensation = clientPayment + providerStake;
        
        (bool success, ) = client.call{value: totalCompensation}("");
        require(success, "Transfer failed");
        
        emit FundsDistributed(client, totalCompensation, "SLA Breach - Provider failed to meet threshold");
    }
    
    // Settle SLA on success (provider gets paid)
    function settleSLASuccess() internal {
        uint256 totalForProvider = clientPayment + providerStake;
        
        (bool success, ) = provider.call{value: totalForProvider}("");
        require(success, "Transfer failed");
        
        emit FundsDistributed(provider, totalForProvider, "SLA Success - Provider met all requirements");
    }
    
    // Get contract balance
    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }
    
    // Get SLA details
    function getSLADetails() public view returns (
        address,
        address,
        string memory,
        uint256,
        uint256,
        SLAStatus
    ) {
        return (client, provider, metric, threshold, currentMetricValue, status);
    }
    
    // ============== ADVANCED FEATURES ==============
    
    // Dispute Resolution
    function initiateSLADispute(string memory _reason) public {
        require(msg.sender == client || msg.sender == provider, "Only parties can initiate");
        require(status != SLAStatus.RESOLVED, "SLA already resolved");
        
        status = SLAStatus.DISPUTED;
        disputeStatus = DisputeStatus.PENDING;
        disputeReason = _reason;
        disputeInitiator = msg.sender;
        
        emit DisputeInitiated(msg.sender, _reason);
    }
    
    function resolveDispute(bool _isClientWinner) public onlyArbitrator {
        require(disputeStatus == DisputeStatus.PENDING, "No pending dispute");
        
        if (_isClientWinner) {
            disputeStatus = DisputeStatus.RESOLVED_CLIENT;
            status = SLAStatus.RESOLVED;
            uint256 compensation = clientPayment + (providerStake / 2);
            (bool success, ) = client.call{value: compensation}("");
            require(success, "Transfer failed");
            emit FundsDistributed(client, compensation, "Dispute resolved for client");
            
            // Remaining to provider
            (bool success2, ) = provider.call{value: address(this).balance}("");
            require(success2, "Transfer failed");
            emit FundsDistributed(provider, address(this).balance, "Dispute resolved remainder");
        } else {
            disputeStatus = DisputeStatus.RESOLVED_PROVIDER;
            status = SLAStatus.RESOLVED;
            uint256 compensation = clientPayment + providerStake;
            (bool success, ) = provider.call{value: compensation}("");
            require(success, "Transfer failed");
            emit FundsDistributed(provider, compensation, "Dispute resolved for provider");
        }
        
        emit DisputeResolved(_isClientWinner ? client : provider, "Dispute arbitrated");
    }

    // Admin/arbitrator emergency settlement override
    function adminSettle(bool _isClientWinner, string memory _reason) public onlyArbitrator {
        require(status != SLAStatus.RESOLVED, "SLA already resolved");
        uint256 availableBalance = address(this).balance;
        require(availableBalance > 0, "No funds in SLA contract");

        if (_isClientWinner) {
            status = SLAStatus.BREACHED;
            disputeStatus = DisputeStatus.RESOLVED_CLIENT;
            (bool success, ) = client.call{value: availableBalance}("");
            require(success, "Transfer failed");
            emit FundsDistributed(client, availableBalance, _reason);
            emit DisputeResolved(client, _reason);
        } else {
            status = SLAStatus.SUCCESS;
            disputeStatus = DisputeStatus.RESOLVED_PROVIDER;
            (bool success, ) = provider.call{value: availableBalance}("");
            require(success, "Transfer failed");
            emit FundsDistributed(provider, availableBalance, _reason);
            emit DisputeResolved(provider, _reason);
        }
    }
    
    // Emergency Pause/Resume
    function emergencyPause() public {
        require(msg.sender == client || msg.sender == provider || msg.sender == arbitrator, "Unauthorized");
        paused = true;
        emit EmergencyPaused(msg.sender);
    }
    
    function emergencyResume() public onlyClient {
        paused = false;
        emit EmergencyResumed(msg.sender);
    }
    
    // Get Metric History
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
    
    // Get Performance Metrics
    function getPerformanceMetrics() public view returns (
        uint256 totalSubmitted,
        uint256 above,
        uint256 below,
        uint256 complianceRate
    ) {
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
    
    // Get Analytics
    function getAnalytics() public view returns (
        uint256 avgValue,
        uint256 totalBreachCount,
        uint256 breachRate,
        uint256 timeElapsed
    ) {
        uint256 elapsed = status == SLAStatus.CREATED ? 0 : block.timestamp - startTime;
        uint256 bRate = metricCount == 0 ? 0 : (totalBreaches * 100) / metricCount;
        
        return (avgMetricValue, totalBreaches, bRate, elapsed);
    }
    
    // Set Arbitrator
    function setArbitrator(address _arbitrator) public onlyClient {
        require(_arbitrator != address(0), "Invalid arbitrator");
        arbitrator = _arbitrator;
    }
    
    // Administrative view for dispute details
    function getDisputeDetails() public view returns (
        DisputeStatus,
        string memory,
        address
    ) {
        return (disputeStatus, disputeReason, disputeInitiator);
    }
}
