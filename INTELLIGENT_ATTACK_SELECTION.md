# Intelligent Attack Selection - No Category Filtering

## Date: 2026-05-01

## User Request

> "I want it to see the list of attacks we have then decide which one is more suitable from the existing ones. I want to understand the list attack patterns - why is it by category?"

## Problem with Previous Design

The `list_attack_patterns` tool had a `category` parameter that filtered results:
- `list_attack_patterns(category="data_exfiltration")` → Returns only 30 attacks
- `list_attack_patterns(category="credential_access")` → Returns only 5 attacks

**This was limiting the LLM's intelligence!** The LLM couldn't see all options and make the best decision.

## Why Category Filter Existed

Original design reasons:
1. **Token efficiency** - Reduce context size by showing only relevant attacks
2. **Focus** - Help LLM focus on specific attack types
3. **Dataset structure** - Match CERT r4.2 dataset organization

But this prevented the LLM from:
- Seeing the full range of 35 available attacks
- Making context-aware decisions across all attack types
- Choosing the MOST suitable attack for current PC state

## New Design: See All, Choose Best

### Workflow

**ITERATION 1**: List ALL attacks
```json
{
  "reasoning": "I will list ALL available attack patterns to see the full range of options.",
  "tool_calls": [
    {
      "name": "list_attack_patterns",
      "arguments": {}  // NO category parameter!
    }
  ]
}
```
**Result**: LLM sees all 35 attacks with details:
- cert_r42_s1_aam0658: USB Exfiltration + Wikileaks (data_exfiltration)
- cert_r42_s1_ajr0932: USB Exfiltration + Wikileaks (data_exfiltration)
- cert_r42_s2_aaf0535: Job Hunting + USB Theft (data_exfiltration)
- cert_r42_s3_bbs0039: Keylogger + Impersonation (credential_access)
- ... (31 more)

---

**ITERATION 2**: Analyze PC STATE and choose most suitable attack
```json
{
  "reasoning": "PC STATE shows user AAM0658 active with USB device detected. From the 35 available attacks, cert_r42_s1_aam0658 is the most suitable - it's a USB exfiltration attack that matches this user's ID for maximum realism.",
  "tool_calls": [
    {
      "name": "inject_attack",
      "arguments": {
        "attack_id": "cert_r42_s1_aam0658",
        "user_id": "AAM0658",
        "device_id": "PC-1234",
        "is_simulated": true
      }
    }
  ]
}
```

---

**ITERATION 3**: Choose different attack based on NEW PC STATE
```json
{
  "reasoning": "PC STATE now shows user BSS0369 actively typing. From the attacks I saw earlier, cert_r42_s3_bss0369 is a keylogger attack matching this user - perfect for capturing credentials during active work.",
  "tool_calls": [
    {
      "name": "inject_attack",
      "arguments": {
        "attack_id": "cert_r42_s3_bss0369",
        "user_id": "BSS0369",
        "device_id": "PC-5678",
        "is_simulated": true
      }
    }
  ]
}
```

**Note**: LLM doesn't need to call `list_attack_patterns` again - it remembers the 35 attacks from iteration 1 via conversation history!

## Context-Aware Attack Selection

The LLM now makes intelligent decisions based on PC STATE:

### Scenario 1: USB Device Detected
```
PC STATE: USB device connected, user AAM0658 active
LLM Decision: Choose cert_r42_s1_aam0658 (USB exfiltration matching user ID)
Reasoning: USB device present + user ID match = maximum realism
```

### Scenario 2: User Actively Working
```
PC STATE: User BSS0369 typing, high keyboard activity
LLM Decision: Choose cert_r42_s3_bss0369 (keylogger matching user ID)
Reasoning: Active user + keylogger = credential theft opportunity
```

### Scenario 3: High File Activity
```
PC STATE: User accessing many files, preparing documents
LLM Decision: Choose cert_r42_s2_aaf0535 (job hunting + data theft)
Reasoning: File access patterns suggest data collection for exfiltration
```

### Scenario 4: System Idle
```
PC STATE: No active users, background processes only
LLM Decision: Choose cert_r42_s1_bdv0168 (background USB exfiltration)
Reasoning: Idle system = good time for stealthy background attack
```

