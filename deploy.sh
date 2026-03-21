#!/bin/bash

# Parametric SLA DApp - Deploy Smart Contracts

set -e

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   📋 Deploying Smart Contracts to Hardhat              ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

# Check if Hardhat node is running
echo -e "${BLUE}🔍 Checking if Hardhat node is running...${NC}"
if ! nc -z localhost 8545 2>/dev/null; then
  echo -e "${YELLOW}⚠️  Hardhat node is not running on localhost:8545${NC}"
  echo -e "${BLUE}    To start Hardhat node, run: cd contracts && npm run dev${NC}"
  echo ""
  read -p "Continue with deployment anyway? (y/n) " -n 1 -r
  echo ""
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi

cd "$PROJECT_ROOT/contracts"

echo -e "${BLUE}📦 Deploying contracts...${NC}"
npx hardhat run scripts/deploy.js --network localhost

DEPLOYMENT_FILE="$PROJECT_ROOT/contracts/deployments.json"

if [ -f "$DEPLOYMENT_FILE" ]; then
  echo ""
  echo -e "${GREEN}✅ Contracts deployed successfully!${NC}"
  echo ""
  
  # Extract the SLA Factory address
  SLA_FACTORY=$(grep -o '"slaFactory": "[^"]*' "$DEPLOYMENT_FILE" | cut -d'"' -f4)
  
  echo -e "${BLUE}📋 Deployment Summary:${NC}"
  echo "  SLA Factory Address: $SLA_FACTORY"
  echo ""
  
  echo -e "${YELLOW}📝 Next steps:${NC}"
  echo ""
  echo -e "${BLUE}1. Update frontend/.env.local:${NC}"
  echo "   VITE_CONTRACT_ADDRESS=$SLA_FACTORY"
  echo ""
  echo -e "${BLUE}2. Update backend/.env.local:${NC}"
  echo "   SLA_FACTORY_ADDRESS=$SLA_FACTORY"
  echo ""
  echo -e "${BLUE}3. Restart your frontend and backend services${NC}"
  echo ""
  
  # Optionally update .env files automatically
  read -p "Would you like to update .env files automatically? (y/n) " -n 1 -r
  echo ""
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Update frontend .env.local
    if [ -f "$PROJECT_ROOT/frontend/.env.local" ]; then
      sed -i "s/VITE_CONTRACT_ADDRESS=.*/VITE_CONTRACT_ADDRESS=$SLA_FACTORY/" "$PROJECT_ROOT/frontend/.env.local"
      echo -e "${GREEN}✅ Updated frontend/.env.local${NC}"
    fi
    
    # Update backend .env.local
    if [ -f "$PROJECT_ROOT/backend/.env.local" ]; then
      sed -i "s/SLA_FACTORY_ADDRESS=.*/SLA_FACTORY_ADDRESS=$SLA_FACTORY/" "$PROJECT_ROOT/backend/.env.local"
      echo -e "${GREEN}✅ Updated backend/.env.local${NC}"
    fi
    
    echo ""
    echo -e "${GREEN}✅ Environment files updated!${NC}"
  fi
else
  echo -e "${RED}❌ Deployment failed. Check the output above for errors.${NC}"
  exit 1
fi

echo ""
