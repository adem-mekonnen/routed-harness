# Router Design

## Runtime flow

The Pi extension in `src/index.ts` loads policy, pricing, and weights, then keeps routing state in the current Pi process/session. State includes the model and effort, turn and progress counters, touched paths, test outcomes, estimated context size, cache warmth, latency, and traced spend; it is not pooled across Harbor tasks.

At each `turn_start`, the selected decision engine advises a tier and effort. The default rules engine scores execution signals and context features; an optional LLM advisor can be selected with `PI_ROUTER_ENGINE=llm`. `PolicyEngine` clamps advice to path floors, spend and latency limits, and progression rules. `SwitchCostEstimator` compares staying with switching using configured model prices and cache state. If switching is allowed and the model exists in Pi's registry, the extension selects it; otherwise it retains the current model and records the fallback rule.

The `tool_execution_start`/`tool_execution_end` hooks associate Bash and edit/write operations with their arguments. Any Bash `isError` increments the consecutive-failure counter; recognized clean test commands reset it. Edits track repeated regions, while turns without observed progress increment a separate counter. As a result, a command that exits 1 (including an empty `grep`) is treated as an execution failure even if the command's meaning is benign.

Provider usage events are attached to the pending decision ID. `TraceLogger` persists JSONL records under `traces/`, including selected model, policy rule, switch estimate, token usage, rate-derived cost, cache counts, latency, and final task outcome. The Harbor runner stores trial results under `runs/`; `npm run summarize` joins those results to traces and calculates aggregate metrics.

## Subtasks and controls

`delegate_subtask` creates a fresh cold-context Pi SDK session with a written objective, paths, and expected output. It passes the subtask through the same engine, policy, estimator, and logger. Model/effort and usage are recorded separately at the parent session's turn.

`/route` prints the active mode/model, recent decisions, stay-versus-switch estimates, captured actual usage, and a task receipt. `/route off` pins the interactive session to the configured frontier model unless another registered model is supplied; the override keeps path floors active. `/route on` restores adaptive routing.

For evaluation, `scripts/run-harbor.sh` maps A to pinned Groq frontier, B to pinned OpenRouter economy, and Best to adaptive routing starting from frontier. It executes IDs sequentially, retries detected 429s once after 60 seconds, and records final task exceptions in `FAILURES.md`. The recorded spend is derived from configured/reference rates and should not be mistaken for provider invoice reconciliation.