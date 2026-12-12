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
MAX_429_RETRIES="${MAX_429_RETRIES:-1}"
RETRY_429_WAIT_SEC="${RETRY_429_WAIT_SEC:-60}"
AGENT_SETUP_TIMEOUT_MULTIPLIER="${AGENT_SETUP_TIMEOUT_MULTIPLIER:-2}"
FAILURES_FILE="${FAILURES_FILE:-FAILURES.md}"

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

run_single_task() {
  local task_id="$1"
  local task_filter="$2"
  if [[ "${ADAPTER_MODE}" == "sdk" ]]; then
    uvx --with harbor-pi-sdk-agent harbor run \
      -d "${DATASET}" \
      -i "${task_filter}" \
      --agent-setup-timeout-multiplier "${AGENT_SETUP_TIMEOUT_MULTIPLIER}" \
      -a "harbor_pi_sdk_agent.agent:PiSdkAgent" \
      --agent-kwarg "model_name=${MODEL}" \
      --agent-kwarg "api_key_env=${API_KEY_ENV}" \
      --agent-kwarg "local_extension_paths=${REPO_ABS}/dist/extension.js" \
      --mounts-json "[{\"type\":\"bind\",\"source\":\"${TRACE_DIR}\",\"target\":\"/traces\"}]" \
      --ae "PI_ROUTER_BASELINE=${BASELINE_MODE}" \
      --ae "PI_ROUTER_ENGINE=${PI_ROUTER_ENGINE:-rules}" \
      --ae "PI_ROUTER_TRACE_DIR=/traces" \
      --ae "SWE_TASK_ID=${task_id}" \
      --ae "GROQ_API_KEY=${GROQ_API_KEY:-}" \
      --ae "OPENROUTER_API_KEY=${OPENROUTER_API_KEY:-}" \
      -o "${OUT_DIR}" \
      --job-name "${task_id}"
  else
    local mounts_json="[
      {\"type\":\"bind\",\"source\":\"${REPO_ABS}/dist/extension.js\",\"target\":\"/root/.pi/agent/extensions/routed-harness.js\",\"read_only\":true},
      {\"type\":\"bind\",\"source\":\"${TRACE_DIR}\",\"target\":\"/traces\"}
    ]"
    "${HARBOR_PI_CMD[@]}" run \
      -d "${DATASET}" \
      -i "${task_filter}" \
      --agent-setup-timeout-multiplier "${AGENT_SETUP_TIMEOUT_MULTIPLIER}" \
      -a pi \
      -m "${MODEL}" \
      -o "${OUT_DIR}" \
      --job-name "${task_id}" \
      --mounts-json "${mounts_json}" \
      --ae "PI_ROUTER_BASELINE=${BASELINE_MODE}" \
      --ae "PI_ROUTER_ENGINE=${PI_ROUTER_ENGINE:-rules}" \
      --ae "PI_ROUTER_TRACE_DIR=/traces" \
      --ae "SWE_TASK_ID=${task_id}" \
      --ae "GROQ_API_KEY=${GROQ_API_KEY:-}" \
      --ae "OPENROUTER_API_KEY=${OPENROUTER_API_KEY:-}"
  fi
}

task_hit_429() {
  local task_dir="${OUT_DIR}/$1"
  [[ -d "${task_dir}" ]] || return 1
  if find "${task_dir}" -type f \( -name "pi.txt" -o -name "trial.log" -o -name "stdout.txt" -o -name "stderr.txt" -o -name "result.json" \) \
      -exec grep -Eiq '"errorMessage":"429|rate_limit_exceeded|Rate limit reached|429 Too Many Requests|status code 429' {} + 2>/dev/null; then
    return 0
  fi
  return 1
}

task_has_exception() {
  local task_dir="${OUT_DIR}/$1"
  [[ -d "${task_dir}" ]] || return 1
  find "${task_dir}" -type f -name "exception.txt" -size +0c -print -quit | grep -q .
}

task_has_result() {
  local task_dir="${OUT_DIR}/$1"
  [[ -d "${task_dir}" ]] || return 1
  find "${task_dir}" -type f -name "result.json" -print -quit | grep -q .
}

record_failure() {
  local task_id="$1"
  local reason="$2"
  if [[ ! -s "${FAILURES_FILE}" ]]; then
    printf "# Failures\n\n" >> "${FAILURES_FILE}"
  fi
  printf -- "- %s | %s/%s: %s\n" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${CONFIG}" "${task_id}" "${reason}" >> "${FAILURES_FILE}"
}

while IFS= read -r TASK_ID || [[ -n "${TASK_ID}" ]]; do
  TASK_ID="$(echo "${TASK_ID}" | tr -d '[:space:]')"
  [[ -z "${TASK_ID}" || "${TASK_ID}" == \#* ]] && continue

  TASK_FILTER="${TASK_ID}"
  if [[ "${TASK_ID}" != */* && "${TASK_ID}" != *\** ]]; then
    TASK_FILTER="*/${TASK_ID}"
  fi

  attempt=0
  failure_reason=""
  while true; do
    attempt=$((attempt + 1))
    echo "=== Running ${CONFIG} (${ADAPTER_MODE}) on ${TASK_ID} (attempt ${attempt}) ==="
    rm -rf "${OUT_DIR}/${TASK_ID}" "${TRACE_DIR}/${TASK_ID}.jsonl"

    run_rc=0
    run_single_task "${TASK_ID}" "${TASK_FILTER}" || run_rc=$?

    if task_hit_429 "${TASK_ID}" && (( attempt <= MAX_429_RETRIES )); then
      echo "[WARN] ${CONFIG}/${TASK_ID} hit 429 rate limit on attempt ${attempt}; waiting ${RETRY_429_WAIT_SEC}s before retrying..." >&2
      sleep "${RETRY_429_WAIT_SEC}"
      continue
    fi

    if (( run_rc != 0 )); then
      failure_reason="Harbor exited with status ${run_rc} on attempt ${attempt}"
    elif task_hit_429 "${TASK_ID}"; then
      failure_reason="429 rate limit persisted after ${attempt} attempt(s)"
    elif task_has_exception "${TASK_ID}"; then
      failure_reason="Harbor recorded a trial exception (attempt ${attempt})"
    elif ! task_has_result "${TASK_ID}"; then
      failure_reason="No trial result was produced (attempt ${attempt})"
    fi

    if [[ -n "${failure_reason}" ]]; then
      echo "[ERROR] ${CONFIG}/${TASK_ID}: ${failure_reason}; continuing remaining tasks." >&2
      record_failure "${TASK_ID}" "${failure_reason}"
    fi
    break
  done
done < "${IDS_FILE}"
