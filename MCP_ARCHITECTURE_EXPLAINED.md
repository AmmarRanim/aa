# MCP Architecture Explanation

## Why Does Attacker Agent Use Data Agent's MCP Client?

### The Shared Infrastructure Design

The attacker agent and data agent **share common infrastructure** to avoid code duplication:

```
architecture/
├── data_agent/                    # Data Agent (built first)
│   ├── agents/
│   │   ├── mcp_client.py         ← SHARED: MCP client implementation
│   │   ├── mcp_client_factory.py ← SHARED: Factory for creating MCP clients
│   │   ├── base_agent.py         ← SHARED: Base agent class
│   │   ├── llm_reasoning_engine.py ← SHARED: LLM brain
│   │   └── react_loop_engine.py  ← SHARED: ReAct loop pattern
│   └── mcp_servers/
│       ├── event_storage/        ← SHARED: Both agents store events here
│       └── attack_injector/      ← Data agent's attack injector
│
└── attacker_agent/                # Attacker Agent (integrated later)
    ├── agents/
    │   └── llm_adversarial_agent.py  # Uses SHARED components above
    └── mcp_servers/
        └── attack_injector/      ← Attacker agent's attack injector
            └── server.py         # This is what we fixed!
```

### Why Share MCP Client?

**Design Decision**: Instead of duplicating the MCP client code, the attacker agent **reuses** the data agent's MCP infrastructure:

```python
# In attacker_agent/infrastructure/mcp_integration.py
from architecture.data_agent.agents.mcp_client_factory import MCPClientFactory
#                    ↑↑↑↑↑↑↑↑↑↑↑
#                    Using data_agent's factory!
```

**Benefits**:
- ✓ No code duplication
- ✓ Single source of truth for MCP communication
- ✓ Easier maintenance
- ✓ Consistent behavior across agents

---

## The Problem: Working Directory Mismatch

### How MCP Client Works

When you create an MCP client, it starts a **subprocess** (separate Python process) to run the MCP server:

```python
# MCPClient.connect() does this:
process = subprocess.Popen(
    command=["python", "-m", "architecture.attacker_agent.mcp_servers.attack_injector.server"],
    cwd="/path/to/working/directory",  # ← This is the key!
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE
)
```

### The Original Problem

**BEFORE THE FIX**, the MCPClient was hardcoded like this:

```python
# In architecture/data_agent/agents/mcp_client.py (OLD CODE)
def connect(self):
    # HARDCODED to data_agent directory!
    data_agent_root = Path(__file__).parent.parent  # architecture/data_agent
    cwd = str(data_agent_root)
    
    self.process = subprocess.Popen(
        command=self.command,
        cwd=cwd,  # ← Always runs from architecture/data_agent
        ...
    )
```

### Why This Caused the Error

Let's trace what happened:

1. **Django starts** → Attacker Agent API endpoint called
2. **AttackerService** tries to list attack patterns
3. **AttackerMCPManager** creates MCP client using `MCPClientFactory`
4. **MCPClient** starts subprocess with:
   - Command: `python -m architecture.attacker_agent.mcp_servers.attack_injector.server`
   - Working directory: `architecture/data_agent` ← **WRONG!**

5. **Python tries to find module** `architecture.attacker_agent.mcp_servers.attack_injector.server`
   - Looks in current directory: `architecture/data_agent`
   - Can't find `architecture/` subdirectory there!
   - **ERROR**: `ModuleNotFoundError: No module named 'architecture'`

### Visual Representation

```
When MCP server subprocess starts:

Current Directory: architecture/data_agent/
                   ├── agents/
                   ├── mcp_servers/
                   └── collectors/

Python command: python -m architecture.attacker_agent.mcp_servers.attack_injector.server
                        ↑↑↑↑↑↑↑↑↑↑↑↑↑↑
                        Looking for "architecture" folder HERE!
                        But it doesn't exist in data_agent/!

What Python sees:
architecture/data_agent/architecture/  ← Doesn't exist!
                        ↑↑↑↑↑↑↑↑↑↑↑↑↑
                        Can't find this!
```

---

## The Solution: Custom Working Directory

### What We Changed

**1. Made MCPClient Flexible**

```python
# In architecture/data_agent/agents/mcp_client.py (NEW CODE)
def __init__(self, ..., cwd: Optional[str] = None):
    self.cwd = cwd  # ← Now accepts custom working directory!

def connect(self):
    if self.cwd:
        cwd = self.cwd  # ← Use custom cwd if provided
    else:
        data_agent_root = Path(__file__).parent.parent
        cwd = str(data_agent_root)  # ← Default to data_agent
```

**2. Updated AttackerMCPManager to Specify Correct Directory**

