# MCP Server Import Error Fix Summary

## Problem
The attacker agent was failing with error: `No module named 'agents.llm_config'`

This occurred when trying to:
- List attack patterns (`GET /api/v1/attacker/patterns/`)
- Get stats (`GET /api/v1/attacker/stats/`)
- Start agent (`POST /api/v1/attacker/start/`)

## Root Cause
The MCP server subprocess was running from the wrong working directory and couldn't find the required modules. The MCPClient was hardcoded to run all MCP servers from the `architecture/data_agent` directory, but the attacker_agent's MCP server needed to import modules from `architecture.attacker_agent` which weren't accessible from that location.

## Solution
Made the following changes to support custom working directories for MCP servers:

### 1. Updated MCPClient (`architecture/data_agent/agents/mcp_client.py`)
- Added `cwd` parameter to `__init__` method
- Modified `connect()` method to use custom working directory if provided
- Falls back to `data_agent` directory if no custom cwd specified

### 2. Updated MCPClientFactory (`architecture/data_agent/agents/mcp_client_factory.py`)
- Added support for `cwd` field in server configuration
- Passes `cwd` parameter to MCPClient when creating clients

### 3. Updated AttackerMCPManager (`architecture/attacker_agent/infrastructure/mcp_integration.py`)
- Added `cwd` configuration pointing to `cybersec_backend` directory
- This allows the attacker MCP server to find both `architecture.data_agent` and `architecture.attacker_agent` modules

### 4. Updated MCP Server Files
Fixed imports in all attacker_agent MCP server files to use correct module paths:

**server.py:**
- Added smart working directory detection
- Imports from `architecture.data_agent.mcp_servers.common.utils`
- Imports from `architecture.data_agent.collectors.event_schema`

**attack_generator.py:**
- Updated imports to use `architecture.data_agent.collectors.event_schema`
- Updated imports to use `architecture.data_agent.mcp_servers.common.utils`
- Updated imports to use `architecture.attacker_agent.mcp_servers.attack_injector.dataset_loader`

**dataset_loader.py:**
- Updated imports to use `architecture.data_agent.mcp_servers.common.utils`

### 5. Cleared Python Cache
- Removed all `__pycache__` directories to clear old cached imports

## Testing
Created `test_attacker_mcp.py` script that verifies:
1. MCP server can start as subprocess
2. Server responds to initialize request
3. Server lists available tools correctly
4. All 3 tools are present: `inject_attack`, `list_attack_patterns`, `add_attack_pattern`

**Test Result:** ✓ ALL TESTS PASSED

## Next Steps
1. Restart Django development server
2. Test frontend integration:
   - Navigate to Attacker Agent page
   - Verify attack patterns load
   - Test starting the agent
   - Check stats display
3. Verify attack injection works end-to-end

## Files Modified
- `architecture/data_agent/agents/mcp_client.py`
- `architecture/data_agent/agents/mcp_client_factory.py`
- `architecture/attacker_agent/infrastructure/mcp_integration.py`
- `architecture/attacker_agent/mcp_servers/attack_injector/server.py`
- `architecture/attacker_agent/mcp_servers/attack_injector/attack_generator.py`
- `architecture/attacker_agent/mcp_servers/attack_injector/dataset_loader.py`

## Files Created
- `test_attacker_mcp.py` - MCP server test script
- `MCP_FIX_SUMMARY.md` - This document
