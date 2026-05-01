# Attacker Agent Integration - Simple Guide

## 🎯 What We're Doing

Integrating the **Attacker/Adversarial Agent** from `cybersec_project` into the main Django pipeline.

**NOT integrating:** Data collectors (already done in `data_agent/`)

---

## 📦 What to Copy

### From `cybersec_project/` to `cybersec_backend/architecture/attacker_agent/`:

**1. The Adversarial Agent:**
```
cybersec_project/agents/llm_adversarial_agent.py
→ cybersec_backend/architecture/attacker_agent/agents/llm_adversarial_agent.py
```

**2. Attack Injector MCP Server:**
```
cybersec_project/mcp_servers/attack_injector/
→ cybersec_backend/architecture/attacker_agent/mcp_servers/attack_injector/
```

**3. Attack Patterns (CERT r4.2 data):**
```
cybersec_project/data/attacks/
→ cybersec_backend/architecture/attacker_agent/data/attacks/
```

**That's it!** Everything else (base_agent, llm_engine, etc.) is already in `data_agent/` and will be reused.

---

## 🔧 What to Modify

### 1. Update `llm_adversarial_agent.py`

**Change imports to use data_agent's shared components:**

```python
# OLD (from cybersec_project):
from agents.base_agent import BaseAgent
from agents.llm_reasoning_engine import LLMReasoningEngine
from agents.react_loop_engine import ReActLoopEngine
from agents.mcp_client_factory import MCPClientFactory
from agents.llm_config import load_llm_config

# NEW (for cybersec_backend):
from architecture.data_agent.agents.base_agent import BaseAgent
from architecture.data_agent.agents.llm_reasoning_engine import LLMReasoningEngine
from architecture.data_agent.agents.react_loop_engine import ReActLoopEngine
from architecture.data_agent.agents.mcp_client_factory import MCPClientFactory
from architecture.data_agent.agents.llm_config import load_llm_config
```

**Remove `store_events` tool from `_define_available_tools()`:**
- The attack injector will call data_agent's storage directly
- No need for attacker agent to have its own storage tool

### 2. Update Attack Injector MCP

**Modify to auto-store events in data_agent's storage:**

After generating attack events, automatically call data_agent's event storage to persist them.

---

## 🏗️ What to Create

### 1. Django App Structure

```
cybersec_backend/architecture/attacker_agent/
├── __init__.py
├── apps.py
├── api/
│   ├── __init__.py
│   ├── urls.py
│   ├── views.py
│   └── serializers.py
├── application/
│   ├── __init__.py
│   └── attacker_service.py
├── infrastructure/
│   ├── __init__.py
│   └── mcp_integration.py
├── agents/
│   ├── __init__.py
│   └── llm_adversarial_agent.py  # Copied & modified
├── mcp_servers/
│   └── attack_injector/          # Copied
└── data/
    └── attacks/                  # Copied
```

### 2. API Endpoints (`api/views.py`)

```python
# GET /api/v1/attacker/health/
# GET /api/v1/attacker/patterns/
# POST /api/v1/attacker/inject/
# POST /api/v1/attacker/start/
# POST /api/v1/attacker/stop/
# GET /api/v1/attacker/stats/
```

### 3. Service Layer (`application/attacker_service.py`)

```python
class AttackerService:
    def __init__(self):
        # Initialize attacker agent
        # Connect to attack_injector MCP
        # Connect to data_agent's event_storage MCP
        
    def inject_attack(self, attack_id, user_id, device_id):
        # 1. Generate attack events via attack_injector
        # 2. Store events via data_agent's event_storage
        # 3. Return result
```

---

## 🔗 How It Works

```
┌─────────────────────────────────────────────────────────┐
│                  INTEGRATED SYSTEM                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Data Agent              Attacker Agent                 │
│  (Real Events)           (Fake Attacks)                 │
│       ↓                        ↓                        │
│       └────────────┬───────────┘                        │
│                    ↓                                    │
│        data_agent/event_storage                         │
│                    ↓                                    │
│           Shared Event Database                         │
│           (is_simulated flag)                           │
│                    ↓                                    │
│         Behavior Agent + Risk Agent                     │
│         (Analyze both real & fake)                      │
└─────────────────────────────────────────────────────────┘
```

---

## ✅ Integration Checklist

- [ ] Copy `llm_adversarial_agent.py` to `attacker_agent/agents/`
- [ ] Copy `attack_injector/` MCP to `attacker_agent/mcp_servers/`
- [ ] Copy `attacks/` data to `attacker_agent/data/`
- [ ] Update imports in `llm_adversarial_agent.py`
- [ ] Remove `store_events` tool from agent
- [ ] Create Django app structure
- [ ] Create API endpoints
- [ ] Create service layer
- [ ] Update Django settings (INSTALLED_APPS, URLs)
- [ ] Test attack injection
- [ ] Verify events stored in data_agent's storage
- [ ] Test mixed event queries (real + simulated)

---

## 🚀 Ready to Start?

**Just say "proceed" and I'll start with Phase 1!**

The integration will be done in phases so you can review and approve each step.
