# Copperline Routing Policy

The runtime policy is `config/policy.yaml`; the model catalog and per-token rates are in `config/pricing.json`. The router has three tiers:

| Tier | Configured model | Default effort |
| :--- | :--- | :--- |
| Economy | `openrouter/nvidia/nemotron-3.5-lightning:free` | low |
| Standard | `groq/openai/gpt-oss-20b` | medium |
| Frontier | `groq/openai/gpt-oss-120b` | medium |

## Guardrails

- **Sensitive paths are floored:** any touched path or initial-prompt mention matching `payments/` requires frontier/medium; `auth/` requires frontier/high; and `migrations/` requires at least standard/medium. A floor is applied after engine advice and cannot be lowered by the cost ceiling.
- **Execution signals step up:** two consecutive Bash tool errors, three edits to the same region, or three turns without progress force at least frontier. Three consecutive failures select high effort; otherwise the forced effort is at least medium.
- **Spend ceiling:** at or above $2.00 per task, route to economy/low unless a matching sensitive-path floor takes precedence.
- **Latency:** when the previous call exceeds 8,000 ms, high effort is capped at medium, but never below a matched path floor.
- **Step down:** a clean recognized test run or compaction may move an unprotected task to standard/low. Sensitive floors prevent step-down.
- **Cache-aware switching:** warm-cache upgrades are blocked unless a signal forces them. A warm-cache downgrade is blocked when the configured three expected remaining turns do not amortize the cache-write cost.
- **Exploration:** the rules engine favors economy/low during the first two turns when the feature score is below the standard threshold. The configured weights and score thresholds live in `config/weights.json`.

`/route` displays recent decisions and the cost receipt. `/route off` pins the interactive session to the frontier model by default; `/route off <provider/model>` selects another registered model. This `pinned_override` mode still enforces sensitive-path floors. `/route on` restores adaptive mode. The A/B Harbor benchmark profiles intentionally use `baseline_pinned` and do not exercise adaptive policy; A pins frontier and B pins economy.