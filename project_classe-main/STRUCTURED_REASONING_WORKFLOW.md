# Structured Reasoning Workflow for Attacker Agent

## Date: 2026-05-01

## Problem

The LLM was:
- Not observing PC STATE carefully
- Injecting attacks randomly without analysis
- Claiming it "already listed attacks" when it didn't
- Calling attacks by wrong names (calling USB exfiltration "reconnaissance")
- Not following a structured workflow

## User Requirements

> "I want the reasoning to be structured and suitable for each situation. The workflow should be:
> 1. I am observing the state now, it is...
> 2. Based on that, I need to list the attacks to choose the right one
> 3. Then analyze and choose the suitable one
> 4. Not injecting so many attacks directly"

## Solution: Structured 4-Phase Workflow

### PHASE 1: OBSERVE PC STATE
```
Read PC STATE section carefully:
- Active users?
- USB devices?
- Network activity?
- File access?
- Processes running?
- System idle or active?
```

### PHASE 2: LIST AVAILABLE ATTACKS (First iteration)
```
Call: list_attack_patterns()
Result: See all 35 attacks with details
Purpose: Understand what attack options exist
```

### PHASE 3: ANALYZE & CHOOSE
```
Match PC STATE to attacks:
- USB device detected? → cert_r42_s1_* or cert_r42_s2_* (USB exfiltration)
- User actively typing? → cert_r42_s3_* (keylogger)
- System idle? → cert_r42_s1_* (background exfiltration)

Choose ONE attack that fits current situation
Explain WHY this attack is suitable
```

### PHASE 4: INJECT ATTACK
```
Call: inject_attack(attack_id, user_id, device_id, is_simulated=true)
Use: Real user/device from PC STATE when available
Result: Attack events generated
```

## Required Reasoning Format

The LLM MUST use this structure:

```
OBSERVATION: PC STATE shows [describe what you see]
ANALYSIS: This suggests [what kind of attack would fit]
DECISION: I will [action] because [reason]
```

### Example Iteration 1 (List attacks):
```json
{
  "reasoning": "OBSERVATION: PC STATE shows no active users, system appears idle. ANALYSIS: This is a good opportunity for stealthy attacks. DECISION: I will first list all available attacks to see what options exist for idle systems.",
  "tool_calls": [{"name": "list_attack_patterns", "arguments": {}}]
}
```

### Example Iteration 2 (Inject attack):
```json
{
  "reasoning": "OBSERVATION: PC STATE shows system still idle, no USB devices detected. ANALYSIS: From the 35 attacks I just reviewed, cert_r42_s1_aam0658 is a USB exfiltration attack suitable for background execution. DECISION: I will inject this attack with generic system credentials since no real users are active.",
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

### Example Iteration 3 (Different attack for new context):
```json
{
  "reasoning": "OBSERVATION: PC STATE now shows user BSS0369 actively typing with high keyboard activity. ANALYSIS: This is perfect for credential theft - a keylogger would capture passwords during active work. DECISION: I will inject cert_r42_s3_bss0369 (keylogger attack) matching this user's ID.",
  "tool_calls": [{
    "name": "inject_attack",
    "arguments": {
      "attack_id": "cert_r42_s3_bss0369",
      "user_id": "BSS0369",
      "device_id": "PC-5678",
      "is_simulated": true
    }
  }]
}
```

## System Prompt Changes

### New Structure:

```
=== STRUCTURED WORKFLOW (FOLLOW EXACTLY) ===

PHASE 1: OBSERVE PC STATE
- Read the PC STATE section carefully
- Identify: active users, USB devices, network activity, file access, processes
- Determine system context: idle, active user working, high activity, etc.

PHASE 2: LIST AVAILABLE ATTACKS (First iteration OR when you need to see options)
- Call list_attack_patterns() with NO parameters
- This shows ALL 35 available attacks from CERT r4.2 dataset
- Review the full list to understand your options

