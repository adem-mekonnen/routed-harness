#!/usr/bin/env bash
set -euo pipefail

echo "--- Harbor CLI ---"
uvx harbor --version
uvx harbor run --help | grep -E "agent|mount|ae|kwarg" || true

echo "--- Checking harbor-pi-sdk-agent ---"
uvx --with harbor-pi-sdk-agent python -c '
import inspect
try:
    import harbor_pi_sdk_agent.agent as sdk_mod
    print("harbor_pi_sdk_agent.agent found:", inspect.getfile(sdk_mod))
except Exception as e:
    print("harbor_pi_sdk_agent not available:", e)
'

echo "--- Checking built-in harbor.agents.installed.pi ---"
uvx --from harbor python -c '
import inspect
try:
    import harbor.agents.installed.pi as pi_mod
    print(inspect.getsource(pi_mod))
except Exception as e:
    print("Built-in pi agent error:", e)
'