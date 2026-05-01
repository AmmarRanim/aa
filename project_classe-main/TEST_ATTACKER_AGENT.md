# Testing the Attacker Agent

## Quick Test Commands

### 1. Test MCP Server (Standalone)
```bash
# From project_classe-main directory
python test_attacker_mcp.py
```
Expected output: `✓ ALL TESTS PASSED`

### 2. Start Django Backend
```bash
# From cybersec_backend directory
python manage.py runserver
```

### 3. Start Frontend (in separate terminal)
```bash
# From cybersec_frontend directory
npm run dev
```

### 4. Test in Browser
1. Open http://localhost:3000
2. Click "Attacker Agent" in sidebar
3. You should see:
   - Attack patterns loading
   - Stats showing (total attacks, by type, by severity)
   - Agent status (running/stopped)
   - Start/Stop agent buttons

## API Endpoints to Test

### List Attack Patterns
```bash
curl http://localhost:8000/api/v1/attacker/patterns/
```

### Get Stats
```bash
curl http://localhost:8000/api/v1/attacker/stats/
```

### Inject Single Attack
```bash
curl -X POST http://localhost:8000/api/v1/attacker/inject/ \
  -H "Content-Type: application/json" \
  -d '{
    "attack_id": "cert_r42_s1_aam0658",
    "user_id": "AAM0658",
    "device_id": "PC-1234"
  }'
```

### Start Continuous Agent
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{
    "interval_seconds": 60,
    "max_attacks": 10
  }'
```

### Stop Agent
```bash
curl -X POST http://localhost:8000/api/v1/attacker/stop/
```

### Get Attack History
```bash
curl http://localhost:8000/api/v1/attacker/history/?limit=10
```

## Expected Behavior

### Attack Patterns
Should return a list of attack patterns with:
- Attack ID (e.g., `cert_r42_s1_aam0658`)
- Name (e.g., "USB Exfiltration - Financial Data")
- Category (e.g., "data_exfiltration")
- MITRE Technique (e.g., "T1052.001")
- Severity (low, medium, high, critical)
- Description

### Stats
Should return:
- Total attacks injected
- Breakdown by attack type
- Breakdown by severity
- Agent running status

### Attack Injection
Should return:
- Attack ID
- Number of events generated
- Number of events stored
- Attack metadata (name, technique, severity)

### Agent Start/Stop
Should return:
- Success/failure status
- Timestamp
- Configuration (interval, max attacks)

## Troubleshooting

### Error: "No module named 'agents.llm_config'"
- This was the original error that has been fixed
- If you still see this, try:
  1. Clear Python cache: `find . -type d -name __pycache__ -exec rm -rf {} +`
  2. Restart Django server
  3. Run the test script: `python test_attacker_mcp.py`

### Error: "Failed to connect to MCP server"
- Check that you're running from the correct directory
- Verify Python path is set correctly
- Check logs in `cybersec_backend/logs/`

### Frontend shows "Failed to load data"
- Check Django server is running on port 8000
- Check browser console for CORS errors
- Verify API endpoints work with curl first

## Logs to Check

### Django Logs
```bash
# In cybersec_backend directory
tail -f logs/django.log
```

### Attacker Agent Logs
```bash
# In cybersec_backend directory
tail -f logs/attacker_agent.log
```

### MCP Server Logs
```bash
# In cybersec_backend directory
tail -f logs/attack_injector.log
```

## Success Indicators

✓ MCP test script passes
✓ Django server starts without errors
✓ Frontend loads attacker agent page
✓ Attack patterns display in UI
✓ Stats show current state
✓ Can start/stop agent
✓ Attack history shows injected attacks
✓ All attacks have `is_simulated=True`
