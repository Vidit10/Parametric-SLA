# Complete Testing Guide - Parametric SLA DApp

## Pre-Testing Checklist

- [ ] Node.js 16+ installed
- [ ] PostgreSQL 12+ installed and running
- [ ] MetaMask installed in browser
- [ ] Hardhat configured and accounts funded
- [ ] All dependencies installed: `npm run setup`

---

## Phase 1: Environment Setup Testing

### Test 1.1: Blockchain Network
```bash
# Terminal 1
cd contracts
npm run dev:contracts

# Check output:
# - "Local network running on http://127.0.0.1:8545"
# - "Started HTTP server at http://127.0.0.1:8545"
# - No errors in console

✅ PASS if: Network starts without errors
❌ FAIL if: Port already in use or Hardhat errors
```

### Test 1.2: Database Connection
```bash
# Check PostgreSQL running
sudo systemctl status postgresql

# Connect to database
psql -U parametric_sla -d parametric_sla -c "SELECT 1;"

# Expected output: "1" with no errors

✅ PASS if: psql connects and returns result
❌ FAIL if: "connection refused" or authentication errors
```

### Test 1.3: Backend API Server
```bash
# Terminal 2
cd backend
npm run dev:backend

# Check output should show:
# "API Server running on http://localhost:3001"
# "Available endpoints: ..."

# In another terminal, test health check:
curl http://localhost:3001/health

# Expected: { "status": "ok", "timestamp": "...", "uptime": ... }

✅ PASS if: Server starts and health endpoint responds
❌ FAIL if: Port 3001 in use or connection errors
```

### Test 1.4: Frontend React App
```bash
# Terminal 3
cd frontend
npm run dev:frontend

# Check browser console and output:
# "VITE v3.x.x ready in xxx ms"
# "➜  Local:   http://localhost:3000"
# No red errors in console

✅ PASS if: React dev server starts and page loads
❌ FAIL if: Module errors or .env not loaded
```

---

## Phase 2: Smart Contract Testing

### Test 2.1: Contract Deployment
```bash
# In contracts terminal (Hardhat running):
cd contracts
npx hardhat run scripts/deploy.js --network localhost

# Expected output:
# "Deploying SLAFactory..."
# "SLAFactory deployed to: 0x..."
# "Deployment successful"
# Transaction details with gas usage

✅ PASS if: Contract deploys and address returned
❌ FAIL if: "Out of gas" or "Revert" errors
```

### Test 2.2: Contract ABI Verification
```bash
# Check compiled ABI exists
ls -la contracts/artifacts/contracts/SLAContract.sol/SLAContract.json

# Verify ABI has required functions:
grep -c "createSLA\|acceptSLA\|declineSLA\|updateMetric" \
  contracts/artifacts/contracts/SLAContract.sol/SLAContract.json

# Expected: 4 (all functions present)

✅ PASS if: ABI file exists with all required functions
❌ FAIL if: File missing or functions not in ABI
```

---

## Phase 3: Frontend Testing

### Test 3.1: Page Routing
```bash
# In browser, go to http://localhost:3000

# Test routes in this order:
1. /login              ✅ Should show login page
2. /                   ✅ Should redirect to /login (not authenticated)
3. Login with any credentials
4. /dashboard          ✅ Should show client dashboard
5. /create-sla         ✅ Should show SLA creation form
6. /sla-list           ✅ Should show list of SLAs (NEW - was 404)
7. /provider-dashboard ✅ Should show provider dashboard (NEW)
8. /nonexistent        ✅ Should show 404 page

✅ PASS if: All routes load without errors
❌ FAIL if: Any route returns 404 or blank page
```

### Test 3.2: SLA List Page
```bash
# Navigate to http://localhost:3000/sla-list

# Visual checks:
✓ Page title: "My SLAs"
✓ Table with columns: Metric, Threshold, Payment, Your Stake, Created, Action
✓ Mock data displayed (at least 1 SLA)
✓ Status chip shows "ACTIVE"
✓ "Review" button visible and clickable
✓ Details dialog opens on button click
✓ Dialog shows all SLA information

✅ PASS if: All visual elements present and functional
❌ FAIL if: Table empty, buttons don't work, or styling broken
```

