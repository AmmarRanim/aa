# Shared Components Explanation

## 🤔 Is the Base Agent Shared Among All Agents?

**Short Answer:** YES, but only between **data_agent** and **attacker_agent**.

**Long Answer:** Let me explain the agent architecture:

---

## 🏗️ Agent Architecture in Your System

### Agents in Your System:

```
cybersec_backend/architecture/
├── data_agent/          # Monitor B - Has LLM agent infrastructure
├── attacker_agent/      # NEW - Uses data_agent's infrastructure
├── behavior_agent/      # Monitor A - NO LLM agent (uses ML models)
└── risk_decision_agent/ # Uses LLM but different architecture
```

### Who Shares What?

#### ✅ **Data Agent & Attacker Agent** - SHARE EVERYTHING

**Shared Components:**
```
data_agent/agents/
├── base_agent.py              ← SHARED
├── agent_state.py             ← SHARED
├── llm_reasoning_engine.py    ← SHARED
├── react_loop_engine.py       ← SHARED
├── mcp_client.py              ← SHARED
├── mcp_client_factory.py      ← SHARED
└── llm_config.py              ← SHARED
```

**Why?** Both use the same LLM-powered agent pattern (ReAct loop).

#### ❌ **Behavior Agent** - DOES NOT SHARE

**Why?** Behavior agent uses:
- Machine Learning models (Isolation Forest)
- Statistical analysis
- NO LLM agent infrastructure

**Its structure:**
```
behavior_agent/
├── scoring/          # ML models
├── core/            # LangGraph workflow
└── domain/          # Business logic
```

#### ❌ **Risk Decision Agent** - DOES NOT SHARE

**Why?** Risk agent has its own architecture:
- Different LLM integration
- Different workflow pattern
- Custom decision engine

---

## 📦 What Are These Shared Components?

### 1. `base_agent.py` - Base Class for All LLM Agents

**Purpose:** Provides common functionality for LLM-powered agents

**What it provides:**
```python
class BaseAgent:
    def __init__(self, name, config):
        self.name = name
        self.config = config
        self.state = AgentState(name)      # Persistent state
        self.statistics = Statistics()      # Performance metrics
        self.logger = setup_logger(name)   # Logging
        self.running = False               # Agent status
    
    def run(self):
        # Override in subclass
        pass
    
    def stop(self):
        self.running = False
    
    def cleanup(self):
        # Cleanup resources
        pass
```

**Why shared?** Every LLM agent needs:
- State management
- Statistics tracking
- Logging
- Start/stop control

**Who uses it:**
- `LLMDataEngineeringAgent` (data_agent)
- `LLMAdversarialAgent` (attacker_agent)

---

### 2. `agent_state.py` - Persistent State Management

**Purpose:** Saves and loads agent state to/from disk

**What it does:**
```python
class AgentState:
    def __init__(self, agent_name):
        self.file_path = f"agents/state/{agent_name}.json"
        self.data = self.load()
    
    def get(self, key, default=None):
        return self.data.get(key, default)
    
    def set(self, key, value):
        self.data[key] = value
    
    def save(self):
        # Save to JSON file
        with open(self.file_path, 'w') as f:
            json.dump(self.data, f)
    
    def load(self):
        # Load from JSON file
        if os.path.exists(self.file_path):
            with open(self.file_path, 'r') as f:
                return json.load(f)
        return {}
```

**Example usage:**
```python
# Data agent state
state.set("total_collections", 42)
state.set("last_collection_time", "2026-05-01T10:00:00")
state.save()

# Attacker agent state
state.set("total_attacks_injected", 15)
state.set("last_attack_time", "2026-05-01T10:30:00")
state.save()
```

**Why shared?** Both agents need to remember things between runs.

---

### 3. `llm_reasoning_engine.py` - LLM Brain

**Purpose:** Communicates with LLM (Llama 3.1 70B) to make decisions

