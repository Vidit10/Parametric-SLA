#!/bin/bash

# Parametric SLA DApp - Run Frontend Dev Server

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

echo ""
echo "╔════════════════════════════════════════════════════════╗"
echo "║   🎨 Frontend Development Server                       ║"
echo "╚════════════════════════════════════════════════════════╝"
echo ""
echo "Starting frontend dev server..."
echo "Available at: http://localhost:3000"
echo ""
echo "Make sure:"
echo "  1. Backend server is running (localhost:5000)"
echo "  2. Hardhat node is running (localhost:8545)"
echo "  3. Contract address is set in .env.local"
echo ""
echo "Press Ctrl+C to stop"
echo ""

cd "$PROJECT_ROOT/frontend"
npm run dev
