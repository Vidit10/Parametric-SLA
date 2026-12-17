// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SLAContract.sol";

/// @title SLAFactory
/// @notice Deploys and indexes SLAContract instances.
/// @dev The factory owner is used as the default arbitrator (and therefore the
///      oracle signer) for every SLA it deploys.
contract SLAFactory {
    SLAContract[] public deployedSLAs;
    address public owner;

    /// @notice SLAs in which an address participates as client or provider.
    mapping(address => address[]) public userSLAs;

    event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider);

    constructor() {
        owner = msg.sender;
    }

    /// @notice Deploy a new SLA with the caller as client and the factory owner as arbitrator.
    function createSLA(
        address _provider,
        string memory _metric,
        uint256 _threshold,
        uint256 _duration,
        uint256 _clientPayment,
        uint256 _providerStake
    ) public returns (address) {
        require(_provider != address(0), "Invalid provider");
        require(_provider != msg.sender, "Provider cannot be client");
        require(bytes(_metric).length > 0, "Metric required");
        require(_duration > 0, "Duration must be positive");
        require(_clientPayment > 0, "Client payment must be positive");
        require(_providerStake > 0, "Provider stake must be positive");

        SLAContract sla = new SLAContract(
            msg.sender,
            _provider,
            _metric,
            _threshold,
            _duration,
            _clientPayment,
            _providerStake,
            owner
        );

        deployedSLAs.push(sla);

        userSLAs[msg.sender].push(address(sla));
        userSLAs[_provider].push(address(sla));

        emit SLADeployed(address(sla), msg.sender, _provider);

        return address(sla);
    }

    function getDeployedSLAs() public view returns (SLAContract[] memory) {
        return deployedSLAs;
    }

    function getSLACount() public view returns (uint256) {
        return deployedSLAs.length;
    }

    function getSLAByIndex(uint256 _index) public view returns (address) {
        require(_index < deployedSLAs.length, "Index out of bounds");
        return address(deployedSLAs[_index]);
    }

    function getUserSLAs(address _user) public view returns (address[] memory) {
        return userSLAs[_user];
    }

    function getUserSLACount(address _user) public view returns (uint256) {
        return userSLAs[_user].length;
    }
}