**What it does:**
```python
class LLMReasoningEngine:
    def __init__(self, api_key, base_url, model):
        self.client = OpenAI(api_key=api_key, base_url=base_url)
        self.model = model
        self.conversation_history = []
    
    def reason(self, system_prompt, observation, available_tools):
        # 1. Build messages
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": observation}
        ]
        
        # 2. Call LLM with tool definitions
        response = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
            tools=available_tools,
            tool_choice="auto"
        )
        
        # 3. Parse LLM response
        reasoning = response.choices[0].message.content
        tool_calls = response.choices[0].message.tool_calls
        
        return {
            'reasoning': reasoning,
            'tool_calls': tool_calls
        }
    
    def add_tool_result(self, tool_call_id, tool_name, result):
        # Add tool result to conversation history
        self.conversation_history.append({
            'role': 'tool',
            'tool_call_id': tool_call_id,
            'name': tool_name,
            'content': json.dumps(result)
        })
```

**Why shared?** Both agents use the same LLM for decision-making.

**Example:**

**Data Agent:**
```python
# Observation: "System has 100 new events. Which collectors should I run?"
# LLM decides: "Run file_collector and network_collector"
```

**Attacker Agent:**
```python
# Observation: "User alice is active with USB connected. What attack?"
# LLM decides: "Inject USB exfiltration attack for alice"
```

---

### 4. `react_loop_engine.py` - ReAct Loop Pattern

**Purpose:** Implements the ReAct (Reason-Act-Observe) loop

**What it does:**
```python
class ReActLoopEngine:
    def __init__(self, llm_engine, mcp_factory, system_prompt, available_tools):
        self.llm_engine = llm_engine
        self.mcp_factory = mcp_factory
        self.system_prompt = system_prompt
        self.available_tools = available_tools
    
    def run_loop(self, get_observation, on_iteration_complete):
        while self.running:
            # 1. OBSERVE: Get current state
            observation = get_observation()
            
            # 2. REASON: LLM decides what to do
            llm_response = self.llm_engine.reason(
                system_prompt=self.system_prompt,
                observation=observation,
                available_tools=self.available_tools
            )
            
            # 3. ACT: Execute LLM's decided tools
            results = []
            for tool_call in llm_response['tool_calls']:
                result = self._execute_mcp_tool(
                    tool_call['name'],
                    tool_call['arguments']
                )
                results.append(result)
            
            # 4. OBSERVE: Feed results back to LLM
            for result in results:
                self.llm_engine.add_tool_result(...)
            
            # 5. Callback
            on_iteration_complete(iteration, results)
            
            # 6. Sleep before next iteration
            time.sleep(self.sleep_seconds)
```

**Why shared?** Both agents follow the same ReAct pattern.

**ReAct Loop Visualization:**
```
┌─────────────────────────────────────────────────────┐
│                   ReAct Loop                         │
├─────────────────────────────────────────────────────┤
│                                                     │
│  1. OBSERVE                                         │
│     ↓                                               │
│     Get current state (observation)                 │
│     ↓                                               │
│  2. REASON (LLM)                                    │
│     ↓                                               │
│     LLM analyzes observation                        │
│     LLM decides which tools to use                  │
│     ↓                                               │
│  3. ACT                                             │
│     ↓                                               │
│     Execute LLM's decided tool calls                │
│     ↓                                               │
│  4. OBSERVE                                         │
│     ↓                                               │
│     Feed tool results back to LLM                   │
│     ↓                                               │
│  5. REPEAT                                          │
│     ↓                                               │
│     Sleep → Go to step 1                            │
└─────────────────────────────────────────────────────┘
```

---

### 5. `mcp_client.py` & `mcp_client_factory.py` - MCP Communication

**Purpose:** Connects to and communicates with MCP servers

**What they do:**

**`mcp_client.py`:**
```python
class MCPClient:
    def __init__(self, server_name, command, args):
        self.server_name = server_name
        self.process = None  # MCP server process
    
    def connect(self):
        # Start MCP server process
        self.process = subprocess.Popen([command] + args, ...)
    
    def call_tool(self, tool_name, arguments):
        # Send tool call to MCP server
        # Receive result
        return result
    
    def disconnect(self):
        # Stop MCP server process
        self.process.terminate()
```

