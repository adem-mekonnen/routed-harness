# Router Design

## Engines and decision flow

At each interactive `turn_start`, `src/index.ts` asks one of two engines for suggested tier and effort. `PI_ROUTER_ENGINE=llm` selects the LLM advisor; otherwise the default is `rules-engine`. The engines provide advice, not final authority: `PolicyEngine` applies the configured floors, spend/latency limits, and progression rules, then `SwitchCostEstimator` decides whether changing model is worthwhile. If a desired model is absent from Pi's registry, the extension keeps the current model and records a fallback.

- **rules-engine:** computes a linear score from the weights in `config/weights.json` (Bash failures, repeated-region edits, stagnant turns, estimated prefix size, subtask status, and last-test result). Configured thresholds map the score to economy, standard, or frontier. During `turnIndex < 2`, a score below the standard threshold favors economy/low. A subtask is directly advised to economy/low as a cold-context task.
- **llm-engine:** sends an excerpt of up to 600 characters and selected session features to a chat-completions advisor. Its endpoint, key, and model can be overridden with `PI_ROUTER_LLM_URL`, `PI_ROUTER_LLM_KEY`, and `PI_ROUTER_LLM_MODEL`; defaults use OpenAI's endpoint and `gpt-4o-mini`. The request times out after three seconds. Missing credentials use a standard/medium fallback (frontier/medium after at least two counted failures); request or parse errors use standard/medium. Returned tier/effort values are validated before policy guardrails run.

## Two routing levels

1. **Interactive turn/call routing:** at each main-agent `turn_start`, the chosen engine evaluates current session features and the extension may set the model and thinking effort before the next provider request. Benchmark A/B modes intentionally pin a model instead of exercising adaptive routing.
2. **Subtask-spec routing:** `delegate_subtask` accepts an objective, target paths, and expected output, builds a written spec, then asks the same selected engine, policy, and estimator to route it. It launches a fresh Pi SDK session with cold context and records a separate `subtask` decision and usage. In `/route off` mode, the pinned model is retained unless it must be raised to satisfy a matched path floor.

## Switch cost, cache, and compaction

The estimator compares the cost of sending the estimated prefix to the current model versus writing it to a candidate model's cache. With a warm cache, staying is priced at the current model's cache-read rate; with a cold cache, it is priced at its full input rate. A switch is estimated at the candidate's cache-write rate. Warmth requires no compaction, a prior turn, and a last-call time inside the current model's configured cache TTL (five minutes for the current catalog).

On a cold cache, the estimator permits switching. On a warm cache, it blocks upgrades unless a policy floor or execution signal forces them. A downgrade is permitted only when its estimated write cost amortizes within the configured default of three remaining calls; otherwise it stays on the current model. Same-model effort changes can preserve cache according to the model's pricing metadata.

The `session_compact` event marks the cache cold. The adapter also estimates prefix tokens from serialized provider-request bytes divided by four; a previous estimate above 8,000 followed by a drop below 65% is treated as compaction. The policy may step an unprotected task down to standard/low after this reset. The next decision is therefore costed as a cold-cache decision; this is a model of cache reset, not direct provider cache telemetry.

## Applying a model change

When a switch is approved, the extension looks up the candidate in Pi's model registry and awaits `pi.setModel(modelObj)` during `turn_start`. This affects subsequent provider requests; it cannot change a request already sent. `scripts/probe-setmodel.ts` instruments the model visible at `turn_start`, calls `setModel`, and logs `payload.model` at each `before_provider_request` boundary to observe that transition. The probe also records usage events, but it does not establish that all providers report identical usage or cache semantics.

## Observability

`/route` shows the active mode/model, up to five recent decisions, chosen model/effort, policy rule, stay-versus-switch estimates, and captured actual usage when present. Its receipt summarizes decision count, switches, model mix, cache-hit rate, rate-derived routed cost, and a Config A frontier-price estimate for observed tokens. JSONL decision records are written under `traces/`; Harbor outcomes are stored under `runs/`. Both sources are required for the evaluation summary.