### Test 3.3: Provider Dashboard
```bash
# Navigate to http://localhost:3000/provider-dashboard

# Visual checks:
✓ Page title: "Provider Dashboard"
✓ "Pending SLAs" section with table
✓ "Active SLAs" section with grid
✓ Mock pending SLA shown
✓ Review button opens details dialog
✓ Accept button with success feedback
✓ Decline button with warning
✓ SLA moves from pending to active after accept

✅ PASS if: All sections render correctly and flow works
❌ FAIL if: Sections missing, buttons don't transition state
```

### Test 3.4: Metrics Page
```bash
# From SLA List page, click "View Details & Metrics"
# Should navigate to /sla/0x5555.../metrics

# Visual checks:
✓ Page shows metric name: "API Response Time"
✓ Threshold chip: "200 ms"
✓ Status chip: "ACTIVE"
✓ Stats cards visible:
  - Average: 180 ms
  - Min/Max: 150 / 210 ms
  - Pass Rate: 80%
✓ SLA Details card with all information
✓ Recent Metrics table with 10 entries
✓ Pass/Fail status shown with icons
✓ Page auto-refreshes every 3 seconds

✅ PASS if: All components render and data updates every 3s
❌ FAIL if: Stats empty, table not showing, no refresh
```

---

## Phase 4: Backend API Testing

### Test 4.1: Health Check Endpoint
```bash
curl -X GET http://localhost:3001/health

# Expected response:
{
  "status": "ok",
  "timestamp": "2024-01-20T10:30:00.000Z",
  "uptime": 123.456
}

✅ PASS if: Returns 200 with correct structure
❌ FAIL if: Returns error or 500
```

### Test 4.2: ESP32 Device Registration
```bash
curl -X POST http://localhost:3001/api/esp32/register \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": "TEST_ESP32_001",
    "device_name": "Test Device",
    "sla_address": "0x5555555555555555555555555555555555555555",
    "location": "Test Lab"
  }'

# Expected response (201):
{
  "success": true,
  "device_id": "TEST_ESP32_001",
  "api_key": "esp32_5555_xxxxx",
  "message": "Device registered. Use api_key for data submissions."
}

# Save the API key for next tests

✅ PASS if: Returns 201 with valid API key
❌ FAIL if: Returns 400 (bad request) or 500 (server error)
```

### Test 4.3: Submit ESP32 Data
```bash
API_KEY="esp32_5555_xxxxx"  # From previous test

curl -X POST http://localhost:3001/api/esp32/data \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "sensor_type": "api_latency",
    "value": 150,
    "unit": "ms",
    "timestamp": '$(date +%s000)',
    "raw_data": {
      "response_time_ms": 150,
      "status_code": 200
    }
  }'

# Expected response (200):
{
  "success": true,
  "metric_id": 1,
  "passes_threshold": true,
  "threshold": 200,
  "timestamp": "2024-01-20T10:30:00.000Z"
}

✅ PASS if: Returns 200 with metric_id and pass status
❌ FAIL if: API key validation fails (401) or bad request (400)
```

### Test 4.4: Get Metrics
```bash
curl "http://localhost:3001/api/metrics/0x5555555555555555555555555555555555555555"

# Expected response (200):
{
  "sla_address": "0x5555...",
  "count": 1,
  "limit": 100,
  "offset": 0,
  "metrics": [
    {
      "id": 1,
      "value": 150,
      "timestamp": "2024-01-20T10:30:00.000Z",
      "source": "esp32",
      "passes_threshold": true
    }
  ]
}

✅ PASS if: Returns metrics with correct structure
❌ FAIL if: Empty array or 404 error
```

### Test 4.5: Get Metrics Summary
```bash
curl "http://localhost:3001/api/metrics/0x5555555555555555555555555555555555555555/summary"

# Expected response (200):
{
  "sla_address": "0x5555...",
  "period": "hourly",
  "overall_stats": {
    "total_readings": 1,
    "total_passing": 1,
    "total_failing": 0,
    "overall_compliance": 100
  }
}

✅ PASS if: Returns compliance statistics
❌ FAIL if: Stats missing or zeros when should have data
```