**`mcp_client_factory.py`:**
```python
class MCPClientFactory:
    def __init__(self):
        self._clients = {}
    
    def get_client(self, server_name):
        if server_name not in self._clients:
            # Create and connect client
            client = MCPClient(server_name, ...)
            client.connect()
            self._clients[server_name] = client
        
        return self._clients[server_name]
```

**Why shared?** Both agents need to communicate with MCP servers.

---

### 6. `llm_config.py` - LLM Configuration

**Purpose:** Loads LLM configuration from environment/config files

**What it does:**
```python
def load_llm_config(logger=None):
    return {
        'api_key': os.getenv('ESPRIT_API_KEY'),
        'base_url': os.getenv('ESPRIT_BASE_URL'),
        'model': os.getenv('ESPRIT_MODEL', 'Llama-3.1-70B-Instruct'),
        'temperature': 0.7,
        'max_tokens': 2000
    }
```

**Why shared?** Both agents use the same LLM server.

---

## 🔄 Updated Imports Explanation

### Before (in cybersec_project):
```python
# Old imports (standalone project)
from agents.base_agent import BaseAgent
from agents.llm_reasoning_engine import LLMReasoningEngine
from agents.react_loop_engine import ReActLoopEngine
from agents.mcp_client_factory import MCPClientFactory
from agents.llm_config import load_llm_config
```

**Problem:** These imports assume the files are in the same project.

### After (in cybersec_backend):
```python
# New imports (Django integrated)
from architecture.data_agent.agents.base_agent import BaseAgent
from architecture.data_agent.agents.llm_reasoning_engine import LLMReasoningEngine
from architecture.data_agent.agents.react_loop_engine import ReActLoopEngine
from architecture.data_agent.agents.mcp_client_factory import MCPClientFactory
from architecture.data_agent.agents.llm_config import load_llm_config
```

**Why the change?**
- Attacker agent is now in `architecture.attacker_agent`
- Shared components are in `architecture.data_agent.agents`
- Need full Python path to import from another Django app

**Visual:**
```
Before (cybersec_project):
cybersec_project/
├── agents/
│   ├── base_agent.py              ← Import from here
│   └── llm_adversarial_agent.py   ← This file

After (cybersec_backend):
cybersec_backend/architecture/
├── data_agent/
│   └── agents/
│       └── base_agent.py          ← Import from here
└── attacker_agent/
    └── agents/
        └── llm_adversarial_agent.py   ← This file
```

---

## 🎯 Summary

### Shared Components (data_agent → attacker_agent):

| Component | Purpose | Why Shared |
|-----------|---------|------------|
| `base_agent.py` | Base class for agents | Common functionality |
| `agent_state.py` | State persistence | Both need to remember things |
| `llm_reasoning_engine.py` | LLM communication | Same LLM server |
| `react_loop_engine.py` | ReAct loop pattern | Same workflow pattern |
| `mcp_client.py` | MCP communication | Same protocol |
| `mcp_client_factory.py` | MCP client management | Same pattern |
| `llm_config.py` | LLM configuration | Same LLM settings |

### Not Shared:

- **Behavior Agent:** Uses ML models, not LLM agents
- **Risk Decision Agent:** Different architecture
- **MCP Servers:** Each agent has its own (attack_injector, collector_executor, etc.)

### Benefits of Sharing:

1. **No Code Duplication:** Write once, use twice
2. **Consistency:** Both agents work the same way
3. **Maintainability:** Fix bugs in one place
4. **Testability:** Test shared components once

### The Key Insight:

**Data agent and attacker agent are SIBLINGS** - they both use LLM-powered ReAct loops, just for different purposes:
- Data agent: Collects real events
- Attacker agent: Generates fake attacks

Both use the same "brain" (LLM) and "body" (ReAct loop), but have different "jobs" (tools and system prompts).
