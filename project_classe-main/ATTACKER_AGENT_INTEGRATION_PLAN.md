# Attacker Agent Integration Plan

## ⚠️ Important Clarification

**The `cybersec_project` folder contains TWO separate components:**

1. **Data Collection System (Monitor B)** - ✅ **ALREADY INTEGRATED**
   - Location: `cybersec_backend/architecture/data_agent/`
   - Includes: Collectors, LLM data engineering agent, event storage
   - Status: Fully integrated and working

2. **Attacker/Adversarial System** - ❌ **THIS IS WHAT WE'RE INTEGRATING**
   - Current location: `cybersec_project/agents/llm_adversarial_agent.py`
   - Includes: LLM adversarial agent, attack injector, attack patterns
   - Status: Needs to be integrated as a new Django app

**This plan focuses ONLY on integrating the Attacker Agent, NOT the data collection system.**

---

## 📋 Overview

You have an **Adversarial/Attacker Agent** in `cybersec_project` that needs to be integrated into the main Django pipeline at `cybersec_backend`.

### Current Situation

**Your Original Project (`cybersec_project`):**
- ✅ Data Collection Agent (Monitor B) - **ALREADY INTEGRATED** into `data_agent/`
  - Collectors (file, network, process, USB, etc.)
  - LLM data engineering agent
  - Event storage MCP
  - Collector executor MCP
- ❌ Attacker/Adversarial Agent - **NOT YET INTEGRATED**
  - LLM adversarial agent
  - Attack injector MCP
  - CERT r4.2 attack patterns

**Main Pipeline (`cybersec_backend`):**
- ✅ Data Agent (Monitor B) - collects real events **[FROM cybersec_project]**
- ✅ Behavior Agent (Monitor A) - analyzes behavior
- ✅ Risk Decision Agent - makes risk decisions
- ❌ Attacker Agent - **NEEDS TO BE ADDED**

### Goal

Integrate the attacker agent into the pipeline so it:
1. Uses the **data_agent's event storage** (not its own)
2. Injects attacks that get stored alongside real events
3. Has its own Django app with API endpoints
4. Can be triggered via the frontend
5. Shares the same database/storage as other agents

---

## 🎯 Integration Strategy

### Architecture After Integration

```
cybersec_backend/
├── architecture/
│   ├── data_agent/          # Monitor B - Collects real events
│   ├── behavior_agent/      # Monitor A - Analyzes behavior
│   ├── risk_decision_agent/ # Risk assessment
│   └── attacker_agent/      # NEW - Injects simulated attacks
│       ├── agents/          # LLM adversarial agent
│       ├── mcp_servers/     # Attack injector MCP
│       ├── data/            # Attack patterns (CERT r4.2)
│       ├── api/             # Django REST API
│       ├── application/     # Business logic
│       └── infrastructure/  # MCP integration
```

### Event Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    INTEGRATED PIPELINE                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────┐         ┌──────────────────┐        │
│  │  Data Agent      │         │  Attacker Agent  │        │
│  │  (Real Events)   │         │  (Fake Attacks)  │        │
│  │                  │         │                  │        │
│  │  is_simulated=   │         │  is_simulated=   │        │
│  │  False           │         │  True            │        │
│  └────────┬─────────┘         └────────┬─────────┘        │
│           │                            │                   │
│           └────────────┬───────────────┘                   │
│                        ↓                                   │
│           data_agent/mcp_servers/event_storage/           │
│                        ↓                                   │
│              Shared Event Database                        │
│                        ↓                                   │
│           ┌────────────┴────────────┐                     │
│           ↓                         ↓                     │
│    Behavior Agent            Risk Decision Agent          │
│    (Analyzes both)           (Assesses risk)              │
└─────────────────────────────────────────────────────────────┘
```

---

## 📝 Step-by-Step Integration Plan

### Phase 1: Copy Attacker Agent Files

**What to copy:**
```
FROM: cybersec_project/
TO:   cybersec_backend/architecture/attacker_agent/

