# Copperline Agent Platform — Mechanism & Realism Sources

Every failure mechanism and architectural detail in `interim/world/` maps directly to the Copperline codebase (`copperline-routed-harness`) and current-practice engineering references:

## 1. Platform Architecture (`world.yaml`)
- **Coding Agent (`pi-agent`)**: `@earendil-works/pi-coding-agent` (`package.json`), running terminal coding loops over repository paths including `src/payments/` and `src/auth/`.
- **Routing Plugin (`routing-plugin`) & Guardrail (`policy-floor`)**: `src/index.ts` and `src/policy.ts` (`PolicyEngine`) enforce `path_floors` from `config/policy.yaml` (`(^|/)payments/` → `frontier`, `(^|/)auth/` → `frontier` high-effort), separate from advisory engines (`src/engines/rules-engine.ts`, `src/engines/llm-engine.ts`).
- **Providers (`groq-api`, `openrouter-api`)**: `config/pricing.json` and `interim/world/world.md` define `groq/openai/gpt-oss-120b` (frontier tier: `$0.15/1M` input, `$0.075/1M` cached input with 50% prompt-cache read discount, `$0.60/1M` output) and `openrouter/nvidia/nemotron-3.5-lightning:free` (economy tier: `$0.00/1M`).

## 2. Incident Mechanisms & Current-Practice Citations

### Incident 1: `adem-se2010-incident-1` — *The Empty Search Cost Jump*
- **Target & Mechanism:** `routing-plugin` (`builtin/service@1`), `session-state-leaks-across-pool`
- **Codebase Grounding:** `src/policy.ts` (`PATH_FLOOR_ENFORCED:FRONTIER`), `config/policy.yaml` (`(^|/)payments/` → `frontier`, `latency_target_ms: 8000`).
- **Current-Practice Source:** Transaction-mode connection/session-pooling state leakage (analogous to PgBouncer transaction pooling where session-scoped state set by one client leaks to a subsequent borrower on the same pooled backend session) applied to Pi coding-agent extension routing state (`@earendil-works/pi-coding-agent`).
- **Decoy (`ev-provider-latency`):** `820 ms` p95 latency burst on `groq-api` stays well below `latency_target_ms: 8000` in `config/policy.yaml` and records `0` errors.

### Incident 2: `adem-se2010-incident-2` — *The Estimate and the Provider Bill*
- **Target & Mechanism:** `usage-recorder` (`builtin/worker@1`), `renamed-field-read-as-default`
- **Codebase Grounding:** `src/cost-estimator.ts` (`SwitchCostEstimator`), `config/pricing.json` (`groq/openai/gpt-oss-120b`: `inputPer1M: 0.15`, `cacheReadPer1M: 0.075`, `cacheTtlMs: 300000`).
- **Current-Practice Source:** Provider usage-callback schema drift and prompt-caching semantics (OpenAI / Groq prompt-caching usage payloads such as `cached_input_tokens` / `prompt_tokens_details.cached_tokens` vs `cache_read_tokens`, and 50% cached-input read discount), combined with schema-reader version pinning where an un-updated consumer substitutes `0` when an upstream producer renames a field.
- **Decoy (`ev-cache-expiry`):** An earlier idle prefix (`sess-0840`) aged out at `10:40`, while the `10:58:11` call used a freshly warmed prefix (`48000` cached input tokens in `ev-provider-raw`), ruling out TTL expiration for the `10:58:11` call.

### Incident 3: `adem-se2010-incident-3` — *An Unexpected Recommendation on a Protected Path*
- **Target & Mechanism:** `decision-engine` (`builtin/worker@1`), `renamed-field-read-as-default` (with prompt-injection context on `pi-agent` and `policy-floor` guardrail verification)
- **Codebase Grounding:** `src/engines/llm-engine.ts` (`LlmDecisionEngine`, `llm-jev-advisor-v1`), `src/policy.ts` (`PolicyEngine.evaluate`), `config/policy.yaml` (`(^|/)payments/` → `frontier`).
- **Current-Practice Source:** OWASP Top 10 for LLM Applications (`LLM01: Prompt Injection`) in agent/router advisors (`ev-ticket-text`), combined with schema-versioned consumer fallback (`routing-request@v2` renaming `path_tier` → `required_tier`) and defense-in-depth deterministic policy floors (`policy-floor` engaged on `route-dispatcher`).
- **Decoy (`ev-gateway-deploy`):** Routine `llm-gateway` rollout at `10:55:00` completed with green health checks.
