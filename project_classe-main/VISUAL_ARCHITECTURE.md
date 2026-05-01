# Visual Architecture Summary

## 🏗️ Complete System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    CYBERSECURITY SOC PLATFORM                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────────────┐         ┌──────────────────────┐            │
│  │   Data Agent         │         │  Attacker Agent      │            │
│  │   (Monitor B)        │         │  (NEW)               │            │
│  │                      │         │                      │            │
│  │  ┌────────────────┐  │         │  ┌────────────────┐  │            │
│  │  │ LLM Agent      │  │         │  │ LLM Agent      │  │            │
│  │  │ (Collects)     │  │         │  │ (Attacks)      │  │            │
│  │  └────────────────┘  │         │  └────────────────┘  │            │
│  │         ↓            │         │         ↓            │            │
│  │  ┌────────────────┐  │         │  ┌────────────────┐  │            │
│  │  │ Collectors     │  │         │  │ Attack         │  │            │
│  │  │ MCP            │  │         │  │ Injector MCP   │  │            │
│  │  └────────────────┘  │         │  └────────────────┘  │            │
│  │         ↓            │         │         ↓            │            │
│  │  ┌────────────────┐  │         │         │            │            │
│  │  │ Event Storage  │◄─┼─────────┼─────────┘            │            │
│  │  │ MCP (SHARED)   │  │         │                      │            │
│  │  └────────────────┘  │         │                      │            │
│  │         ↓            │         │                      │            │
│  └─────────┼────────────┘         └──────────────────────┘            │
│            │                                                           │
│            ↓                                                           │
│  ┌─────────────────────────────────────────────────────┐              │
│  │         Shared Event Database                       │              │
│  │  - Real events (is_simulated=False)                 │              │
│  │  - Attack events (is_simulated=True)                │              │
│  └─────────────────────────────────────────────────────┘              │
│            ↓                                                           │
│  ┌──────────────────────┐         ┌──────────────────────┐            │
│  │  Behavior Agent      │         │  Risk Decision       │            │
│  │  (Monitor A)         │         │  Agent               │            │
│  │  - ML Models         │         │  - LLM Analysis      │            │
│  │  - Anomaly Detection │         │  - Risk Scoring      │            │
│  └──────────────────────┘         └──────────────────────┘            │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔗 Shared Components Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    SHARED COMPONENTS                                     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  data_agent/agents/                                                     │
│  ├── base_agent.py              ◄─────┐                                │
│  ├── agent_state.py             ◄─────┤                                │
│  ├── llm_reasoning_engine.py    ◄─────┤                                │
│  ├── react_loop_engine.py       ◄─────┤  SHARED                        │
│  ├── mcp_client.py              ◄─────┤  BY                            │
│  ├── mcp_client_factory.py      ◄─────┤                                │
│  └── llm_config.py              ◄─────┤                                │
│                                        │                                │
│  ┌─────────────────────────────────────┼──────────────────────┐        │
│  │                                     │                      │        │
│  ↓                                     ↓                      │        │
│  data_agent/agents/                   attacker_agent/agents/  │        │
│  └── llm_data_engineering_agent.py    └── llm_adversarial_agent.py    │
│      (Uses shared components)             (Uses shared components)     │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📊 Agent Comparison

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        AGENT COMPARISON                                   │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌─────────────────┬─────────────────┬─────────────────┬──────────────┐ │
│  │                 │  Data Agent     │ Attacker Agent  │ Behavior     │ │
│  │                 │  (Monitor B)    │  (NEW)          │ Agent        │ │
│  ├─────────────────┼─────────────────┼─────────────────┼──────────────┤ │
│  │ Uses LLM?       │  ✅ Yes         │  ✅ Yes         │  ❌ No       │ │
│  │ Uses ReAct?     │  ✅ Yes         │  ✅ Yes         │  ❌ No       │ │
│  │ Shares Base?    │  ✅ Yes         │  ✅ Yes         │  ❌ No       │ │
│  │ Has MCP?        │  ✅ Yes (5)     │  ✅ Yes (1)     │  ❌ No       │ │
│  │ Purpose         │  Collect events │  Generate       │  Detect      │ │
│  │                 │                 │  attacks        │  anomalies   │ │
│  │ Technology      │  LLM + MCP      │  LLM + MCP      │  ML Models   │ │
│  └─────────────────┴─────────────────┴─────────────────┴──────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Request Flow: Inject Attack

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    ATTACK INJECTION FLOW                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  1. HTTP Request                                                        │
│     POST /api/v1/attacker/inject/                                       │
│     {"attack_id": "cert_r42_s1", "user_id": "alice"}                    │
│     │                                                                   │
│     ↓                                                                   │
│  2. api/urls.py                                                         │
│     Routes to InjectAttackView                                          │
│     │                                                                   │
│     ↓                                                                   │
│  3. api/views.py (InjectAttackView)                                     │
│     - Validates with InjectAttackSerializer                             │
│     - Calls get_attacker_service()                                      │
│     │                                                                   │
│     ↓                                                                   │
│  4. application/attacker_service.py                                     │
│     inject_attack() method:                                             │
│     │                                                                   │
│     ├─► Step 1: Generate attack events                                 │
│     │   self.attacker_mcp.call_attack_injector('inject_attack', ...)   │
│     │   Returns: [event1, event2, event3]                              │
│     │                                                                   │
│     ├─► Step 2: Store events in data_agent's storage                   │
│     │   self.data_agent_mcp.call_event_storage('store_events', ...)    │
│     │   Stores with is_simulated=True                                  │
│     │                                                                   │
│     └─► Step 3: Return result                                          │
│         {                                                               │
│           "ok": true,                                                   │
│           "attack_id": "cert_r42_s1",                                   │
│           "events_generated": 3,                                        │
│           "events_stored": 3                                            │
│         }                                                               │
│     │                                                                   │
│     ↓                                                                   │
│  5. infrastructure/mcp_integration.py                                   │
│     - Communicates with MCP servers                                     │
│     - Returns results                                                   │
│     │                                                                   │
│     ↓                                                                   │
│  6. Back to api/views.py                                                │
│     - Formats JSON response                                             │
│     - Returns to client                                                 │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🧠 LLM Agent ReAct Loop

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    ReAct LOOP (Continuous)                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────────────────────────────────────────────────────┐          │
│  │  1. OBSERVE                                              │          │
│  │     Get current state                                    │          │
│  │     - Data Agent: "100 new events collected"             │          │
│  │     - Attacker Agent: "User alice active, USB connected" │          │
│  └────────────────────┬─────────────────────────────────────┘          │
│                       ↓                                                 │
│  ┌──────────────────────────────────────────────────────────┐          │
│  │  2. REASON (LLM)                                         │          │
│  │     LLM analyzes observation                             │          │
│  │     - Data Agent: "Run file_collector, network_collector"│          │
│  │     - Attacker Agent: "Inject USB exfiltration attack"   │          │
│  └────────────────────┬─────────────────────────────────────┘          │
│                       ↓                                                 │
│  ┌──────────────────────────────────────────────────────────┐          │
│  │  3. ACT                                                  │          │
│  │     Execute LLM's decided tool calls                     │          │
│  │     - Data Agent: Runs collectors via MCP                │          │
│  │     - Attacker Agent: Injects attack via MCP             │          │
│  └────────────────────┬─────────────────────────────────────┘          │
│                       ↓                                                 │
│  ┌──────────────────────────────────────────────────────────┐          │
│  │  4. OBSERVE                                              │          │
│  │     Feed tool results back to LLM                        │          │
│  │     - "Successfully collected 50 events"                 │          │
│  │     - "Successfully injected 3 attack events"            │          │
│  └────────────────────┬─────────────────────────────────────┘          │
│                       ↓                                                 │
│  ┌──────────────────────────────────────────────────────────┐          │
│  │  5. SLEEP                                                │          │
│  │     Wait before next iteration                           │          │
│  │     - Data Agent: 5 minutes                              │          │
│  │     - Attacker Agent: 10 minutes                         │          │
│  └────────────────────┬─────────────────────────────────────┘          │
│                       ↓                                                 │
│                    REPEAT                                               │
│                       ↑                                                 │
│                       └─────────────────────────────────────────────────┤
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 File Structure Comparison

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    FILE STRUCTURE                                        │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  data_agent/                        attacker_agent/                     │
│  ├── agents/                        ├── agents/                         │
│  │   ├── base_agent.py ◄────────────┼─── (imports from data_agent)     │
│  │   ├── llm_reasoning_engine.py ◄──┼─── (imports from data_agent)     │
│  │   ├── react_loop_engine.py ◄─────┼─── (imports from data_agent)     │
│  │   └── llm_data_engineering_agent │   └── llm_adversarial_agent.py   │
│  │                                   │                                  │
│  ├── mcp_servers/                   ├── mcp_servers/                    │
│  │   ├── collector_executor/        │   └── attack_injector/            │
│  │   ├── event_storage/ ◄───────────┼─── (shared - used by attacker)   │
│  │   ├── enrichment/                │                                  │
│  │   └── python_executor/           │                                  │
│  │                                   │                                  │
│  ├── api/                            ├── api/                           │
│  │   ├── views.py                    │   ├── views.py                   │
│  │   ├── urls.py                     │   ├── urls.py                    │
│  │   └── serializers.py              │   └── serializers.py             │
│  │                                   │                                  │
│  ├── application/                    ├── application/                   │
│  │   └── data_service.py             │   └── attacker_service.py        │
│  │                                   │                                  │
│  └── infrastructure/                 └── infrastructure/                │
│      └── mcp_integration.py              └── mcp_integration.py         │
│                                                                         │
│  SAME STRUCTURE, DIFFERENT PURPOSE                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Key Takeaways

1. **Shared Components:** Data agent and attacker agent share LLM infrastructure
2. **Separate MCPs:** Each has its own MCP servers (except event_storage)
3. **Same Pattern:** Both use ReAct loop, just different tools and prompts
4. **Clean Architecture:** API → Application → Infrastructure layers
5. **Single Storage:** Both store events in data_agent's event_storage

**The attacker agent is essentially a "sibling" of the data agent, using the same brain (LLM) but different hands (tools).**
