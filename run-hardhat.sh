#!/bin/bash

# Parametric SLA DApp - Run Hardhat Node

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   🔗 Hardhat Local Node                                ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "Starting Hardhat node..."
echo "Available at: http://localhost:8545"
echo ""
echo "Press Ctrl+C to stop"
echo ""

cd "$PROJECT_ROOT/contracts"
npm run dev
