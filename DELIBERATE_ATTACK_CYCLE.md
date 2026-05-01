# Deliberate Attack Cycle - 5 Phases, 10 Minute Wait

## Date: 2026-05-01

## User Requirement

> "I want this workflow:
> 1. Observes the PC state carefully
> 2. Lists all available attacks
> 3. Analyzes which attack fits the current situation
> 4. Chooses ONE suitable attack
> 5. Injects that attack
> 6. Waits 10 minutes before injecting another attack"

## Solution: Multi-Phase Deliberate Cycle

Instead of rapid-fire iterations, the agent now follows a **DELIBERATE 5-PHASE CYCLE** where each phase is a separate iteration.

### Complete Attack Cycle (5 Iterations + 10 Min Wait)

```
ITERATION 1 - PHASE 1: OBSERVE
├─ Read PC STATE carefully
├─ Identify users, USB, network, files, processes
├─ Determine context: idle, active, high activity
└─ Output: "Observation complete. Moving to PHASE 2."

ITERATION 2 - PHASE 2: LIST
├─ Call list_attack_patterns()
├─ See all 35 attacks
└─ Output: "Listed all attacks. Moving to PHASE 3."

ITERATION 3 - PHASE 3: ANALYZE
├─ Review the 35 attacks
├─ Match PC STATE to attack patterns
├─ Identify 2-3 suitable options
└─ Output: "Analysis complete. Moving to PHASE 4."

ITERATION 4 - PHASE 4: CHOOSE
├─ Select THE MOST suitable attack
├─ Explain WHY it fits
└─ Output: "Chosen attack X. Moving to PHASE 5."

ITERATION 5 - PHASE 5: INJECT
├─ Call inject_attack with chosen attack_id
├─ Use real user/device from PC STATE
├─ Always set is_simulated=true
└─ Output: "Attack injected. Cycle complete."

⏰ WAIT 10 MINUTES

ITERATION 6 - PHASE 1: OBSERVE (New Cycle)
└─ Start over with fresh PC STATE observation
```

## Example Complete Cycle

### Iteration 1 - PHASE 1: OBSERVE
```json
{
  "reasoning": "PHASE 1: OBSERVE PC STATE\nOBSERVATION: PC STATE shows no active users, system appears idle, no USB devices detected.\nANALYSIS: System is in idle state, good for background attacks.\nDECISION: Observation complete.\nNEXT: Move to PHASE 2 (list attacks).",
  "tool_calls": []
}
```
**Result**: No tool calls, just observation

---

### Iteration 2 - PHASE 2: LIST
```json
{
  "reasoning": "PHASE 2: LIST AVAILABLE ATTACKS\nOBSERVATION: I need to see what attacks are available.\nANALYSIS: Will call list_attack_patterns to see all 35 options.\nDECISION: List all attacks.\nNEXT: Move to PHASE 3 (analyze).",
  "tool_calls": [{"name": "list_attack_patterns", "arguments": {}}]
}
```
**Result**: Sees 35 attacks (30 data_exfiltration, 5 credential_access)

---

### Iteration 3 - PHASE 3: ANALYZE
```json
{
  "reasoning": "PHASE 3: ANALYZE OPTIONS\nOBSERVATION: I see 35 attacks - 30 data_exfiltration and 5 credential_access.\nANALYSIS: For idle system, suitable attacks are: cert_r42_s1_aam0658 (USB exfiltration), cert_r42_s1_ajr0932 (USB exfiltration), cert_r42_s1_bdv0168 (USB exfiltration).\nDECISION: Analysis complete.\nNEXT: Move to PHASE 4 (choose one).",
  "tool_calls": []
}
```
**Result**: No tool calls, just analysis

---

### Iteration 4 - PHASE 4: CHOOSE
```json
{
  "reasoning": "PHASE 4: CHOOSE ONE ATTACK\nOBSERVATION: From my analysis, I have 3 suitable options.\nANALYSIS: cert_r42_s1_aam0658 is the best fit - USB exfiltration suitable for idle systems.\nDECISION: I choose cert_r42_s1_aam0658.\nNEXT: Move to PHASE 5 (inject).",
  "tool_calls": []
}
```
**Result**: No tool calls, just decision

---

### Iteration 5 - PHASE 5: INJECT
```json
{
  "reasoning": "PHASE 5: INJECT ATTACK\nOBSERVATION: I have chosen cert_r42_s1_aam0658.\nANALYSIS: Will inject with system credentials since no real users active.\nDECISION: Inject attack now.\nNEXT: Cycle complete. Wait 10 minutes before PHASE 1.",
  "tool_calls": [{
    "name": "inject_attack",
    "arguments": {
      "attack_id": "cert_r42_s1_aam0658",
      "user_id": "SYSTEM",
      "device_id": "PC-0001",
      "is_simulated": true
    }
  }]
}
```
**Result**: Attack injected, 10 events generated

