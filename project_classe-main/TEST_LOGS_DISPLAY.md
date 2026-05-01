# Testing Real-Time Log Display - Quick Guide

## What Was Implemented

The attacker agent's LLM reasoning logs are now displayed in real-time in the frontend dashboard logs panel.

## How to Test

### 1. Start Backend
```bash
cd cybersec_backend
python manage.py runserver
```

### 2. Start Frontend
```bash
cd cybersec_frontend
npm run dev
```

### 3. Open Dashboard
- Navigate to: `http://localhost:3000`
- Go to **Attacker Agent** page

### 4. Start the Agent
- Click the **"Start Agent"** button
- The agent will start with 60-second interval

### 5. Watch the Logs Panel
You should immediately see logs appearing in the terminal/logs panel:

**Expected Logs**:
```
[INFO] Frontend logging initialized
[INFO] Starting LLM adversarial agent (interval: 60s, max_attacks: 50)
[INFO] LLM Data Engineering Agent initialized
[INFO] Available tools: 15
[INFO] Executing MCP tool: event_storage.query_events
[INFO] Creating new client for event_storage
[INFO] Connecting to MCP server: event_storage
[INFO] Connected to event_storage, discovered 4 tools
[INFO] Tool query_events returned: <class 'dict'>
[INFO] Tool execution successful: query_events
```

### 6. Monitor Agent Activity
As the agent runs, you'll see:
- LLM reasoning steps
- Tool execution logs
- Attack generation logs
- Event storage logs
- Any errors or warnings

## What You Should See

### In the Logs Panel:
- ✅ Real-time logs appearing every 2 seconds
- ✅ Different log levels (INFO, WARNING, ERROR)
- ✅ LLM reasoning and decision-making logs
- ✅ Tool execution details
- ✅ Attack injection results

### In the Stats Panel:
- ✅ Total attacks count increasing
- ✅ Agent status showing "RUNNING"
- ✅ Breakdown by type and severity

### In the History Panel:
- ✅ Recent attacks listed with details
- ✅ Attack names, severity, timestamps
- ✅ Event counts per attack

## Troubleshooting

### No Logs Appearing?

1. **Check backend is running**: Look for Django server output
2. **Check agent is started**: Status should show "RUNNING"
3. **Check browser console**: Look for any API errors
4. **Check Django terminal**: Logs should appear there first

### Logs Not Updating?

1. **Refresh the page**: Sometimes polling needs a restart
2. **Stop and restart agent**: This reinitializes logging
3. **Check network tab**: Verify `/api/v1/attacker/logs/` is being called

### Backend Errors?

1. **Check .env file exists**: Should be `cybersec_backend/.env` (with dot)
2. **Check API key is set**: `LLM_API_KEY` in `.env`
3. **Check imports**: Run `python manage.py check`

## API Endpoint

You can also test the logs endpoint directly:

```bash
curl http://127.0.0.1:8000/api/v1/attacker/logs/?limit=50
```

**Expected Response**:
```json
{
  "ok": true,
  "logs": [
    {
      "timestamp": "2026-05-01T10:30:45.123456",
      "level": "INFO",
      "message": "Frontend logging initialized",
      "logger": "attacker_agent"
    },
    ...
  ],
  "count": 15
}
```

## Features

### Polling
- **Interval**: Every 2 seconds
- **Limit**: 50 most recent logs
- **Deduplication**: Only new logs are displayed

### Log Levels
- **INFO** (blue): General information
- **WARNING** (yellow): Warnings
- **ERROR** (red): Errors

### Buffer
- **Size**: 100 logs in memory
- **Thread-safe**: Multiple threads can log safely
- **Automatic cleanup**: Old logs are removed when buffer is full

## Success Criteria

✅ Logs appear in frontend within 2 seconds of agent start
✅ Logs update continuously as agent runs
✅ No duplicate logs are shown
✅ Log levels are displayed correctly
✅ Agent status updates correctly
✅ No errors in browser console
✅ No errors in Django terminal

## Notes

- The agent runs every 60 seconds (changed from 10 minutes for testing)
- Logs are stored in memory only (not persisted to database)
- Polling stops when component unmounts
- Log buffer keeps last 100 entries
- Frontend filters logs by timestamp to avoid duplicates

## What's Next?

Once logs are working, you can:
1. Monitor LLM reasoning in real-time
2. Debug agent behavior
3. See which attacks are being selected
4. Track tool execution
5. Identify any errors or issues

Enjoy watching your LLM agent think! 🤖