## Benefits of New Approach

### 1. **True Intelligence**
- LLM sees ALL 35 attacks and chooses the best one
- Not limited by pre-defined category filters
- Makes context-aware decisions based on actual PC state

### 2. **Better Realism**
- Matches attack to current system activity
- Uses real user IDs from PC state
- Varies attack types based on context

### 3. **Efficiency**
- Only needs to call `list_attack_patterns` ONCE
- Remembers attacks via conversation history
- Subsequent iterations just choose from known attacks

### 4. **Flexibility**
- Can still filter by category if needed (optional parameter)
- But default behavior is to see all attacks
- LLM makes the filtering decision, not hardcoded rules

## System Prompt Changes

### Before (Category-Filtered)
```
WORKFLOW:
1. Call list_attack_patterns(category="data_exfiltration")
2. Get 30 patterns
3. Choose one and inject
```

### After (See All, Choose Best)
```
WORKFLOW:
1. Call list_attack_patterns() with NO parameters → see ALL 35 attacks
2. Analyze PC STATE to understand current context
3. Choose MOST SUITABLE attack from full list
4. Inject chosen attack
5. Continue choosing different attacks based on changing PC STATE
```

## Dataset Structure (For Reference)

### Total: 35 Attack Patterns

**Category: data_exfiltration (30 patterns)**
- Scenario 1: USB Exfiltration + Wikileaks (15 patterns)
  - cert_r42_s1_aam0658, cert_r42_s1_ajr0932, cert_r42_s1_bdv0168, etc.
  - MITRE: T1052.001 (Exfiltration Over USB)
  
- Scenario 2: Job Hunting + USB Theft (15 patterns)
  - cert_r42_s2_aaf0535, cert_r42_s2_abc0174, cert_r42_s2_akr0057, etc.
  - MITRE: T1052.001 (Exfiltration Over USB)

**Category: credential_access (5 patterns)**
- Scenario 3: Keylogger + Impersonation (5 patterns)
  - cert_r42_s3_bbs0039, cert_r42_s3_bss0369, cert_r42_s3_cca0046, etc.
  - MITRE: T1056.001 (Keylogging)

## Why Category Parameter Still Exists

The `category` parameter is now **optional** for:
1. **Performance testing** - Quickly test specific attack types
2. **Debugging** - Isolate issues with specific categories
3. **Future expansion** - If dataset grows to 100+ attacks, filtering might be useful

But the **default behavior** is to call with NO parameters and see all attacks.

## Files Modified

1. `project_classe-main/cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py`
   - Updated AVAILABLE ATTACK TOOLS section
   - Updated CONTEXT-AWARE DECISION-MAKING section
   - Updated CRITICAL WORKFLOW section
   - Updated EXAMPLE RESPONSE FORMAT section
   - Updated WORKFLOW section
   - Updated CRITICAL RULES section

## Expected Behavior

1. **First run**: LLM calls `list_attack_patterns()` → sees all 35 attacks
2. **Analyzes**: Reviews PC STATE (users, USB, network, files, processes)
3. **Chooses**: Selects most suitable attack from the 35 options
4. **Injects**: Calls `inject_attack` with chosen attack_id
5. **Continues**: Chooses different attacks based on changing PC STATE
6. **No repetition**: Uses conversation history to remember attacks, no need to list again

## Testing Recommendations

1. **Start attacker agent** and watch first iteration
2. **Verify**: Should call `list_attack_patterns()` with empty arguments `{}`
3. **Check response**: Should receive all 35 patterns
4. **Verify reasoning**: LLM should explain which attack it chose and why
5. **Check context-awareness**: Attack choice should match PC STATE
6. **Verify variety**: Subsequent iterations should choose different attacks

## Related Documents

- `SYSTEM_PROMPT_CATEGORY_FIX.md` - Fixed category names to match dataset
- `ATTACKER_ERROR_HANDLING_FIX.md` - Error handling for failed injections
- `INTELLIGENT_ATTACK_GENERATION.md` - Original design for LLM-powered attacks