**System automatically waits 10 minutes**

---

### Iteration 6 - PHASE 1: OBSERVE (New Cycle)
```json
{
  "reasoning": "PHASE 1: OBSERVE PC STATE\nOBSERVATION: PC STATE now shows user BSS0369 actively typing.\nANALYSIS: User is active, good for keylogger attacks.\nDECISION: Observation complete.\nNEXT: Move to PHASE 2 (list attacks).",
  "tool_calls": []
}
```
**Result**: New cycle begins with fresh observation

## Implementation Details

### 1. No Sleep Between Iterations
```python
self.react_engine = ReActLoopEngine(
    # ...
    sleep_seconds=0,  # No sleep between iterations
    # ...
)
```

Phases 1-5 run continuously without delay.

### 2. 10-Minute Wait After Injection
```python
def _on_iteration_complete(self, iteration, results):
    # ... track attack injection ...
    
    if attack_injected:
        wait_minutes = 10
        wait_seconds = wait_minutes * 60
        self.logger.info(f"⏰ PHASE 5 complete. Waiting {wait_minutes} minutes...")
        time.sleep(wait_seconds)
        self.logger.info(f"✅ Wait complete. Starting new attack cycle (PHASE 1).")
```

After PHASE 5 (inject_attack), the system waits 10 minutes before allowing the next cycle.

### 3. Phase Tracking in System Prompt
```
You MUST track which phase you're in:
- If you haven't observed yet → PHASE 1 (observe)
- If you observed but haven't listed → PHASE 2 (list)
- If you listed but haven't analyzed → PHASE 3 (analyze)
- If you analyzed but haven't chosen → PHASE 4 (choose)
- If you chose but haven't injected → PHASE 5 (inject)
- If you injected → Wait 10 minutes, then back to PHASE 1
```

### 4. Required Reasoning Format
```
"PHASE X: [phase name]
OBSERVATION: [what you see]
ANALYSIS: [what this means]
DECISION: [what action to take]
NEXT: [what phase comes next]"
```

## Benefits

### 1. **Deliberate, Not Automated**
- Each phase is thoughtful and explicit
- No rapid-fire attack injection
- Clear reasoning at each step

### 2. **Controlled Timing**
- ONE attack every 10+ minutes
- Phases 1-5 run quickly (seconds)
- 10-minute wait after injection

### 3. **Transparent Process**
- Easy to see which phase the agent is in
- Clear progression through the cycle
- Logs show complete thought process

### 4. **Context-Aware**
- Fresh PC STATE observation at start of each cycle
- Attacks match current system state
- Adapts to changing conditions

### 5. **Demo-Friendly**
- Slow enough to observe and explain
- Clear phases for presentation
- Predictable timing (10 minutes between attacks)

## Timeline Example

```
00:00 - Iteration 1 (PHASE 1: Observe) - 2 seconds
00:02 - Iteration 2 (PHASE 2: List) - 5 seconds
00:07 - Iteration 3 (PHASE 3: Analyze) - 2 seconds
00:09 - Iteration 4 (PHASE 4: Choose) - 2 seconds
00:11 - Iteration 5 (PHASE 5: Inject) - 3 seconds
00:14 - ⏰ Wait 10 minutes...
10:14 - Iteration 6 (PHASE 1: Observe) - 2 seconds
10:16 - Iteration 7 (PHASE 2: List) - 5 seconds
... cycle continues
```

**Total time per attack**: ~10 minutes 15 seconds
**Attacks per hour**: ~6 attacks

## Files Modified

1. `project_classe-main/cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py`
   - Changed `sleep_seconds=0` (no sleep between iterations)
   - Completely rewrote SYSTEM_PROMPT with 5-phase workflow
   - Added phase tracking guidance
   - Added 10-minute wait in `_on_iteration_complete()` after injection
   - Added detailed examples for each phase

## Testing Recommendations

1. **Start attacker agent** and watch the phases
2. **Verify phase progression**:
   - Iteration 1: PHASE 1 (observe) - no tool calls
   - Iteration 2: PHASE 2 (list) - calls list_attack_patterns
   - Iteration 3: PHASE 3 (analyze) - no tool calls
   - Iteration 4: PHASE 4 (choose) - no tool calls
   - Iteration 5: PHASE 5 (inject) - calls inject_attack
3. **Verify 10-minute wait**: After injection, should see "⏰ PHASE 5 complete. Waiting 10 minutes..."
4. **Verify new cycle**: After wait, should see "✅ Wait complete. Starting new attack cycle (PHASE 1)."
5. **Verify reasoning format**: Each iteration should state "PHASE X: ..." in reasoning

## Related Documents

- `STRUCTURED_REASONING_WORKFLOW.md` - Previous attempt at structured workflow
- `INTELLIGENT_ATTACK_SELECTION.md` - Why we show all attacks
- `SYSTEM_PROMPT_CATEGORY_FIX.md` - Fixed category names
