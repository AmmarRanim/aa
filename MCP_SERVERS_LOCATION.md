# MCP Servers Location in Architecture

## 📍 Current MCP Server Locations

### 1. **Data Agent** (Monitor B)
**Location:** `cybersec_backend/architecture/data_agent/mcp_servers/`

**MCP Servers:**
- ✅ `attack_injector/` - Attack pattern injection (DUPLICATE - should be removed)
- ✅ `collector_executor/` - Executes data collectors
- ✅ `event_storage/` - **SHARED** - Stores all events (real + simulated)
- ✅ `enrichment/` - Event enrichment
- ✅ `python_executor/` - Python code execution
- ✅ `common/` - Shared utilities

**Purpose:** Data collection and storage infrastructure

---

### 2. **Behavior Agent** (Monitor A)
**Location:** `cybersec_backend/architecture/behavior_agent/infrastructure/mcp/`

**MCP Servers:**
- ✅ MCP client infrastructure (not full servers)
- Uses data_agent's event_storage for querying events

**Purpose:** Behavior analysis (doesn't have its own MCP servers, uses data_agent's)

---

### 3. **Risk Decision Agent**
**Location:** `cybersec_backend/architecture/risk_decision_agent/infrastructure/mcp/`

**MCP Servers:**
- ✅ MCP client infrastructure (not full servers)
- Integrates with other agents via HTTP APIs

**Purpose:** Risk assessment (doesn't have its own MCP servers)

---

### 4. **Attacker Agent** (NEW - Being Integrated)
**Location:** `cybersec_backend/architecture/attacker_agent/mcp_servers/`

**MCP Servers:**
- ✅ `attack_injector/` - Attack pattern generation
- ❌ NO event_storage (will use data_agent's)

**Purpose:** Attack simulation

---

## 🔍 Key Findings

### ✅ TWO ATTACK_INJECTORS - INTENTIONAL!

**`attack_injector` exists in TWO places - this is CORRECT:**

1. **`data_agent/mcp_servers/attack_injector/`** ← **Simple attack injection**
   - Purpose: Basic attack injection for testing via API
   - Used by: Data agent's `/api/v1/data/inject-attack/` endpoint
   - Use case: Manual testing, simple attack simulation

2. **`attacker_agent/mcp_servers/attack_injector/`** ← **Intelligent attack generation**
   - Purpose: LLM-powered context-aware attack generation
   - Used by: Adversarial agent with intelligent decision-making
   - Use case: Automated, realistic attack simulation based on system state

**Why keep both:**
- Different purposes: Simple testing vs. intelligent simulation
- Clean separation of concerns
- Data agent can inject attacks without attacker agent running
- Attacker agent has full control over its attack logic

---

## 📊 Correct Architecture

```
cybersec_backend/architecture/
├── data_agent/
│   └── mcp_servers/
│       ├── collector_executor/    # Data collection
│       ├── event_storage/         # SHARED storage
│       ├── enrichment/            # Event enrichment
│       ├── python_executor/       # Code execution
│       └── common/                # Utilities
│
├── attacker_agent/
│   └── mcp_servers/
│       └── attack_injector/       # Attack generation
│
├── behavior_agent/
│   └── infrastructure/mcp/        # MCP client only
│
└── risk_decision_agent/
    └── infrastructure/mcp/        # MCP client only
```

---

## 🔗 MCP Server Usage

### Shared MCP Servers (Used by Multiple Agents)

**`event_storage`** (in data_agent):
- ✅ Used by: data_agent, attacker_agent, behavior_agent
- Purpose: Single source of truth for all events
- Stores: Real events (is_simulated=False) + Attack events (is_simulated=True)

### Agent-Specific MCP Servers

**`collector_executor`** (in data_agent):
- ✅ Used by: data_agent only
- Purpose: Execute data collectors

**`attack_injector`** (in attacker_agent):
- ✅ Used by: attacker_agent only
- Purpose: Generate attack patterns

**`enrichment`** (in data_agent):
- ✅ Used by: data_agent only
- Purpose: Enrich collected events

**`python_executor`** (in data_agent):
- ✅ Used by: data_agent, attacker_agent
- Purpose: Execute Python code for data processing/attack generation

---

## ✅ Action Items

1. **Remove duplicate:** Delete `data_agent/mcp_servers/attack_injector/`
2. **Keep attacker's:** Use `attacker_agent/mcp_servers/attack_injector/`
3. **Shared storage:** Both agents use `data_agent/mcp_servers/event_storage/`

---

## 🎯 Summary

**Pattern:**
- **Data Agent:** Has most MCP servers (collection + storage infrastructure)
- **Attacker Agent:** Has only attack_injector (uses data_agent's storage)
- **Behavior Agent:** No MCP servers (uses data_agent's storage via HTTP)
- **Risk Decision Agent:** No MCP servers (uses HTTP APIs)

**Shared Resource:**
- `event_storage` is the ONLY shared MCP server
- All other MCP servers are agent-specific
