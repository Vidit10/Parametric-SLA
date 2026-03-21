#!/bin/bash

# Parametric SLA DApp - Run All Services
# This script starts all services in separate tmux sessions

set -e

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   ▶️  Starting Parametric SLA DApp Services            ║"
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

# Check if tmux is available
if ! command -v tmux &> /dev/null; then
  echo -e "${YELLOW}ℹ️  tmux is not installed. Starting services sequentially instead...${NC}"
  echo ""
  echo -e "${BLUE}Step 1: Starting Hardhat Node...${NC}"
  cd "$PROJECT_ROOT/contracts"
  npm run dev &
  HARDHAT_PID=$!
  sleep 3
  
  echo ""
  echo -e "${BLUE}Step 2: Starting Backend Server...${NC}"
  cd "$PROJECT_ROOT/backend"
  npm run dev &
  BACKEND_PID=$!
  sleep 3
  
  echo ""
  echo -e "${BLUE}Step 3: Starting Frontend Dev Server...${NC}"
  cd "$PROJECT_ROOT/frontend"
  npm run dev &
  FRONTEND_PID=$!
  
  echo ""
  echo -e "${GREEN}✅ All services started!${NC}"
  echo ""
  echo -e "${BLUE}Service URLs:${NC}"
  echo "  🔗 Frontend:  http://localhost:3000"
  echo "  🔗 Backend:   http://localhost:5000"
  echo "  🔗 Hardhat:   http://localhost:8545"
  echo ""
  echo -e "${YELLOW}⚠️  All processes running in background. Press Ctrl+C to stop all.${NC}"
  
  # Wait for all processes
  wait
  exit 0
fi

# Use tmux for better session management
SESSION_NAME="sla-dapp"

# Check if session already exists
if tmux has-session -t "$SESSION_NAME" 2>/dev/null; then
  echo -e "${YELLOW}ℹ️  Session '$SESSION_NAME' already exists${NC}"
  echo -e "${BLUE}Attaching to existing session...${NC}"
  tmux attach-session -t "$SESSION_NAME"
  exit 0
fi

# Create tmux session
tmux new-session -d -s "$SESSION_NAME" -x 200 -y 50

# Window 0: Hardhat Node
echo -e "${BLUE}📦 Starting Hardhat Node...${NC}"
tmux send-keys -t "$SESSION_NAME:0" "cd '$PROJECT_ROOT/contracts' && npm run dev" Enter
sleep 2

# Window 1: Backend
echo -e "${BLUE}📦 Starting Backend Server...${NC}"
tmux new-window -t "$SESSION_NAME" -n "backend"
tmux send-keys -t "$SESSION_NAME:1" "cd '$PROJECT_ROOT/backend' && npm run dev" Enter
sleep 2

# Window 2: Frontend
echo -e "${BLUE}📦 Starting Frontend Dev Server...${NC}"
tmux new-window -t "$SESSION_NAME" -n "frontend"
tmux send-keys -t "$SESSION_NAME:2" "cd '$PROJECT_ROOT/frontend' && npm run dev" Enter
sleep 2

# Window 3: Observer - shows all logs
echo -e "${BLUE}📦 Setting up logging window...${NC}"
tmux new-window -t "$SESSION_NAME" -n "logs"
tmux send-keys -t "$SESSION_NAME:3" "echo 'Parametric SLA DApp - All Services Running'; echo ''; echo 'Windows:'; echo '  [0] Hardhat Node       (localhost:8545)'; echo '  [1] Backend Server     (localhost:5000)'; echo '  [2] Frontend Dev       (localhost:3000)'; echo '  [3] Logs               (this window)'; echo ''; echo 'Use Ctrl+B then [0-3] to navigate or just Ctrl+C to exit';" Enter

echo ""
echo -e "${GREEN}✅ All services started in tmux session!${NC}"
echo ""
echo -e "${BLUE}📍 Service URLs:${NC}"
echo "  🔗 Frontend:  http://localhost:3000"
echo "  🔗 Backend:   http://localhost:5000"
echo "  🔗 Hardhat:   http://localhost:8545"
echo ""
echo -e "${BLUE}🎮 Tmux Commands:${NC}"
echo "  Ctrl+B then [0-3] : Switch to window (Hardhat/Backend/Frontend/Logs)"
echo "  Ctrl+B then N     : Next window"
echo "  Ctrl+B then P     : Previous window"
echo "  Ctrl+B then D     : Detach (services keep running)"
echo "  Ctrl+C            : Stop current service"
echo ""
echo -e "${BLUE}📋 To kill the entire session:${NC}"
echo "  ${GREEN}tmux kill-session -t $SESSION_NAME${NC}"
echo ""

# Attach to the session
tmux attach-session -t "$SESSION_NAME:2"