### Test 4.6: Batch Data Submission
```bash
curl -X POST http://localhost:3001/api/esp32/batch \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $API_KEY" \
  -d '{
    "metrics": [
      {"sensor_type": "latency", "value": 160, "unit": "ms", "timestamp": '$(date +%s000)'},
      {"sensor_type": "latency", "value": 170, "unit": "ms", "timestamp": '$(date +%s000)'},
      {"sensor_type": "latency", "value": 180, "unit": "ms", "timestamp": '$(date +%s000)'}
    ]
  }'

# Expected response (200):
{
  "success": true,
  "total_submitted": 3,
  "total_recorded": 3,
  "results": [
    {"sensor_type": "latency", "value": 160, "passes_threshold": true},
    {"sensor_type": "latency", "value": 170, "passes_threshold": true},
    {"sensor_type": "latency", "value": 180, "passes_threshold": true}
  ]
}

✅ PASS if: All 3 metrics recorded successfully
❌ FAIL if: Count mismatch or submission fails
```

---

## Phase 5: Database Testing

### Test 5.1: Database Tables Created
```bash
psql -U parametric_sla -d parametric_sla -c "\dt"

# Expected tables:
# sla_records
# metrics_data
# compliance_summary
# esp32_devices
# sla_events
# ml_training_data

✅ PASS if: All 6 tables listed
❌ FAIL if: Missing tables or error
```

### Test 5.2: Verify Data Insertion
```bash
# Check if ESP32 data was inserted from API tests
psql -U parametric_sla -d parametric_sla -c "SELECT COUNT(*) FROM metrics_data;"

# Expected: at least 4 (from tests 4.3 and 4.6)

✅ PASS if: COUNT > 0
❌ FAIL if: COUNT = 0 (data not being stored)
```

### Test 5.3: Check Indexes
```bash
psql -U parametric_sla -d parametric_sla -c "\d metrics_data"

# Should show indexes like:
# idx_sla_address
# idx_metric_timestamp
# idx_data_source
# idx_metrics_sla_timestamp

✅ PASS if: All indexes created
❌ FAIL if: No indexes or query_plan doesn't use them
```

---

## Phase 6: Integration Testing

### Test 6.1: End-to-End Flow
```
1. Register ESP32 Device ✅
   curl -X POST /api/esp32/register
   └─▶ Device created in esp32_devices table

2. Submit Data ✅
   curl -X POST /api/esp32/data
   └─▶ Data stored in metrics_data table

3. Query Metrics ✅
   curl GET /api/metrics/:address
   └─▶ Frontend receives data

4. Frontend Displays ✅
   User sees metrics on page
   Updates every 3 seconds

FULL FLOW RESULT: ✅ PASS
```

### Test 6.2: Error Handling
```bash
# Test 1: Invalid API Key
curl -X POST http://localhost:3001/api/esp32/data \
  -H "X-API-Key: invalid_key" \
  -d '{"sensor_type": "test", "value": 100}'
# Expected: 403 Forbidden

# Test 2: Invalid SLA Address
curl -X POST http://localhost:3001/api/esp32/register \
  -d '{"device_id": "test", "sla_address": "invalid"}'
# Expected: 400 Bad Request

# Test 3: Missing Required Fields
curl -X POST http://localhost:3001/api/esp32/data \
  -H "X-API-Key: valid_key" \
  -d '{"sensor_type": "test"}'
# Expected: 400 Bad Request (missing value)

✅ PASS if: All error cases handled correctly
❌ FAIL if: Returns 500 instead of appropriate 4xx
```

---

## Phase 7: Performance Testing

### Test 7.1: API Response Times
```bash
# Test 100 requests and measure response time
for i in {1..100}; do
  time curl -s http://localhost:3001/api/metrics/0x5555... > /dev/null
done

# Expected:
# - Min response time: <50ms
# - Average: <100ms
# - Max: <500ms
# - 95th percentile: <200ms

✅ PASS if: Average < 100ms
❌ FAIL if: Average > 200ms
```

