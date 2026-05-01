# MCP Communication Flow - Visual Diagram

## Before The Fix (BROKEN)

```
┌─────────────────────────────────────────────────────────────────────┐
│ Django Process (Main Application)                                   │
│                                                                      │
│  User clicks "List Attack Patterns" in Frontend                     │
│         ↓                                                            │
│  GET /api/v1/attacker/patterns/                                     │
│         ↓                                                            │
│  AttackerService.list_attack_patterns()                             │
│         ↓                                                            │
│  AttackerMCPManager.call_attack_injector('list_attack_patterns')    │
│         ↓                                                            │
│  MCPClientFactory.get_client('attack_injector')                     │
│         ↓                                                            │
│  MCPClient.connect()                                                │
│         ↓                                                            │
│  ┌──────────────────────────────────────────────────────────┐      │
│  │ subprocess.Popen(                                         │      │
│  │   command=['python', '-m',                                │      │
│  │            'architecture.attacker_agent.mcp_servers...'], │      │
│  │   cwd='architecture/data_agent'  ← HARDCODED WRONG!      │      │
│  │ )                                                         │      │
│  └──────────────────────────────────────────────────────────┘      │
│         ↓                                                            │
└─────────┼────────────────────────────────────────────────────────────┘
          ↓
┌─────────┼────────────────────────────────────────────────────────────┐
│ Subprocess (MCP Server)                                              │
│         ↓                                                            │
│  Current Directory: architecture/data_agent/                         │
│         ↓                                                            │
│  Python tries to import:                                             │
│    architecture.attacker_agent.mcp_servers.attack_injector.server   │
│         ↓                                                            │
│  Looks for: architecture/data_agent/architecture/attacker_agent/...  │
│                                      ↑↑↑↑↑↑↑↑↑↑↑↑↑                   │
│                                      DOESN'T EXIST!                  │
│         ↓                                                            │
│  ❌ ModuleNotFoundError: No module named 'architecture'              │
│         ↓                                                            │
│  ❌ MCP Server fails to start                                        │
│         ↓                                                            │
│  ❌ Frontend shows: "Failed to load data: No module named..."        │
└──────────────────────────────────────────────────────────────────────┘
```

---

## After The Fix (WORKING)

```
┌─────────────────────────────────────────────────────────────────────┐
│ Django Process (Main Application)                                   │
│                                                                      │
│  User clicks "List Attack Patterns" in Frontend                     │
│         ↓                                                            │
│  GET /api/v1/attacker/patterns/                                     │
│         ↓                                                            │
│  AttackerService.list_attack_patterns()                             │
│         ↓                                                            │
│  AttackerMCPManager.call_attack_injector('list_attack_patterns')    │
│         ↓                                                            │
│  ┌──────────────────────────────────────────────────────────┐      │
│  │ AttackerMCPManager.__init__():                            │      │
│  │   backend_root = Path(__file__).parent.parent.parent.parent     │
│  │   # = cybersec_backend/                                   │      │
│  │   config = {                                              │      │
│  │     'cwd': str(backend_root)  ← NEW! Custom directory    │      │
│  │   }                                                       │      │
│  └──────────────────────────────────────────────────────────┘      │
│         ↓                                                            │
│  MCPClientFactory.get_client('attack_injector')                     │
│         ↓                                                            │
│  MCPClient.connect(cwd='cybersec_backend')  ← NEW! Accepts cwd      │
│         ↓                                                            │
│  ┌──────────────────────────────────────────────────────────┐      │
│  │ subprocess.Popen(                                         │      │
│  │   command=['python', '-m',                                │      │
│  │            'architecture.attacker_agent.mcp_servers...'], │      │
│  │   cwd='cybersec_backend'  ← CORRECT NOW!                 │      │
│  │ )                                                         │      │
│  └──────────────────────────────────────────────────────────┘      │
│         ↓                                                            │
└─────────┼────────────────────────────────────────────────────────────┘
          ↓
┌─────────┼────────────────────────────────────────────────────────────┐
│ Subprocess (MCP Server)                                              │
│         ↓                                                            │
│  Current Directory: cybersec_backend/                                │
│         ↓                                                            │
│  ┌──────────────────────────────────────────────────────────┐      │
│  │ server.py detects working directory:                      │      │
│  │   cwd = Path(os.getcwd())  # cybersec_backend            │      │
│  │   if cwd.name == 'cybersec_backend':                      │      │
│  │     backend_root = cwd  ← Detected correctly!            │      │
│  │   sys.path.insert(0, str(backend_root))                  │      │
│  └──────────────────────────────────────────────────────────┘      │
│         ↓                                                            │
│  Python tries to import:                                             │
│    architecture.attacker_agent.mcp_servers.attack_injector.server   │
│         ↓                                                            │
│  Looks for: cybersec_backend/architecture/attacker_agent/...         │
│                              ↑↑↑↑↑↑↑↑↑↑↑↑↑                           │
│                              ✓ EXISTS!                               │
│         ↓                                                            │
│  ✓ Module found and imported successfully                           │
│         ↓                                                            │
│  ✓ MCP Server starts and listens for requests                       │
│         ↓                                                            │
│  ✓ Receives 'list_attack_patterns' request                          │
│         ↓                                                            │
│  ✓ Loads attack patterns from data/attacks/attack_patterns.json     │
│         ↓                                                            │
│  ✓ Returns JSON response with patterns                              │
│         ↓                                                            │
└─────────┼────────────────────────────────────────────────────────────┘
          ↓
┌─────────┼────────────────────────────────────────────────────────────┐
│ Django Process (receives response)                                   │
│         ↓                                                            │
│  MCPClient.call_tool() receives response                             │
│         ↓                                                            │
│  AttackerService returns patterns to API                             │
│         ↓                                                            │
│  API returns JSON to Frontend                                        │
│         ↓                                                            │
│  ✓ Frontend displays attack patterns successfully!                  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Directory Structure Comparison

### What Python Sees - BEFORE (Wrong Directory)

```
Current Directory: architecture/data_agent/

