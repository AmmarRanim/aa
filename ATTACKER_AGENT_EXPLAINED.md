# Attacker Agent Behavior Explained

## How the Agent Works

The attacker agent runs in a continuous loop called the **ReAct Loop** (Reason-Act-Observe):

### The Loop Cycle:

```
1. 🤖 OBSERVE → Get current system state
2. 🧠 REASON → LLM analyzes and decides what to do
3. ⚙️ ACT → Execute the LLM's decided tools
4. 📥 OBSERVE → Feed results back to LLM
5. ⏳ SLEEP → Wait before next iteration
6. 🔄 REPEAT → Go back to step 1
```

---

## Why Sleep Between Iterations?

**The sleep interval (60 seconds by default) is intentional and important:**

### Reasons for Sleeping:

1. **Realistic Attack Timing** 🕐
   - Real attackers don't inject attacks continuously
   - They wait, observe, and plan their next move
   - This simulates realistic attack patterns

2. **System Performance** 💻
   - Prevents overwhelming the system with constant attacks
   - Gives other agents time to process and detect attacks
   - Avoids resource exhaustion

3. **LLM Cost Management** 💰
   - Each iteration calls the LLM API (costs money/tokens)
   - Sleeping reduces API calls
   - 60 seconds = 1 attack per minute = reasonable cost

4. **Detection Testing** 🔍
   - Gives detection agents time to analyze previous attacks
   - Tests if your detection system can catch attacks in real-time
   - Simulates real-world attack scenarios

### Configuration:

You can change the sleep interval when starting the agent:
- **60 seconds** (1 minute) - Current setting for testing/demo
- **600 seconds** (10 minutes) - Production setting for realistic simulation
- **Custom** - Any value you want

---

## LLM Reasoning - What You Should See

### Before Fix:
```
💭 LLM Reasoning: "{ "reasoning": "Based on the current attack state...", "tool_calls": [...] }"
```
(Shows full JSON - hard to read)

### After Fix:
```
💭 LLM Reasoning: Based on the current attack state and PC activity, I will inject a USB exfiltration attack targeting user AAM0658 who has a USB device connected. This simulates a realistic insider threat scenario.
```
(Shows only the reasoning text - easy to understand)

---

## What the LLM Thinks About

The LLM receives information about:

1. **Attack State** (What it has done):
   - Total attacks injected so far
   - Last attack time
   - Recent attack IDs (to avoid repetition)
   - Error rates and performance metrics

2. **PC State** (What's happening on the system):
   - Active users and their behavior
   - Running processes
   - File access patterns
   - Network activity
   - USB devices connected
   - System state (idle vs active)

3. **Decision Points**:
   - Which attack pattern to use?
   - Which MITRE ATT&CK technique?
   - Which user_id and device_id to target?
   - When to inject the attack?
   - How to vary parameters for realism?

### Example LLM Reasoning:

```
"PC STATE shows user AAM0658 is actively working with a USB device detected. 
I will inject a USB exfiltration attack (T1052.001) targeting this user for 
maximum realism. This simulates an insider threat where the employee copies 
sensitive data to a USB drive. I will use attack pattern cert_r42_s1_aam0658 
from the CERT r4.2 dataset."
```

---

## Attack Injection Process

### Step-by-Step:

1. **LLM Decides** 🧠
   - Analyzes current state
   - Chooses attack pattern
   - Decides parameters (user_id, device_id, etc.)

2. **List Patterns** 📋
   - Calls `list_attack_patterns` to see available attacks
   - Gets attack IDs, names, categories, MITRE techniques

3. **Inject Attack** 🎯
   - Calls `inject_attack` with chosen attack_id
   - Generates realistic attack events
   - Marks all events as `is_simulated=True`

4. **Store Events** 💾
   - Events are automatically stored in data_agent's event storage
   - Other agents can detect and analyze these attacks

5. **Learn & Adapt** 📚
   - LLM sees the results
   - Learns from successes/failures
   - Adapts strategy for next iteration

---

## Iteration Example

```
🔄 === Iteration 1 ===
🤖 Agent observing system state...
🧠 LLM analyzing current state...
💭 LLM Reasoning: System is idle, I will inject a reconnaissance attack
🎯 LLM decided to call 2 tool(s)
⚙️ Executing 2 tool call(s)...
🔧 Executing tool: list_attack_patterns
✓ list_attack_patterns executed successfully
📥 Feeding tool result back to LLM
🔧 Executing tool: inject_attack
✓ inject_attack executed successfully
📥 Feeding tool result back to LLM
🎯 Attack injected: cert_r42_reconnaissance_001, generated 15 events, total attacks: 1
✅ Iteration 1 complete: 2 tools succeeded, 0 tools failed, duration: 8.89s
⏳ Sleeping 60s before next iteration
```

---

## Why This Design?

### Advantages:

1. **Intelligent** 🧠
   - LLM makes smart decisions based on context
   - Not just random attack injection
   - Adapts to system state

2. **Realistic** 🎭
   - Simulates real attacker behavior
   - Varies timing and targets
   - Uses real attack patterns from CERT r4.2

3. **Testable** 🔬
   - Tests your detection capabilities
   - Validates your security monitoring
   - Identifies blind spots

4. **Controllable** 🎛️
   - Can start/stop anytime
   - Configurable intervals
   - Max attacks limit

5. **Observable** 👁️
   - Full logging of LLM reasoning
   - Track all attacks injected
   - Monitor agent behavior

---

## Summary

- **Sleep is intentional** - Simulates realistic attack timing
- **LLM thinks deeply** - Analyzes state and makes smart decisions
- **Reasoning is now clear** - Shows only the thinking, not the JSON
- **Loop continues** - Until you stop it or max attacks reached

The agent is working as designed! The sleep between iterations is a feature, not a bug. It makes the simulation realistic and manageable.
