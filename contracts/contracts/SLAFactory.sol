// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SLAContract.sol";

contract SLAFactory {
    SLAContract[] public deployedSLAs;
    
    event SLADeployed(address indexed slaAddress, address indexed client, address indexed provider);
    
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
            _providerStake
        );
        
        deployedSLAs.push(sla);
        emit SLADeployed(address(sla), msg.sender, _provider);
        
        return address(sla);
    }
    
    function getDeployedSLAs() public view returns (SLAContract[] memory) {
        return deployedSLAs;
    }
    
    function getSLACount() public view returns (uint256) {
        return deployedSLAs.length;
    }
}
