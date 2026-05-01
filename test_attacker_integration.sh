#!/bin/bash
# Test script for Attacker Agent Integration
# Run this after starting the Django server

echo "=========================================="
echo "Attacker Agent Integration Test Suite"
echo "=========================================="
echo ""

BASE_URL="http://localhost:8000/api/v1/attacker"

# Test 1: Health Check
echo "Test 1: Health Check"
echo "--------------------"
curl -s "$BASE_URL/health/" | python -m json.tool
echo ""
echo ""

# Test 2: List All Patterns
echo "Test 2: List All Attack Patterns"
echo "--------------------------------"
curl -s "$BASE_URL/patterns/" | python -m json.tool | head -50
echo ""
echo ""

# Test 3: Filter by Category
echo "Test 3: Filter by Category (data_exfiltration)"
echo "----------------------------------------------"
curl -s "$BASE_URL/patterns/?category=data_exfiltration" | python -m json.tool | head -30
echo ""
echo ""

# Test 4: Inject Attack
echo "Test 4: Inject Attack"
echo "--------------------"
curl -s -X POST "$BASE_URL/inject/" \
  -H "Content-Type: application/json" \
  -d '{
    "attack_id": "cert_r42_s1_aam0658",
    "user_id": "alice",
    "device_id": "PC-001"
  }' | python -m json.tool
echo ""
echo ""

# Test 5: Get Statistics
echo "Test 5: Get Statistics"
echo "---------------------"
curl -s "$BASE_URL/stats/" | python -m json.tool
echo ""
echo ""

# Test 6: Get History
echo "Test 6: Get Attack History"
echo "-------------------------"
curl -s "$BASE_URL/history/?limit=10" | python -m json.tool
echo ""
echo ""

# Test 7: Verify Events Stored
echo "Test 7: Verify Events in Data Agent Storage"
echo "-------------------------------------------"
curl -s -X POST "http://localhost:8000/api/v1/data/query/" \
  -H "Content-Type: application/json" \
  -d '{
    "filters": {"is_simulated": true},
    "limit": 5
  }' | python -m json.tool
echo ""
echo ""

echo "=========================================="
echo "Test Suite Complete!"
echo "=========================================="
echo ""
echo "If all tests passed, the integration is working correctly!"
echo ""