Files to copy (ATTACKER-SPECIFIC ONLY):
✓ agents/llm_adversarial_agent.py       # The attacker agent
✓ mcp_servers/attack_injector/          # Attack injection MCP (entire folder)
✓ data/attacks/                         # CERT r4.2 attack patterns

Files to REUSE from data_agent (already integrated):
→ agents/base_agent.py                  # Shared base class
→ agents/agent_state.py                 # Shared state management
→ agents/llm_reasoning_engine.py        # Shared LLM engine
→ agents/react_loop_engine.py           # Shared ReAct loop
→ agents/mcp_client.py                  # Shared MCP client
→ agents/mcp_client_factory.py          # Shared MCP factory
→ agents/llm_config.py                  # Shared LLM config
→ agents/config.json                    # Shared config
```

**What NOT to copy (already in data_agent):**
✗ mcp_servers/event_storage/            # Already in data_agent
✗ mcp_servers/collector_executor/       # Already in data_agent
✗ collectors/                           # Already in data_agent
✗ agents/llm_data_engineering_agent.py  # Already in data_agent
✗ Dashboard files                       # Will use Django frontend

**Key Point:** The data collection infrastructure is ALREADY integrated in `data_agent/`. 
We only need to add the ATTACKER-SPECIFIC components.

---

### Phase 2: Modify Attacker Agent to Use Data Agent's Storage

**File:** `architecture/attacker_agent/agents/llm_adversarial_agent.py`

**Changes needed:**

1. **Remove `store_events` tool** from `_define_available_tools()`:
   ```python
   # REMOVE THIS TOOL:
   {
       "type": "function",
       "function": {
           "name": "store_events",
           ...
       }
   }
   ```

2. **Update `inject_attack` to auto-store** events:
   - Modify the attack injector MCP server to automatically call data_agent's event storage
   - OR: Have the attacker agent call data_agent's storage API after injection

3. **Update MCP config** to point to data_agent's event storage:
   ```json
   {
     "mcpServers": {
       "attack_injector": {
         "command": "python",
         "args": ["-m", "architecture.attacker_agent.mcp_servers.attack_injector.server"],
         "env": {}
       },
       "event_storage": {
         "command": "python",
         "args": ["-m", "architecture.data_agent.mcp_servers.event_storage.server"],
         "env": {}
       }
     }
   }
   ```

---

### Phase 3: Create Django App Structure

**Create:** `architecture/attacker_agent/` with Django structure:

```
attacker_agent/
├── __init__.py
├── apps.py                    # Django app config
├── api/
│   ├── __init__.py
│   ├── urls.py               # URL routing
│   ├── views.py              # API endpoints
│   └── serializers.py        # Request/response serializers
├── application/
│   ├── __init__.py
│   └── attacker_service.py   # Business logic
├── infrastructure/
│   ├── __init__.py
│   └── mcp_integration.py    # MCP client management
├── agents/
│   ├── __init__.py
│   └── llm_adversarial_agent.py  # ONLY the adversarial agent
├── mcp_servers/
│   └── attack_injector/      # Attack injector MCP (from cybersec_project)
└── data/
    └── attacks/              # CERT r4.2 patterns (from cybersec_project)

SHARED COMPONENTS (from data_agent/):
→ agents/base_agent.py
→ agents/agent_state.py
→ agents/llm_reasoning_engine.py
→ agents/react_loop_engine.py
→ agents/mcp_client.py
→ agents/mcp_client_factory.py
→ agents/llm_config.py
```

---

### Phase 4: Create API Endpoints

**File:** `architecture/attacker_agent/api/views.py`

**Endpoints to create:**

```python
# 1. Health check
GET /api/v1/attacker/health/

# 2. List available attack patterns
GET /api/v1/attacker/patterns/
GET /api/v1/attacker/patterns/?category=data_exfiltration

# 3. Inject single attack
POST /api/v1/attacker/inject/
{
  "attack_id": "cert_r42_s1_aam0658",
  "user_id": "alice",
  "device_id": "PC-001"
}

