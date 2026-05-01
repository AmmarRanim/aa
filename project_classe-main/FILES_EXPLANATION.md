# Files Added - Detailed Explanation

## 🎯 Overview

The attacker agent follows Django's standard app structure with a clean architecture pattern (API → Application → Infrastructure).

---

## 📁 File-by-File Explanation

### 1. `__init__.py` (Root)
**Location:** `attacker_agent/__init__.py`

**Purpose:** Makes `attacker_agent` a Python package

**Content:**
```python
"""Attacker Agent - Intelligent Attack Simulation."""
```

**Why:** Required by Python to treat the directory as a package. Django needs this to recognize it as an app.

---

### 2. `apps.py` - Django App Configuration
**Location:** `attacker_agent/apps.py`

**Purpose:** Configures the Django app

**What it does:**
- Tells Django the app name: `architecture.attacker_agent`
- Sets the display name: "Attacker Agent"
- Provides a hook for initialization when Django starts

**Key parts:**
```python
class AttackerAgentConfig(AppConfig):
    name = 'architecture.attacker_agent'  # Full Python path
    verbose_name = 'Attacker Agent'       # Human-readable name
    
    def ready(self):
        # Called when Django starts
        # Can initialize services, register signals, etc.
```

**Why:** Django requires this to register the app in INSTALLED_APPS.

---

### 3. `agents/__init__.py` - Agent Module
**Location:** `attacker_agent/agents/__init__.py`

**Purpose:** Exports the adversarial agent for easy imports

**Content:**
```python
from .llm_adversarial_agent import LLMAdversarialAgent

__all__ = ['LLMAdversarialAgent']
```

**Why:** Allows clean imports like:
```python
from architecture.attacker_agent.agents import LLMAdversarialAgent
```

Instead of:
```python
from architecture.attacker_agent.agents.llm_adversarial_agent import LLMAdversarialAgent
```

---

### 4. `api/serializers.py` - Request/Response Validation
**Location:** `attacker_agent/api/serializers.py`

**Purpose:** Validates incoming API requests and formats responses

**What it does:**
- Defines what data the API accepts
- Validates data types, ranges, required fields
- Provides help text for API documentation

**Example:**
```python
class InjectAttackSerializer(serializers.Serializer):
    attack_id = serializers.CharField(required=True)
    user_id = serializers.CharField(required=False)
    device_id = serializers.CharField(required=False)
    is_simulated = serializers.BooleanField(default=True)
```

**Why:** 
- Prevents invalid data from reaching your service
- Auto-generates API documentation
- Provides clear error messages

**Real-world example:**
```python
# Invalid request
{"attack_id": 123}  # ❌ Should be string

# Serializer catches this and returns:
{"error": "attack_id must be a string"}
```

---

### 5. `api/views.py` - API Endpoints (Controllers)
**Location:** `attacker_agent/api/views.py`

**Purpose:** Handles HTTP requests and returns responses

**What it does:**
- Receives HTTP requests (GET, POST)
- Validates input using serializers
- Calls service layer for business logic
- Returns JSON responses

**Structure:**
```python
class InjectAttackView(APIView):
    def post(self, request):
        # 1. Validate input
        serializer = InjectAttackSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(error, status=400)
        
        # 2. Call service layer
        service = get_attacker_service()
        result = service.inject_attack(...)
        
        # 3. Return response
        return Response(result, status=200)
```

**Why:** Separates HTTP handling from business logic. Views are thin - they just route requests.

**7 Endpoints Created:**
1. `HealthCheckView` - System status
2. `ListPatternsView` - List attack patterns
3. `InjectAttackView` - Inject single attack
4. `StartAgentView` - Start continuous agent
5. `StopAgentView` - Stop agent
6. `StatsView` - Get statistics
7. `HistoryView` - Get attack history

---

### 6. `api/urls.py` - URL Routing
**Location:** `attacker_agent/api/urls.py`

**Purpose:** Maps URLs to views

**What it does:**
```python
urlpatterns = [
    path('health/', views.HealthCheckView.as_view()),
    path('patterns/', views.ListPatternsView.as_view()),
    path('inject/', views.InjectAttackView.as_view()),
    # ...
]
```

**Result:**
- `/api/v1/attacker/health/` → `HealthCheckView`
- `/api/v1/attacker/inject/` → `InjectAttackView`

**Why:** Django needs this to know which view handles which URL.

---

### 7. `application/attacker_service.py` - Business Logic (THE BRAIN)
**Location:** `attacker_agent/application/attacker_service.py`

**Purpose:** Contains all business logic for attack generation

**What it does:**
- Manages MCP connections
- Orchestrates attack injection workflow
- Handles agent lifecycle (start/stop)
- Queries statistics and history

**Key Methods:**

#### `list_attack_patterns()`
```python
def list_attack_patterns(self, category=None, severity=None):
    # Calls attack_injector MCP to get patterns
    result = self.attacker_mcp.call_attack_injector('list_attack_patterns', {...})
    return result
```

