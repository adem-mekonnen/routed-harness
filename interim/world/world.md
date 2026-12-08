# Copperline Agent Platform (Sim Hours)

## Engineers and Work
Copperline is a 220-engineer payments company in Toronto. Engineers use Pi (the `@earendil-works/pi-coding-agent`) in terminal loops to fix bugs, write tests, and refactor code. They often work on sensitive paths like `src/payments/` and `src/auth/`.

## The Plugin
The Tooling Team built `copperline-routed-harness`. 
- **Policy:** Enforces a hard floor for `payments/` and `auth/` (must use `frontier` tier). 
- **Engines:** Uses a deterministic `RulesEngine` (no LLM, reads `consecutiveFailures` and `isError`) and an optional `LlmDecisionEngine`.
- **Cost Estimator:** Blocks switching if the prompt cache is warm and the amortized cost isn't met.
- **Commands:** `/route` shows the last 5 decisions, `/route off` pins to a single model.
- **Traces:** JSONL logs written to `traces/Best/*.jsonl`.

## The Model Pool & Providers
We use two providers (observed in our probes this week):
1. **Groq (`openai/gpt-oss-120b`)**: Frontier tier. Input $0.15 / Output $0.60 per 1M. Prompt caching is automatic (50% discount on cache hits, 2-hour TTL). We observed in our probes that short commands often result in `cacheRead: 0`.
2. **OpenRouter (`nvidia/nemotron-3.5-lightning:free`)**: Economy tier. Input $0 / Output $0. Free tier is strictly limited to **50 requests/day** (observed via our `curl` output).

## Observability & Ownership
- **Dashboards:** The "Cost Dashboard" reads the JSONL traces.
- **On-Call:** Platform Team is paged for gateway/provider outages. Tooling Team is paged if `/route` fails or traces stop writing.