# 4. Start continuous attack agent
POST /api/v1/attacker/start/
{
  "interval_seconds": 600,  # Attack every 10 minutes
  "max_attacks": 50         # Stop after 50 attacks
}

# 5. Stop attack agent
POST /api/v1/attacker/stop/

# 6. Get attack statistics
GET /api/v1/attacker/stats/

# 7. Get attack history
GET /api/v1/attacker/history/
```

---

### Phase 5: Create Service Layer

**File:** `architecture/attacker_agent/application/attacker_service.py`

**Responsibilities:**
- Initialize LLM adversarial agent
- Manage MCP connections
- Handle attack injection requests
- Query attack history from data_agent's storage
- Provide statistics

**Key methods:**
```python
class AttackerService:
    def __init__(self):
        # Initialize MCP clients (attack_injector + data_agent's event_storage)
        # Initialize LLM adversarial agent
        
    def list_attack_patterns(self, category=None):
        # Call attack_injector MCP
        
    def inject_attack(self, attack_id, user_id, device_id):
        # 1. Call attack_injector to generate events
        # 2. Call data_agent's event_storage to store events
        # 3. Return result
        
    def start_agent(self, interval_seconds, max_attacks):
        # Start LLM adversarial agent in background thread
        
    def stop_agent(self):
        # Stop LLM adversarial agent
        
    def get_stats(self):
        # Query data_agent's storage for is_simulated=True events
        
    def get_history(self, limit=100):
        # Query recent attack events from data_agent's storage
```

---

### Phase 6: Update Django Settings

**File:** `config/settings/base.py`

**Add to INSTALLED_APPS:**
```python
INSTALLED_APPS = [
    ...
    'architecture.data_agent',
    'architecture.behavior_agent',
    'architecture.risk_decision_agent',
    'architecture.attacker_agent',  # NEW
]
```

**File:** `config/urls.py`

**Add URL routing:**
```python
urlpatterns = [
    path('api/v1/data/', include('architecture.data_agent.api.urls')),
    path('api/v1/behavior/', include('architecture.behavior_agent.api.urls')),
    path('api/v1/risk/', include('architecture.risk_decision_agent.api.urls')),
    path('api/v1/attacker/', include('architecture.attacker_agent.api.urls')),  # NEW
]
```

---

### Phase 7: Shared Event Storage Integration

**Key Point:** Attacker agent MUST use data_agent's event storage

**Implementation:**

**Option A: Direct MCP Call (Recommended)**
```python
# In attacker_service.py
from architecture.data_agent.infrastructure.mcp_integration import MCPClientManager

class AttackerService:
    def __init__(self):
        self.data_agent_mcp = MCPClientManager()  # Reuse data_agent's MCP
        
    def inject_attack(self, attack_id, user_id, device_id):
        # 1. Generate attack events
        attack_events = self.attack_injector.inject_attack(...)
        
        # 2. Store using data_agent's storage
        self.data_agent_mcp.call_event_storage('store_events', {
            'events': attack_events
        })
```

**Option B: HTTP API Call**
```python
# Call data_agent's API endpoint
import requests

response = requests.post('http://localhost:8000/api/v1/data/store/', {
    'events': attack_events
})
```

**Option A is better** because:
- No HTTP overhead
- Direct MCP communication
- Consistent with architecture
- Easier error handling

---

### Phase 8: Update MCP Configuration

**File:** `architecture/attacker_agent/mcp_config.json`

```json
{
  "mcpServers": {
    "attack_injector": {
      "command": "python",
      "args": [
        "-m",
        "architecture.attacker_agent.mcp_servers.attack_injector.server"
      ],
      "env": {
        "PYTHONPATH": "."
      }
    }
  },
  "sharedServers": {
    "event_storage": "data_agent"
  }
}
```

**Note:** `event_storage` is shared from data_agent, not duplicated

---

### Phase 9: Testing Plan

**Test 1: Attack Pattern Listing**
```bash
curl http://localhost:8000/api/v1/attacker/patterns/
```

**Test 2: Single Attack Injection**
```bash
curl -X POST http://localhost:8000/api/v1/attacker/inject/ \
  -H "Content-Type: application/json" \
  -d '{
    "attack_id": "cert_r42_s1_aam0658",
    "user_id": "alice",
    "device_id": "PC-001"
  }'
