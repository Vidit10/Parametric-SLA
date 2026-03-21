#!/bin/bash

# Parametric SLA DApp - Setup Script
# This script sets up the entire project including all dependencies

set -e

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║   🚀 Parametric SLA DApp - Complete Setup                 ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if Node.js is installed
echo -e "${BLUE}🔍 Checking prerequisites...${NC}"
if ! command -v node &> /dev/null; then
  echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Node.js ${$(node -v)}${NC}"

if ! command -v npm &> /dev/null; then
  echo -e "${RED}❌ npm is not installed. Please install npm first.${NC}"
  exit 1
fi
echo -e "${GREEN}✅ npm $(npm -v)${NC}"

# Get the script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

echo ""
echo -e "${BLUE}📁 Project root: ${PROJECT_ROOT}${NC}"

# Install root dependencies
echo ""
echo -e "${BLUE}📦 Installing root dependencies...${NC}"
cd "$PROJECT_ROOT"
npm install

# Install frontend dependencies
echo ""
echo -e "${BLUE}📦 Installing frontend dependencies...${NC}"
cd "$PROJECT_ROOT/frontend"
npm install

# Install backend dependencies
echo ""
echo -e "${BLUE}📦 Installing backend dependencies...${NC}"
cd "$PROJECT_ROOT/backend"
npm install

# Install contract dependencies
echo ""
echo -e "${BLUE}📦 Installing smart contract dependencies...${NC}"
cd "$PROJECT_ROOT/contracts"
npm install

# Create .env files from examples
echo ""
echo -e "${BLUE}📝 Setting up environment files...${NC}"

# Frontend .env.local
if [ ! -f "$PROJECT_ROOT/frontend/.env.local" ]; then
  echo -e "${YELLOW}ℹ️  Creating frontend/.env.local${NC}"
  cat > "$PROJECT_ROOT/frontend/.env.local" << 'EOF'
VITE_APP_NAME=Parametric SLA DApp
VITE_API_URL=http://localhost:5000
VITE_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000
EOF
  echo -e "${GREEN}✅ frontend/.env.local created${NC}"
else
  echo -e "${GREEN}✅ frontend/.env.local already exists${NC}"
fi

# Backend .env.local
if [ ! -f "$PROJECT_ROOT/backend/.env.local" ]; then
  echo -e "${YELLOW}ℹ️  Creating backend/.env.local${NC}"
  cat > "$PROJECT_ROOT/backend/.env.local" << 'EOF'
NODE_ENV=development
PORT=5000
RPC_URL=http://localhost:8545
PRIVATE_KEY=ac0974bec39a17e36ba4a6b4d238ff944bacb476c6b8d6c1f02960247590:
SLA_FACTORY_ADDRESS=0x0000000000000000000000000000000000000000
ORACLE_ID=default-oracle
JWT_SECRET=your-secret-key-change-in-production
LOG_LEVEL=info
ENABLE_ORACLE=false
EOF
  echo -e "${GREEN}✅ backend/.env.local created${NC}"
else
  echo -e "${GREEN}✅ backend/.env.local already exists${NC}"
fi

# Contracts .env.local
if [ ! -f "$PROJECT_ROOT/contracts/.env.local" ]; then
  echo -e "${YELLOW}ℹ️  Creating contracts/.env.local${NC}"
  cat > "$PROJECT_ROOT/contracts/.env.local" << 'EOF'
HARDHAT_NETWORK=localhost
REPORT_GAS=false
EOF
  echo -e "${GREEN}✅ contracts/.env.local created${NC}"
else
  echo -e "${GREEN}✅ contracts/.env.local already exists${NC}"
fi

# Compile smart contracts
echo ""
echo -e "${BLUE}🔨 Compiling smart contracts...${NC}"
cd "$PROJECT_ROOT/contracts"
npx hardhat compile

# Build frontend
echo ""
echo -e "${BLUE}🔨 Building frontend...${NC}"
cd "$PROJECT_ROOT/frontend"
npm run build

echo ""
echo -e "${YELLOW}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✅  Setup completed successfully!${NC}"
echo -e "${YELLOW}════════════════════════════════════════════════════════════${NC}"

echo ""
echo -e "${BLUE}📋 Next steps:${NC}"
echo ""
echo -e "${YELLOW}1. Start Smart Contracts (Hardhat Node):${NC}"
echo "   ${GREEN}cd contracts && npm run dev${NC}"
echo "   (or use: ${GREEN}./run-hardhat.sh${NC})"
echo ""
echo -e "${YELLOW}2. Deploy Contracts (in new terminal):${NC}"
echo "   ${GREEN}cd contracts && npx hardhat run scripts/deploy.js --network localhost${NC}"
echo "   (or use: ${GREEN}./deploy.sh${NC})"
echo ""
echo -e "${YELLOW}3. Update contract address in .env files${NC}"
echo ""
echo -e "${YELLOW}4. Start Backend (in new terminal):${NC}"
echo "   ${GREEN}cd backend && npm run dev${NC}"
echo "   (or use: ${GREEN}./run-backend.sh${NC})"
echo ""
echo -e "${YELLOW}5. Start Frontend (in new terminal):${NC}"
echo "   ${GREEN}cd frontend && npm run dev${NC}"
echo "   (or use: ${GREEN}./run-frontend.sh${NC})"
echo ""
echo -e "${YELLOW}OR run everything at once:${NC}"
echo "   ${GREEN}./run-all.sh${NC}"
echo ""
echo -e "${BLUE}📖 Documentation:${NC}"
echo "   - README.md - Overview and architecture"
echo "   - GETTING_STARTED.md - Quick start guide"
echo "   - DEPLOYMENT.md - Smart contract deployment"
echo "   - API.md - Backend API documentation"
echo ""
echo -e "${GREEN}Happy building! 🎉${NC}"
echo ""