architecture/data_agent/
├── agents/
│   ├── mcp_client.py
│   └── mcp_client_factory.py
├── mcp_servers/
│   ├── event_storage/
│   └── attack_injector/
└── collectors/

Python command: python -m architecture.attacker_agent.mcp_servers.attack_injector.server
                        ↑
                        Looks for "architecture/" HERE
                        ❌ Not found!
```

### What Python Sees - AFTER (Correct Directory)

```
Current Directory: cybersec_backend/

cybersec_backend/
├── architecture/              ← ✓ Found!
│   ├── data_agent/
│   │   ├── agents/
│   │   ├── mcp_servers/
│   │   └── collectors/
│   └── attacker_agent/        ← ✓ Found!
│       ├── agents/
│       └── mcp_servers/
│           └── attack_injector/
│               └── server.py  ← ✓ Found!
├── config/
└── manage.py

Python command: python -m architecture.attacker_agent.mcp_servers.attack_injector.server
                        ↑
                        Looks for "architecture/" HERE
                        ✓ Found it!
```

---

## Code Changes Summary

### 1. MCPClient (Made Flexible)

```python
# BEFORE
class MCPClient:
    def __init__(self, server_name, command, ...):
        # No cwd parameter
        pass
    
    def connect(self):
        # Hardcoded to data_agent
        cwd = Path(__file__).parent.parent  # Always data_agent
        subprocess.Popen(..., cwd=cwd)

# AFTER
class MCPClient:
    def __init__(self, server_name, command, cwd=None, ...):
        self.cwd = cwd  # ← NEW: Accept custom directory
    
    def connect(self):
        # Use custom cwd if provided
        if self.cwd:
            cwd = self.cwd  # ← NEW: Use custom
        else:
            cwd = Path(__file__).parent.parent  # Default
        subprocess.Popen(..., cwd=cwd)
```

### 2. AttackerMCPManager (Specifies Correct Directory)

```python
# BEFORE
class AttackerMCPManager:
    def __init__(self):
        self._config = {
            'attack_injector': {
                'command': 'python',
                'args': ['-m', 'architecture.attacker_agent...'],
                # No cwd specified - uses default (data_agent)
            }
        }

# AFTER
class AttackerMCPManager:
    def __init__(self):
        backend_root = Path(__file__).parent.parent.parent.parent
        self._config = {
            'attack_injector': {
                'command': 'python',
                'args': ['-m', 'architecture.attacker_agent...'],
                'cwd': str(backend_root)  # ← NEW: Specify cybersec_backend
            }
        }
```

### 3. server.py (Smart Path Detection)

```python
# BEFORE
# Assumed it was always running from a specific location
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

# AFTER
# Detects where it's running from and adjusts
cwd = Path(os.getcwd())
if cwd.name == 'cybersec_backend':
    backend_root = cwd
elif cwd.name == 'data_agent':
    backend_root = cwd.parent.parent
else:
    backend_root = Path(__file__).parent.parent.parent.parent.parent
sys.path.insert(0, str(backend_root))
```

---

## Why This Matters

### Without The Fix
- ❌ Attacker agent can't start its MCP server
- ❌ API endpoints return errors
- ❌ Frontend shows "Failed to load data"
- ❌ No attack patterns, no stats, can't start agent

### With The Fix
- ✓ Attacker agent MCP server starts correctly
- ✓ API endpoints work
- ✓ Frontend loads data successfully
- ✓ Can list patterns, inject attacks, start/stop agent
- ✓ Full functionality restored!
