#!/usr/bin/env bash
set -euo pipefail

export MSYS_NO_PATHCONV=1

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi
export OPENROUTER_API_KEY="${OPENROUTER_API_KEY:-${PI_ROUTER_LLM_KEY:-}}"

CONFIG="${1:?Specify A, B, or Best}"
DATASET="${2:-swe-rebench/swe-rebench-leaderboard}"
IDS_FILE="${3:-heldout-ids.txt}"
ADAPTER_MODE="${ADAPTER_MODE:-pi}"

if [[ ! -f "${IDS_FILE}" ]]; then
  echo "Error: IDS_FILE '${IDS_FILE}' not found. Create heldout-ids.txt with the 5 task IDs first." >&2
  exit 1
fi

if command -v cygpath >/dev/null 2>&1; then
  REPO_ABS="$(cygpath -m "$(pwd)")"
else
  REPO_ABS="$(pwd)"
fi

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

if command -v harbor >/dev/null 2>&1; then
  HARBOR_PI_CMD=(harbor)
else
  HARBOR_PI_CMD=(uvx --from harbor harbor)
fi

while IFS= read -r TASK_ID || [[ -n "${TASK_ID}" ]]; do
  TASK_ID="$(echo "${TASK_ID}" | tr -d '[:space:]')"
  [[ -z "${TASK_ID}" || "${TASK_ID}" == \#* ]] && continue

  TASK_FILTER="${TASK_ID}"
  if [[ "${TASK_ID}" != */* && "${TASK_ID}" != *\** ]]; then
    TASK_FILTER="*/${TASK_ID}"
  fi

  echo "=== Running ${CONFIG} (${ADAPTER_MODE}) on ${TASK_ID} ==="
  if [[ "${ADAPTER_MODE}" == "sdk" ]]; then
    uvx --with harbor-pi-sdk-agent harbor run \
      -d "${DATASET}" \
      -i "${TASK_FILTER}" \
      -a "harbor_pi_sdk_agent.agent:PiSdkAgent" \
      --agent-kwarg "model_name=${MODEL}" \
      --agent-kwarg "api_key_env=${API_KEY_ENV}" \
      --agent-kwarg "local_extension_paths=${REPO_ABS}/dist/extension.js" \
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
    "${HARBOR_PI_CMD[@]}" run \
      -d "${DATASET}" \
      -i "${TASK_FILTER}" \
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
