# Copperline Routing Policy

The runtime policy is configured in `config/policy.yaml`. The three tiers map to:

| Tier | Model | Default effort |
| :--- | :--- | :--- |
| Economy | `openrouter/nvidia/nemotron-3.5-lightning:free` | low |
| Standard | `groq/openai/gpt-oss-20b` | medium |
| Frontier | `groq/openai/gpt-oss-120b` | medium |

The decision engine proposes a tier and effort; `src/policy.ts` applies the guardrails below, in order.

## Path floors

The patterns are case-insensitive regular expressions. The policy checks touched file paths and the initial prompt when it mentions a matching path.

| Path pattern | Minimum tier | Minimum effort |
| :--- | :--- | :--- |
| `payments/` | frontier | medium |
| `auth/` | frontier | high |
| `migrations/` | standard | medium |

A floor raises engine advice as needed. It also takes precedence over the spend ceiling and blocks step-downs. If multiple floors match, the highest required tier and effort apply.

## Limits and progression

- **Spend ceiling:** at or above **$2.00 in session spend**, the policy selects economy/low. If a path floor matched, it instead selects that floor's minimum tier and effort.
- **Latency target:** when the previous provider call took more than **8,000 ms**, a proposed high effort is capped at medium, except where a matched floor requires higher effort.
- **Execution step-up:** any one of these thresholds forces at least frontier: 2 counted Bash failures, 3 edits to the same tracked region, or 3 turns without observed progress. The forced effort is at least medium, and becomes high when the Bash-failure counter is at least 3.
- **Step-down:** only when there is no matched path floor and no forced step-up. A recognized successful test can move a tier above standard to standard/low. Otherwise, compaction can move the decision to standard/low. A clean-test step-down is checked before compaction.

In the adapter, Bash tool errors increment the failure counter; a successful recognized test command resets it. Other successful Bash commands do not reset it. The YAML key `step_up_same_file_edits` is implemented using a region counter: edits are grouped by a 30-line bucket when line information exists, otherwise by a short snippet or the whole file. “Turns without progress” is also adapter-observed, not a semantic understanding of task progress.

`progression.exploratory_turns_max` is set to 2. The rules engine currently implements its early-turn economy preference with a literal `turnIndex < 2`; this field is not read by `PolicyEngine`. That early-turn preference is engine advice and can still be overridden by the policy floors and execution rules.

## Cache-aware switching

`config/policy.yaml` assumes 3 remaining calls when comparing a warm-cache downgrade. A warm upgrade is blocked unless forced, and a downgrade is blocked when its cache-write cost cannot be amortized within those 3 calls. Cold-cache switches are not blocked by those warm-cache gates. A floor or execution step-up forces the switch decision.

`/route` displays recent decisions and the task receipt. `/route off` pins the interactive session to the frontier model by default; `/route off <provider/model>` chooses another registered model. The interactive override continues to enforce path floors. `/route on` restores adaptive routing. The Harbor A/B baseline modes are separate pinned benchmark modes and do not exercise normal adaptive routing.
