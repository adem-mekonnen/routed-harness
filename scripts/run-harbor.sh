#!/usr/bin/env bash
set -euo pipefail

export MSYS_NO_PATHCONV=1

CONFIG="${1:?Specify A, B, or Best}"
DATASET="${2:-ibragim-badertdinov/swe-rebench-07-2026@2026-07-r4}"
IDS_FILE="${3:-HELDOUT.md}"
ADAPTER_MODE="${ADAPTER_MODE:-sdk}"

REPO_ABS="$(pwd)"
npm run build >/dev/null

OUT_DIR="${REPO_ABS}/runs/${CONFIG}"
TRACE_DIR="${REPO_ABS}/traces/${CONFIG}"
mkdir -p "${OUT_DIR}" "${TRACE_DIR}"

case "${CONFIG}" in
  A)
    BASELINE_MODE="pinned"
    MODEL="groq/openai/gpt-oss-120b"
    API_KEY_ENV="GROQ_API_KEY"
    ;;
  B)
    BASELINE_MODE="pinned"
    MODEL="openrouter/nvidia/nemotron-3.5-lightning:free"
    API_KEY_ENV="OPENROUTER_API_KEY"
    ;;
  Best)
    BASELINE_MODE="adaptive"
    MODEL="groq/openai/gpt-oss-120b"
    API_KEY_ENV="GROQ_API_KEY"
    ;;
  *)
    echo "Unknown config: ${CONFIG} (expected A, B, or Best)"
    exit 1
    ;;
esac

while IFS= read -r TASK_ID || [[ -n "${TASK_ID}" ]]; do
  TASK_ID="$(echo "${TASK_ID}" | tr -d '[:space:]')"
  [[ -z "${TASK_ID}" || "${TASK_ID}" == \#* ]] && continue

  echo "=== Running ${CONFIG} (${ADAPTER_MODE}) on ${TASK_ID} ==="
  if [[ "${ADAPTER_MODE}" == "sdk" ]]; then
    uvx --with harbor-pi-sdk-agent harbor run \
      -d "${DATASET}" \
      -i "${TASK_ID}" \
      -a "harbor_pi_sdk_agent.agent:PiSdkAgent" \
      --agent-kwarg "model_name=${MODEL}" \
      --agent-kwarg "api_key_env=${API_KEY_ENV}" \
      --agent-kwarg "local_extension_paths=[\"${REPO_ABS}/dist/extension.js\"]" \
      --mounts-json "[{\"type\":\"bind\",\"source\":\"${TRACE_DIR}\",\"target\":\"/traces\"}]" \
      --ae "PI_ROUTER_BASELINE=${BASELINE_MODE}" \
      --ae "PI_ROUTER_ENGINE=${PI_ROUTER_ENGINE:-rules}" \
      --ae "PI_ROUTER_TRACE_DIR=/traces" \
      --ae "SWE_TASK_ID=${TASK_ID}" \
      --ae "GROQ_API_KEY=${GROQ_API_KEY:-}" \
      --ae "OPENROUTER_API_KEY=${OPENROUTER_API_KEY:-}" \
      -o "${OUT_DIR}" \
      --job-name "${TASK_ID}"
  else
    MOUNTS_JSON="[
      {\"type\":\"bind\",\"source\":\"${REPO_ABS}/dist/extension.js\",\"target\":\"/root/.pi/agent/extensions/routed-harness.js\",\"read_only\":true},
      {\"type\":\"bind\",\"source\":\"${TRACE_DIR}\",\"target\":\"/traces\"}
    ]"
    uvx --from harbor harbor run \
      -d "${DATASET}" \
      -i "${TASK_ID}" \
      -a pi \
      -m "${MODEL}" \
      -o "${OUT_DIR}" \
      --job-name "${TASK_ID}" \
      --mounts-json "${MOUNTS_JSON}" \
      --ae "PI_ROUTER_BASELINE=${BASELINE_MODE}" \
      --ae "PI_ROUTER_ENGINE=${PI_ROUTER_ENGINE:-rules}" \
      --ae "PI_ROUTER_TRACE_DIR=/traces" \
      --ae "SWE_TASK_ID=${TASK_ID}" \
      --ae "GROQ_API_KEY=${GROQ_API_KEY:-}" \
      --ae "OPENROUTER_API_KEY=${OPENROUTER_API_KEY:-}"
  fi
done < "${IDS_FILE}"