### Test 7.2: Database Query Performance
```bash
# Check explain plan for common queries
psql -U parametric_sla -d parametric_sla << EOF
EXPLAIN ANALYZE
SELECT * FROM metrics_data 
WHERE sla_address = '0x5555...' 
ORDER BY metric_timestamp DESC 
LIMIT 100;
EOF

# Look for:
# - "Seq Scan" with high cost = BAD (add index)
# - "Index Scan" = GOOD (index being used)
# - Execution time < 100ms = GOOD

✅ PASS if: Uses index and executes < 100ms
❌ FAIL if: Full table scan or slow execution
```

### Test 7.3: Frontend Rendering Performance
```bash
# In browser console:
performance.mark('start');
// Wait for page to fully load
performance.mark('end');
performance.measure('load', 'start', 'end');
console.log(performance.getEntriesByName('load')[0].duration);

# Expected: < 2000ms (2 seconds)

✅ PASS if: < 2000ms
❌ FAIL if: > 3000ms (slowdown)
```

---

## Phase 8: Security Testing

### Test 8.1: API Key Validation
```bash
# Attempt with no API key
curl -X POST http://localhost:3001/api/esp32/data \
  -d '{"sensor_type": "test", "value": 100}'
# Expected: 401 Unauthorized

# Attempt with invalid API key
curl -X POST http://localhost:3001/api/esp32/data \
  -H "X-API-Key: fake_key_12345" \
  -d '{"sensor_type": "test", "value": 100}'
# Expected: 403 Forbidden

✅ PASS if: Both requests rejected
❌ FAIL if: Either request succeeds
```

### Test 8.2: Input Validation
```bash
# Test SQL injection attempt
curl -X POST http://localhost:3001/api/esp32/register \
  -d '{"device_id": "test\"; DROP TABLE metrics_data; --"}'
# Expected: 400 Bad Request or sanitized

# Test malicious payload
curl -X POST http://localhost:3001/api/esp32/data \
  -H "X-API-Key: $API_KEY" \
  -d '{"sensor_type": "<script>alert(1)</script>", "value": 100}'
# Expected: 400 or sanitized

✅ PASS if: Malicious input rejected/sanitized
❌ FAIL if: Input accepted as-is
```

---

## Test Results Summary Template

```markdown
# Test Execution Report
Date: 2024-01-20
Tester: [Your Name]
Environment: Ubuntu 22.04 | Node v18 | PostgreSQL 14

## Phase Results:
- [ ] Phase 1: Environment Setup - PASS / FAIL
- [ ] Phase 2: Smart Contracts - PASS / FAIL
- [ ] Phase 3: Frontend - PASS / FAIL
- [ ] Phase 4: Backend API - PASS / FAIL
- [ ] Phase 5: Database - PASS / FAIL
- [ ] Phase 6: Integration - PASS / FAIL
- [ ] Phase 7: Performance - PASS / FAIL
- [ ] Phase 8: Security - PASS / FAIL

## Failed Tests:
1. [Test Name] - Expected: X, Got: Y
   Solution: ...

## Performance Metrics:
- Average API response: XXms
- Database query time: XXms
- Frontend load time: XXms

## Overall Result: ✅ PASS / ❌ FAIL

## Sign-off:
Approved by: ________________
Date: ________________
```

---

## Quick Test Commands Reference

```bash
# One-line tests
curl http://localhost:3001/health
curl -X POST http://localhost:3001/api/esp32/register -H "Content-Type: application/json" -d '{"device_id":"test","sla_address":"0x0000000000000000000000000000000000000000"}'
psql -U parametric_sla -d parametric_sla -c "SELECT COUNT(*) FROM metrics_data;"

# Multi-test script
#!/bin/bash
echo "Testing API..."
curl -s http://localhost:3001/health | jq .
echo "Testing DB..."
psql -U parametric_sla -d parametric_sla -c "SELECT 1;"
echo "Testing contracts..."
npx hardhat accounts | head -1
```

---

## Support & Debugging

If tests fail:

1. Check error messages in terminal output
2. Review logs: `tail -f backend/logs/*.log`
3. Verify all services running: `ps aux | grep node`
4. Check ports: `lsof -i :3000 :3001 :8545`
5. Restart services: `npm run setup`

**Need help?** Refer to `/FEATURE_IMPLEMENTATION.md` for detailed troubleshooting.
