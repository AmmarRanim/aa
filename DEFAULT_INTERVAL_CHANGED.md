# Default Interval Changed to 60 Seconds

## What Changed

Changed the default attack interval from **600 seconds (10 minutes)** to **60 seconds (1 minute)** for better testing and demonstration.

## Files Modified

### 1. Backend - `attacker_service.py`
**Line 161:**
```python
# OLD
def start_agent(self, interval_seconds: int = 600, ...):

# NEW
def start_agent(self, interval_seconds: int = 60, ...):
```

### 2. Frontend - `attacker-agent-live.tsx`
**Line 68:**
```typescript
// OLD
await startAttackerAgent(600, 50)

// NEW
await startAttackerAgent(60, 50)
```

## Why This Change?

### Before (600 seconds = 10 minutes):
- ❌ Too slow for development/testing
- ❌ Hard to see if code works
- ❌ Boring for demonstrations
- ❌ Can't iterate quickly

### After (60 seconds = 1 minute):
- ✓ Fast enough to see results
- ✓ Good for testing and debugging
- ✓ Better for demonstrations
- ✓ Still realistic (not too fast)
- ✓ Can iterate quickly

## How It Works Now

### When You Start the Agent:
1. **First iteration**: Runs immediately (within seconds)
2. **Subsequent iterations**: Every 60 seconds
3. **Logs appear**: You'll see LLM reasoning and attack injection every minute

### Timeline:
```
0:00 - Agent starts
0:05 - First attack (LLM reasons and injects)
1:05 - Second attack
2:05 - Third attack
3:05 - Fourth attack
... continues every 60 seconds
```

## Testing the Change

### 1. Restart Django Server
```bash
# Stop: Ctrl+C
# Start:
python manage.py runserver
```

### 2. Start the Agent
**Via Frontend:**
- Go to http://localhost:3000
- Click "Attacker Agent"
- Click "Start Agent"
- Watch logs appear every 60 seconds!

**Via API:**
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{}'
```

### 3. Watch the Logs
You should see:
```
[Time] Starting LLM adversarial agent (interval: 60s)
[Time] LLM reasoning about attack strategy...
[Time] Injecting attack: [attack_id]
[Time] Attack events generated and stored
[Time+60s] LLM reasoning about attack strategy...
[Time+60s] Injecting attack: [attack_id]
... continues every 60 seconds
```

## Custom Intervals

You can still use custom intervals:

### Very Fast (30 seconds):
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{"interval_seconds": 30, "max_attacks": 50}'
```

### Slower (5 minutes):
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{"interval_seconds": 300, "max_attacks": 50}'
```

### Original (10 minutes):
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{"interval_seconds": 600, "max_attacks": 50}'
```

## Summary

✅ **Default changed from 10 minutes to 1 minute**
✅ **Better for testing and demonstrations**
✅ **Still customizable via API**
✅ **More practical for simulation environment**

Now you'll see activity every minute instead of waiting 10 minutes! 🚀
