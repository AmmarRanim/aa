# System Prompt Category Fix

## Date: 2026-05-01

## Problem Identified

The LLM was stuck in an infinite loop:
1. Calls `list_attack_patterns(category="reconnaissance")`
2. Gets empty results (no reconnaissance patterns exist)
3. Claims "did not return any reconnaissance patterns"
4. Tries to create novel attack with `execute_code`
5. Tries to inject with made-up ID `novel_reconnaissance`
6. Fails with validation error
7. Repeats from step 1

## Root Cause

**System prompt listed attack categories that don't exist in the dataset!**

### System Prompt Said:
```
ATTACK PATTERN CATEGORIES:
- data_exfiltration: USB exfiltration, email exfiltration, cloud uploads
- credential_theft: Password theft, keylogging, credential dumping
- sabotage: File deletion, system disruption, data corruption
- policy_violation: Unauthorized access, policy breaches
- reconnaissance: Network scanning, file enumeration, system profiling  ❌
```

### Actual Dataset Has:
```json
{
  "attack_patterns": [
    {"category": "data_exfiltration", ...},  ✅
    {"category": "credential_access", ...}   ✅ (NOT credential_theft!)
  ]
}
```

**Missing categories**: reconnaissance, sabotage, policy_violation
**Wrong name**: credential_theft → should be credential_access

## Fix Applied

Updated system prompt in `llm_adversarial_agent.py` to match actual dataset:

### 1. Fixed Category List
```python
ATTACK PATTERN CATEGORIES (from CERT r4.2 dataset):
- data_exfiltration: USB exfiltration, job hunting + data theft, wikileaks uploads
- credential_access: Keylogging, password theft, credential impersonation

NOTE: The dataset contains ONLY these two categories. Do NOT request other categories like reconnaissance, sabotage, or policy_violation as they don't exist in the dataset.
```

### 2. Updated Context-Aware Decision Making
```python
Make intelligent decisions based on PC STATE:
- If USB devices detected → Inject USB exfiltration attacks (data_exfiltration category)
- If high network activity → Inject network-based data theft (data_exfiltration category)
- If user actively working → Inject keylogging or credential theft (credential_access category)
- If heavy file activity → Inject data exfiltration attacks
- If system idle → Inject background data exfiltration or credential access
- Match user_id and device_id from PC STATE for realism

IMPORTANT: Only use categories that exist in the dataset (data_exfiltration, credential_access).
```

### 3. Updated Examples
```python
# Before (wrong category):
Example of CORRECT response (listing patterns):
{
  "reasoning": "I will check available attack patterns to see what reconnaissance attacks are available.",
  "tool_calls": [{"name": "list_attack_patterns", "arguments": {"category": "reconnaissance"}}]
}

# After (correct category):
Example of CORRECT response (listing patterns):
{
  "reasoning": "I will check available attack patterns to see what data exfiltration attacks are available.",
  "tool_calls": [{"name": "list_attack_patterns", "arguments": {"category": "data_exfiltration"}}]
}
```

### 4. Updated Workflow
```python
WORKFLOW:
1. First iteration: Call list_attack_patterns to see available attacks (use category: data_exfiltration or credential_access)
2. Next iteration: Call inject_attack with a valid attack_id from the list
3. Repeat: Alternate between listing and injecting

If you're unsure what to do, call list_attack_patterns with category="data_exfiltration" to see available options.
```

## Dataset Analysis

### Available Attack Patterns (CERT r4.2):

**Category: data_exfiltration** (30 patterns)
- Scenario 1: USB Exfiltration + Wikileaks (15 patterns)
  - IDs: cert_r42_s1_aam0658, cert_r42_s1_ajr0932, cert_r42_s1_bdv0168, etc.
  - MITRE: T1052.001 (Exfiltration Over USB)
  
- Scenario 2: Job Hunting + USB Theft (10 patterns)
  - IDs: cert_r42_s2_aaf0535, cert_r42_s2_abc0174, cert_r42_s2_akr0057, etc.
  - MITRE: T1052.001 (Exfiltration Over USB)

**Category: credential_access** (5 patterns)
- Scenario 3: Keylogger + Impersonation (5 patterns)
  - IDs: cert_r42_s3_bbs0039, cert_r42_s3_bss0369, cert_r42_s3_cca0046, etc.
  - MITRE: T1056.001 (Keylogging)

**Total**: 35 attack patterns across 2 categories

## Expected Behavior After Fix

1. **First iteration**: LLM calls `list_attack_patterns(category="data_exfiltration")`
2. **Gets results**: 30 patterns returned
3. **Second iteration**: LLM calls `inject_attack(attack_id="cert_r42_s1_aam0658", ...)`
4. **Success**: Attack injected, events generated
5. **Third iteration**: LLM calls `list_attack_patterns(category="credential_access")`
6. **Gets results**: 5 patterns returned
7. **Fourth iteration**: LLM calls `inject_attack(attack_id="cert_r42_s3_bbs0039", ...)`
8. **Success**: Attack injected, events generated
9. **Repeat**: Alternates between data_exfiltration and credential_access attacks

## Files Modified

1. `project_classe-main/cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py`
   - Fixed ATTACK PATTERN CATEGORIES section
   - Updated CONTEXT-AWARE DECISION-MAKING section
   - Updated example responses
   - Updated WORKFLOW section

## Testing Recommendations

1. **Start attacker agent** and monitor logs
2. **Verify first iteration**: Should call `list_attack_patterns` with valid category
3. **Verify results**: Should get 30 patterns for data_exfiltration or 5 for credential_access
4. **Verify second iteration**: Should call `inject_attack` with valid attack_id from list
5. **Verify success**: Should see "🎯 Attack injected: cert_r42_s1_aam0658, generated X events"
6. **No more errors**: Should NOT see "Attack pattern not found" errors
7. **No more novel attacks**: Should NOT try to create novel attacks with execute_code

## Related Issues

This fix addresses:
- ✅ LLM requesting non-existent categories (reconnaissance, sabotage, policy_violation)
- ✅ LLM getting empty results and trying to create novel attacks
- ✅ LLM making up invalid attack IDs
- ✅ Infinite loop of failed attack injections

## Related Documents

- `ATTACKER_ERROR_HANDLING_FIX.md` - Error handling for failed injections
- `INTELLIGENT_ATTACK_GENERATION.md` - Original design for LLM-powered attacks
- `ATTACKER_AGENT_FIXES.md` - Previous fixes for import errors