PHASE 3: ANALYZE & CHOOSE
- Match PC STATE to attack patterns
- Choose ONE attack that best fits current situation
- Explain WHY this attack is suitable for current PC STATE

PHASE 4: INJECT ATTACK
- Call inject_attack with chosen attack_id
- Use real user_id and device_id from PC STATE when available
- Always set is_simulated=true
```

### Reasoning Structure Template:

```
=== REASONING STRUCTURE (Use this format) ===

Your reasoning MUST follow this structure:

1. OBSERVATION: "PC STATE shows [describe what you see]"
2. ANALYSIS: "This suggests [what kind of attack would fit]"
3. DECISION: "I will [list attacks OR inject specific attack] because [reason]"
```

### Example Responses:

Added 3 detailed examples showing:
1. First iteration: Observe → List attacks
2. Second iteration: Observe → Analyze → Choose → Inject
3. Third iteration: Observe new state → Choose different attack → Inject

## Expected Behavior

### Iteration 1:
```
OBSERVATION: System idle, no users
ANALYSIS: Good time for stealthy attacks
DECISION: List all attacks to see options
ACTION: list_attack_patterns()
RESULT: See 35 attacks
```

### Iteration 2:
```
OBSERVATION: System still idle, no USB
ANALYSIS: cert_r42_s1_aam0658 is USB exfiltration, suitable for background
DECISION: Inject this attack with system credentials
ACTION: inject_attack(cert_r42_s1_aam0658, SYSTEM, PC-0001, true)
RESULT: 10 events generated
```

### Iteration 3:
```
OBSERVATION: User BSS0369 now active, typing
ANALYSIS: cert_r42_s3_bss0369 is keylogger, perfect for active user
DECISION: Inject keylogger matching this user
ACTION: inject_attack(cert_r42_s3_bss0369, BSS0369, PC-5678, true)
RESULT: 10 events generated
```

## Benefits

### 1. **Structured Reasoning**
- Clear OBSERVATION → ANALYSIS → DECISION format
- No more random or confused reasoning
- Easy to understand LLM's thought process

### 2. **Context-Aware**
- LLM reads PC STATE carefully
- Matches attacks to current situation
- Uses real user/device IDs when available

### 3. **Thoughtful Selection**
- Lists attacks first to see options
- Analyzes which attack fits best
- Explains WHY attack was chosen

### 4. **One Attack Per Iteration**
- No more injecting multiple attacks at once
- Controlled, deliberate attack generation
- Better for demo and visualization

### 5. **Correct Attack Understanding**
- LLM knows cert_r42_s1_* = USB exfiltration
- LLM knows cert_r42_s3_* = keylogger
- No more calling attacks by wrong names

## Files Modified

1. `project_classe-main/cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py`
   - Completely restructured SYSTEM_PROMPT
   - Added STRUCTURED WORKFLOW section
   - Added REASONING STRUCTURE template
   - Added detailed example responses
   - Added ATTACK PATTERN REFERENCE
   - Added CRITICAL RULES

## Testing Recommendations

1. **Start attacker agent** and watch first iteration
2. **Verify reasoning format**: Should see "OBSERVATION: ... ANALYSIS: ... DECISION: ..."
3. **Verify workflow**: 
   - Iteration 1: Should call list_attack_patterns()
   - Iteration 2: Should analyze and inject ONE attack
   - Iteration 3: Should choose different attack based on new PC STATE
4. **Verify context-awareness**: Attack choice should match PC STATE
5. **Verify attack understanding**: Should correctly identify attack types

## Related Documents

- `INTELLIGENT_ATTACK_SELECTION.md` - Why we show all attacks instead of filtering
- `SYSTEM_PROMPT_CATEGORY_FIX.md` - Fixed category names to match dataset
- `ATTACKER_ERROR_HANDLING_FIX.md` - Error handling for failed injections
