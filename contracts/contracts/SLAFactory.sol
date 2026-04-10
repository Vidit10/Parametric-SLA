// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SLAContract.sol";

contract SLAFactory {
    SLAContract[] public deployedSLAs;
    address public owner;
    
    // Track SLAs by user (client or provider)
    mapping(address => address[]) public userSLAs;
    
    event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider);

    constructor() {
        owner = msg.sender;
    }
    
    function createSLA(
        address _provider,
        string memory _metric,
        uint256 _threshold,
        uint256 _duration,
        uint256 _clientPayment,
        uint256 _providerStake
    ) public returns (address) {
        SLAContract sla = new SLAContract(
            msg.sender,  // client is the caller
            _provider,
            _metric,
            _threshold,
            _duration,
            _clientPayment,
            _providerStake,
            owner
        );
        
        deployedSLAs.push(sla);
        
        // Track SLA for both client and provider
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