#### `inject_attack()` - THE IMPORTANT ONE
```python
def inject_attack(self, attack_id, user_id, device_id):
    # Step 1: Generate attack events via attacker's MCP
    attack_result = self.attacker_mcp.call_attack_injector('inject_attack', {...})
    
    # Step 2: Store events via data_agent's storage
    storage_result = self.data_agent_mcp.call_event_storage('store_events', {
        'events': attack_result['events']
    })
    
    return result
```

**This is where the magic happens!**
- Attacker agent generates attacks
- Data agent stores them
- Both agents work together

#### `start_agent()` / `stop_agent()`
```python
def start_agent(self, interval_seconds, max_attacks):
    # Starts LLM adversarial agent in background thread
    self.agent_thread = threading.Thread(target=self._run_agent)
    self.agent_thread.start()
```

#### `get_stats()` / `get_history()`
```python
def get_stats(self):
    # Queries data_agent's storage for simulated events
    result = self.data_agent_mcp.call_event_storage('query_events', {
        'filters': {'is_simulated': True}
    })
    # Calculates statistics
    return stats
```

**Why:** This is the "business logic layer" - it knows HOW to do things, not just WHAT to do.

**Singleton Pattern:**
```python
_service_instance = None

def get_attacker_service():
    global _service_instance
    if _service_instance is None:
        _service_instance = AttackerService()
    return _service_instance
```

**Why singleton?** Only one instance of the service exists across all requests. Saves memory and maintains state.

---

### 8. `infrastructure/mcp_integration.py` - MCP Client Manager
**Location:** `attacker_agent/infrastructure/mcp_integration.py`

**Purpose:** Manages connections to MCP servers

**What it does:**
- Initializes MCP clients
- Provides methods to call MCP tools
- Handles connection lifecycle

**Current Status:** Placeholder implementation

**Structure:**
```python
class AttackerMCPManager:
    def __init__(self):
        self._clients = {}
    
    def call_attack_injector(self, tool_name, params):
        # TODO: Implement actual MCP client connection
        # For now, returns placeholder
        return {'ok': True, 'message': 'placeholder'}
```

**Why placeholder?** The structure is there, but actual MCP connection logic needs to be implemented (similar to data_agent's implementation).

**What needs to be added:**
```python
def call_attack_injector(self, tool_name, params):
    # 1. Get or create MCP client
    client = self.get_client('attack_injector')
    
    # 2. Call tool via MCP protocol
    result = client.call_tool(tool_name, params)
    
    # 3. Return result
    return result
```

---

## 🔗 How Files Work Together

### Request Flow Example: Inject Attack

```
1. HTTP Request
   POST /api/v1/attacker/inject/
   {"attack_id": "cert_r42_s1", "user_id": "alice"}
   
   ↓

2. urls.py
   Routes to InjectAttackView
   
   ↓

3. views.py (InjectAttackView)
   - Validates input with InjectAttackSerializer
   - Calls get_attacker_service()
   
   ↓

4. attacker_service.py
   - inject_attack() method
   - Calls attacker_mcp.call_attack_injector()
   - Calls data_agent_mcp.call_event_storage()
   
   ↓

5. mcp_integration.py
   - Communicates with MCP servers
   - Returns results
   
   ↓

6. Back to views.py
   - Formats response
   - Returns JSON to client
```

---

## 📊 Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                    HTTP Request                          │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│  API Layer (api/)                                        │
│  - urls.py: URL routing                                  │
│  - views.py: Request handling                            │
│  - serializers.py: Validation                            │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│  Application Layer (application/)                        │
│  - attacker_service.py: Business logic                   │
│  - Orchestrates workflows                                │
│  - Manages state                                         │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│  Infrastructure Layer (infrastructure/)                  │
│  - mcp_integration.py: MCP client connections            │
│  - External service communication                        │
└────────────────────┬────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────────────────┐
│  MCP Servers (mcp_servers/)                              │
│  - attack_injector: Generates attacks                    │
└─────────────────────────────────────────────────────────┘
```

**Why this structure?**
- **Separation of concerns**: Each layer has one job
- **Testability**: Can test each layer independently
- **Maintainability**: Easy to find and fix bugs
- **Scalability**: Can replace layers without affecting others

---

## 🎯 Summary

| File | Purpose | Layer |
|------|---------|-------|
| `apps.py` | Django app config | Configuration |
| `api/serializers.py` | Input validation | API |
| `api/views.py` | HTTP handling | API |
| `api/urls.py` | URL routing | API |
| `application/attacker_service.py` | Business logic | Application |
| `infrastructure/mcp_integration.py` | MCP connections | Infrastructure |
| `agents/llm_adversarial_agent.py` | LLM agent | Domain |

**Key Principle:** Each file has ONE clear responsibility. This makes the code easy to understand and maintain.
