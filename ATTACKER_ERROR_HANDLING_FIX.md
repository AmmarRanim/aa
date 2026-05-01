# Attacker Agent Error Handling Fix

## Date: 2026-05-01

## Issues Fixed

### 1. Empty Attack ID Warning
**Problem**: LLM was making up invalid attack IDs that don't exist in the dataset, causing inject_attack to return error responses. The `_on_iteration_complete()` method wasn't checking for error responses, leading to warnings about empty attack_id.

**Root Cause**: 
- LLM was inventing attack IDs like `cert_r42_reconnaissance` and `cert_r42_novel_reconnaissance`
- The MCP tool returns error structure: `{'error': {'type': 'validation_error', 'message': '...'}}`
- The code was trying to access `result_data.get("attack_id")` without checking for errors first

**Fix Applied**:
- Updated `_on_iteration_complete()` in `llm_adversarial_agent.py` to check for error field first
- If error exists, log warning and skip state updates (don't count as successful injection)
- Only update state (total_attacks, recent_ids, last_attack_time) for successful injections
- Changed `events_generated` to `count` to match actual MCP response structure

**Code Changes**:
```python
# Before:
if tool_name == "inject_attack":
    attack_id = result_data.get("attack_id", "")
    if not attack_id:
        self.logger.warning(f"⚠️ Attack injection returned empty attack_id...")
    # Always updated state even on errors

# After:
if tool_name == "inject_attack":
    # Check for error first
    if "error" in result_data:
        error_info = result_data.get("error", {})
        error_type = error_info.get("type", "unknown")
        error_message = error_info.get("message", "Unknown error")
        self.logger.warning(f"⚠️ Attack injection failed: {error_type} - {error_message}")
        continue  # Skip state updates for failed injections
    
    # Success case - update state
    attack_id = result_data.get("attack_id", "")
    # ... update state only on success
```

### 2. Sleep Between Iterations
**Problem**: User requested 10-second sleep between iterations because continuous execution was too fast for demo/visualization purposes.

**Fix Applied**:
- Sleep is already set to 10 seconds in `llm_adversarial_agent.py` (line ~361)
- No change needed - already configured correctly

**Current Configuration**:
```python
self.react_engine = ReActLoopEngine(
    # ...
    sleep_seconds=10,  # 10 seconds between iterations for demo visibility
    # ...
)
```

## Remaining Issues

### LLM Making Up Invalid Attack IDs
**Status**: Partially addressed by error handling, but root cause remains

**Problem**: 
- LLM is not following the workflow: STEP 1: list_attack_patterns, STEP 2: inject_attack
- LLM is inventing attack IDs instead of using IDs from list_attack_patterns response
- LLM is including JSON comments `//` and code blocks ` ``` ` which break JSON parsing
- LLM is explaining instead of acting: "I will first call..." instead of actually calling

**System Prompt Already Updated** (Task 17):
- Added explicit CRITICAL WORKFLOW section
- Added CRITICAL JSON FORMAT RULES (no comments, no code blocks)
- Added clear examples of CORRECT vs INCORRECT responses
- Emphasized: "RESPOND WITH ONLY THE JSON OBJECT, NOTHING ELSE!"

**Why It's Still Happening**:
The LLM (Llama 3.1 70B) is not consistently following instructions. Possible reasons:
1. System prompt is too long (overwhelming the model)
2. Model temperature might be too high (causing creative but incorrect responses)
3. Model might need few-shot examples in conversation history
4. Prompt-based tool calling is less reliable than native tool calling

**Potential Solutions** (not yet implemented):
1. **Simplify system prompt** - Remove verbose descriptions, keep only critical rules
2. **Add few-shot examples** - Include successful conversation examples in initial context
3. **Lower temperature** - Reduce creativity, increase instruction-following
4. **Switch to native tool calling** - Use OpenAI's native tool calling format (more reliable)
5. **Add validation layer** - Validate tool calls before execution, reject invalid attack IDs
6. **Two-phase approach** - Force list_attack_patterns in iteration 1, only allow inject_attack in iteration 2+

## Files Modified

1. `project_classe-main/cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py`
   - Fixed `_on_iteration_complete()` to handle error responses from inject_attack
   - Check for error field before accessing attack_id
   - Skip state updates for failed injections
   - Changed events_generated to count

## Testing Recommendations

1. **Test Error Handling**:
   - Start attacker agent
   - Verify that invalid attack IDs are caught and logged as warnings
   - Verify that state is NOT updated for failed injections
   - Verify that successful injections still update state correctly

2. **Test Sleep Timing**:
   - Start attacker agent
   - Verify 10-second pause between iterations
   - Check logs for "⏳ Sleeping 10s before next iteration"

3. **Monitor LLM Behavior**:
   - Watch for JSON parsing errors (comments, code blocks)
   - Watch for made-up attack IDs
   - Watch for "0 tools called" iterations
   - Check if LLM is calling list_attack_patterns before inject_attack

## Next Steps (If LLM Issues Persist)

1. **Immediate**: Add validation layer to reject invalid attack IDs before calling MCP tool
2. **Short-term**: Simplify system prompt and add few-shot examples
3. **Medium-term**: Switch to native tool calling for better reliability
4. **Long-term**: Consider using a more instruction-following model (GPT-4, Claude, etc.)

## Related Documents

- `ATTACKER_AGENT_FIXES.md` - Previous fixes for import errors
- `INTELLIGENT_ATTACK_GENERATION.md` - Original design for LLM-powered attacks
- `REAL_TIME_LOGS_COMPLETE.md` - Log display implementation
