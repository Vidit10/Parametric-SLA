#!/bin/bash

# Parametric SLA DApp - Run Backend Server

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   🚀 Backend API Server                                ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "Starting backend server..."
echo "Available at: http://localhost:5000"
echo "Health check: http://localhost:5000/health"
echo ""
echo "Make sure:"
echo "  1. Hardhat node is running (localhost:8545)"
echo "  2. .env.local file is configured"
echo ""
echo "Press Ctrl+C to stop"
echo ""

cd "$PROJECT_ROOT/backend"
npm run dev
