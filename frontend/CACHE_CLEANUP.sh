#!/bin/bash
echo "🧹 Cleaning Vite cache and dependencies..."
rm -rf node_modules/.vite
rm -rf dist
rm -rf .cache
echo "✅ Cache cleaned"
echo ""
echo "📝 Verifying .env file..."
cat .env
echo ""
echo "✅ Ready to restart. Run: npm run dev:frontend"