```python
# In architecture/attacker_agent/infrastructure/mcp_integration.py
def __init__(self):
    # Calculate cybersec_backend root
    backend_root = Path(__file__).parent.parent.parent.parent
    # __file__ = cybersec_backend/architecture/attacker_agent/infrastructure/mcp_integration.py
    # Go up 4 levels: infrastructure → attacker_agent → architecture → cybersec_backend
    
    self._config = {
        'attack_injector': {
            'command': 'python',
            'args': ['-m', 'architecture.attacker_agent.mcp_servers.attack_injector.server'],
            'cwd': str(backend_root)  # ← Run from cybersec_backend!
        }
    }
```

### After The Fix

```
When MCP server subprocess starts NOW:

Current Directory: cybersec_backend/
                   ├── architecture/
                   │   ├── data_agent/
                   │   └── attacker_agent/
                   │       └── mcp_servers/
                   │           └── attack_injector/
                   │               └── server.py
                   ├── config/
                   └── manage.py

Python command: python -m architecture.attacker_agent.mcp_servers.attack_injector.server
                        ↑↑↑↑↑↑↑↑↑↑↑↑↑↑
                        Looking for "architecture" folder HERE!
                        ✓ Found it!

What Python sees:
cybersec_backend/architecture/attacker_agent/mcp_servers/attack_injector/server.py
                 ↑↑↑↑↑↑↑↑↑↑↑↑↑
                 ✓ Exists!
```

---

## The server.py Changes

### Why We Changed server.py

Even after fixing the working directory, the `server.py` file needed to handle **both scenarios**:

1. **Data Agent's MCP servers** run from `architecture/data_agent`
2. **Attacker Agent's MCP servers** run from `cybersec_backend`

### The Smart Path Detection

```python
# In architecture/attacker_agent/mcp_servers/attack_injector/server.py

import os
from pathlib import Path

# Get current working directory
cwd = Path(os.getcwd())

# Determine backend root based on where we're running from
if cwd.name == 'cybersec_backend' or (cwd / 'architecture').exists():
    # Running from cybersec_backend directory ← Attacker agent case
    backend_root = cwd
elif cwd.name == 'data_agent':
    # Running from data_agent directory ← Data agent case (if needed)
    backend_root = cwd.parent.parent
else:
    # Fallback: calculate from __file__ location
    backend_root = Path(__file__).parent.parent.parent.parent.parent

# Add backend root to Python path
sys.path.insert(0, str(backend_root))

# Now imports work from both locations!
from architecture.data_agent.mcp_servers.common.utils import setup_logger
from architecture.data_agent.collectors.event_schema import StandardEvent
```

### Why This Works

The server.py now:
1. **Detects** where it's running from
2. **Calculates** the correct path to `cybersec_backend`
3. **Adds** that path to `sys.path`
4. **Imports** work correctly regardless of working directory

---

## Summary: The Full Picture

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│ Django Application (cybersec_backend)                       │
│                                                              │
│  ┌────────────────────┐         ┌────────────────────┐     │
│  │  Data Agent        │         │  Attacker Agent    │     │
│  │                    │         │                    │     │
│  │  Uses:             │         │  Uses:             │     │
│  │  - MCPClient ──────┼─────────┼─→ MCPClient        │     │
│  │  - MCPFactory ─────┼─────────┼─→ MCPFactory       │     │
│  │                    │  SHARED │                    │     │
│  │  Runs MCP from:    │         │  Runs MCP from:    │     │
│  │  data_agent/ ──────┤         │  cybersec_backend/ │     │
│  └────────────────────┘         └────────────────────┘     │
│           │                              │                  │
│           │ subprocess                   │ subprocess       │
│           ↓                              ↓                  │
│  ┌────────────────────┐         ┌────────────────────┐     │
│  │ Data Agent MCP     │         │ Attacker Agent MCP │     │
│  │ event_storage      │         │ attack_injector    │     │
│  │ attack_injector    │         │                    │     │
│  │                    │         │ (Fixed imports!)   │     │
│  └────────────────────┘         └────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Key Points

1. **Shared Infrastructure**: Attacker agent reuses data agent's MCP client code
2. **Different Working Directories**: Each agent's MCP servers need different working directories
3. **The Fix**: Made MCPClient support custom working directories
4. **Smart Detection**: server.py detects its working directory and adjusts imports

### Why This Design?

- **DRY Principle**: Don't Repeat Yourself - one MCP client implementation
- **Modularity**: Each agent has its own MCP servers but shares the client
- **Flexibility**: Can run MCP servers from different directories
- **Maintainability**: Fix bugs in one place, benefits all agents

---

## Analogy

Think of it like a **phone system**:

- **MCPClient** = The phone (shared device)
- **MCP Server** = The person you're calling (different people)
- **Working Directory** = The area code (different locations)

**Before**: The phone was hardcoded to only dial numbers in one area code (data_agent)
**After**: The phone can now dial numbers in any area code (configurable working directory)

The attacker agent uses the data agent's phone (MCPClient) but calls a different person (attacker's MCP server) in a different area code (cybersec_backend directory).