```

**Test 3: Verify Events Stored**
```bash
# Query data_agent's storage for simulated events
curl http://localhost:8000/api/v1/data/query/ \
  -H "Content-Type: application/json" \
  -d '{
    "filters": {"is_simulated": true},
    "limit": 10
  }'
```

**Test 4: Start Continuous Agent**
```bash
curl -X POST http://localhost:8000/api/v1/attacker/start/ \
  -H "Content-Type: application/json" \
  -d '{
    "interval_seconds": 300,
    "max_attacks": 10
  }'
```

**Test 5: Check Mixed Events**
```bash
# Verify both real and simulated events in same storage
curl http://localhost:8000/api/v1/data/stats/
```

---

## 🔧 Key Modifications Summary

### Files to Modify

1. **`llm_adversarial_agent.py`**
   - Remove `store_events` tool definition
   - Update to use data_agent's storage via MCP

2. **`attack_injector MCP server`**
   - Keep as-is (generates attack events)
   - Does NOT store events itself

3. **Create new files:**
   - `attacker_agent/apps.py`
   - `attacker_agent/api/views.py`
   - `attacker_agent/api/urls.py`
   - `attacker_agent/api/serializers.py`
   - `attacker_agent/application/attacker_service.py`
   - `attacker_agent/infrastructure/mcp_integration.py`

4. **Update Django config:**
   - `config/settings/base.py` - Add to INSTALLED_APPS
   - `config/urls.py` - Add URL routing

---

## ⚠️ Critical Points

### 1. Event Storage
- **DO NOT** duplicate event storage
- **USE** data_agent's `event_storage` MCP server
- **ENSURE** all attack events have `is_simulated=True`

### 2. MCP Configuration
- Attacker agent has its own `attack_injector` MCP
- Attacker agent SHARES `event_storage` from data_agent
- No need to copy collector MCPs

### 3. Database Schema
- Events stored in same format (StandardEvent)
- `is_simulated` field distinguishes real vs attack events
- Both agents write to same storage location

### 4. API Design
- Attacker agent has its own `/api/v1/attacker/` endpoints
- Can query data_agent's storage via internal MCP calls
- Frontend can trigger attacks via REST API

---

## 📊 Benefits of This Integration

1. **Unified Storage**: All events (real + simulated) in one place
2. **Realistic Testing**: Behavior agent analyzes mixed events
3. **Clean Architecture**: Each agent has clear responsibilities
4. **Scalable**: Easy to add more agents later
5. **Maintainable**: Shared storage = single source of truth

---

## 🚀 Next Steps

**I'm ready to help you implement this! Here's what we'll do:**

1. ✅ **Phase 1**: Copy attacker agent files to `architecture/attacker_agent/`
2. ✅ **Phase 2**: Modify to use data_agent's storage
3. ✅ **Phase 3**: Create Django app structure
4. ✅ **Phase 4**: Implement API endpoints
5. ✅ **Phase 5**: Create service layer
6. ✅ **Phase 6**: Update Django settings
7. ✅ **Phase 7**: Test integration
8. ✅ **Phase 8**: Update frontend to trigger attacks

**Just say "proceed with Phase 1" and I'll start!** 🎯

---

## 📚 Reference

- **Attacker Agent Location**: `cybersec_project/agents/llm_adversarial_agent.py`
- **Data Agent Storage**: `cybersec_backend/architecture/data_agent/mcp_servers/event_storage/`
- **Attack Patterns**: `cybersec_project/data/attacks/`
- **Integration Guide**: `cybersec_backend/INTEGRATED_PROJECT_GUIDE.md`
