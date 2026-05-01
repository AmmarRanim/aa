#!/usr/bin/env python
"""Test script to verify attacker MCP server can start and respond."""

import sys
import subprocess
import json
import time
from pathlib import Path

# Add cybersec_backend to path
backend_path = Path(__file__).parent / "cybersec_backend"
sys.path.insert(0, str(backend_path))

def test_mcp_server():
    """Test that the attacker MCP server can start and list tools."""
    print("=" * 60)
    print("Testing Attacker Agent MCP Server")
    print("=" * 60)
    
    # Start MCP server as subprocess
    print("\n1. Starting MCP server subprocess...")
    cmd = [
        sys.executable,
        "-m",
        "architecture.attacker_agent.mcp_servers.attack_injector.server"
    ]
    
    # Set working directory to cybersec_backend (same as AttackerMCPManager does)
    cwd = backend_path
    print(f"   Working directory: {cwd}")
    print(f"   Command: {' '.join(cmd)}")
    
    try:
        process = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            bufsize=1,
            cwd=str(cwd)
        )
        print(f"   ✓ Process started (PID: {process.pid})")
    except Exception as e:
        print(f"   ✗ Failed to start process: {e}")
        return False
    
    # Send initialize request
    print("\n2. Sending initialize request...")
    init_request = {
        "jsonrpc": "2.0",
        "id": 1,
        "method": "initialize",
        "params": {
            "protocolVersion": "2024-11-05",
            "capabilities": {},
            "clientInfo": {
                "name": "test-client",
                "version": "1.0.0"
            }
        }
    }
    
    try:
        process.stdin.write(json.dumps(init_request) + "\n")
        process.stdin.flush()
        print("   ✓ Initialize request sent")
    except Exception as e:
        print(f"   ✗ Failed to send request: {e}")
        process.kill()
        return False
    
    # Read response
    print("\n3. Reading initialize response...")
    try:
        response_line = process.stdout.readline()
        if response_line:
            response = json.loads(response_line)
            print(f"   ✓ Received response: {json.dumps(response, indent=2)}")
        else:
            print("   ✗ No response received")
            # Check stderr for errors
            stderr_output = process.stderr.read()
            if stderr_output:
                print(f"   Error output:\n{stderr_output}")
            process.kill()
            return False
    except Exception as e:
        print(f"   ✗ Failed to read response: {e}")
        stderr_output = process.stderr.read()
        if stderr_output:
            print(f"   Error output:\n{stderr_output}")
        process.kill()
        return False
    
    # Send initialized notification
    print("\n4. Sending initialized notification...")
    init_notif = {
        "jsonrpc": "2.0",
        "method": "notifications/initialized"
    }
    try:
        process.stdin.write(json.dumps(init_notif) + "\n")
        process.stdin.flush()
        print("   ✓ Initialized notification sent")
    except Exception as e:
        print(f"   ✗ Failed to send notification: {e}")
        process.kill()
        return False
    
    # List tools
    print("\n5. Listing available tools...")
    list_tools_request = {
        "jsonrpc": "2.0",
        "id": 2,
        "method": "tools/list",
        "params": {}
    }
    
    try:
        process.stdin.write(json.dumps(list_tools_request) + "\n")
        process.stdin.flush()
        print("   ✓ List tools request sent")
    except Exception as e:
        print(f"   ✗ Failed to send request: {e}")
        process.kill()
        return False
    
    # Read tools response
    print("\n6. Reading tools list...")
    try:
        response_line = process.stdout.readline()
        if response_line:
            response = json.loads(response_line)
            if "result" in response and "tools" in response["result"]:
                tools = response["result"]["tools"]
                print(f"   ✓ Found {len(tools)} tools:")
                for tool in tools:
                    print(f"      - {tool['name']}: {tool.get('description', 'No description')}")
            else:
                print(f"   ✗ Unexpected response format: {json.dumps(response, indent=2)}")
                process.kill()
                return False
        else:
            print("   ✗ No response received")
            process.kill()
            return False
    except Exception as e:
        print(f"   ✗ Failed to read response: {e}")
        process.kill()
        return False
    
    # Cleanup
    print("\n7. Cleaning up...")
    process.terminate()
    process.wait(timeout=5)
    print("   ✓ Process terminated")
    
    print("\n" + "=" * 60)
    print("✓ ALL TESTS PASSED")
    print("=" * 60)
    return True

if __name__ == "__main__":
    success = test_mcp_server()
    sys.exit(0 if success else 1)
