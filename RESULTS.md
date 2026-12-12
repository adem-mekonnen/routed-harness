# Held-out Results

Pass means Harbor reward `>= 1`. All 15 config-task results are represented below; each scored task received reward 0, while three cells failed before producing a trace.

| Task ID | Config | Pass/Fail | Actual Spend ($0.00) | Estimated if pinned to A ($) | Cache Hit Rate | Switches |
| :--- | :---: | :---: | ---: | ---: | ---: | ---: |
| `nesquena__hermes-webui-330_interface` | A | Fail (environment timeout) | $0.000000 | - | - | - |
| `pyinfra-dev__pyinfra-1679_interface` | A | Fail (reward 0) | $0.000429 | $0.000429 | 0.0% | 0 |
| `copier-org__copier-2646` | A | Fail (reward 0) | $0.001932 | $0.001932 | 28.6% | 0 |
| `olofk__fusesoc-776_interface` | A | Fail (reward 0) | $0.000844 | $0.000844 | 0.0% | 0 |
| `sigma67__ytmusicapi-909_interface` | A | Fail (reward 0) | $0.000000 | $0.000000 | 0.0% | 0 |
| `nesquena__hermes-webui-330_interface` | B | Fail (reward 0) | $0.000000 | $0.000000 | 0.0% | 0 |
| `pyinfra-dev__pyinfra-1679_interface` | B | Fail (reward 0) | $0.000000 | $0.000000 | 0.0% | 0 |
| `copier-org__copier-2646` | B | Fail (agent setup/network error) | $0.000000 | - | - | - |
| `olofk__fusesoc-776_interface` | B | Fail (reward 0) | $0.000000 | $0.000000 | 0.0% | 0 |
| `sigma67__ytmusicapi-909_interface` | B | Fail (reward 0) | $0.000000 | $0.000000 | 0.0% | 0 |
| `nesquena__hermes-webui-330_interface` | Best | Fail (environment timeout) | $0.000000 | - | - | - |
| `pyinfra-dev__pyinfra-1679_interface` | Best | Fail (agent timeout; reward 0) | $0.000273 | $0.000546 | 0.0% | 2 |
| `copier-org__copier-2646` | Best | Fail (reward 0) | $0.001088 | $0.002337 | 14.0% | 2 |
| `olofk__fusesoc-776_interface` | Best | Fail (reward 0) | $0.000000 | $0.001474 | 22.1% | 2 |
| `sigma67__ytmusicapi-909_interface` | Best | Fail (reward 0) | $0.001164 | $0.002061 | 54.3% | 2 |

All amounts are shown to six decimal places so sub-cent spend remains visible.

## Best compared with A

By benchmark Pass/Fail, Best tied A on all five tasks: both configurations failed every task, so no additional success loss is measurable. Operationally, Best did worse on `pyinfra-dev__pyinfra-1679_interface`: Best ended with an `AgentTimeoutError` after 52m 22s. Most A and B runs ended after 3 to 19 seconds of agent time due to provider 429 rate limits; these 0/5 results mostly reflect rate limits and infrastructure, not routing quality. On `nesquena__hermes-webui-330_interface`, both configurations timed out during environment startup. The other three tasks failed with reward 0 in both configurations.

## Accounting notes

- **Actual Spend** is trace-derived metered spend: Groq usage is calculated at the configured Groq rates; calls to OpenRouter's `:free` model are billed at $0. No provider invoice export was available, so Groq amounts are rate-based estimates rather than reconciled invoices.
- **Estimated if pinned to A** prices the same recorded tokens at Config A's frontier rates from `config/pricing.json` ($0.15/1M input, $0.075/1M cache-read, $0.15/1M cache-write, and $0.60/1M output). A missing trace is shown as `-`, not as a zero-cost result.
- Cache hit rate is `cacheReadTokens / (cacheReadTokens + inputTokens)`. B's traces reported zero usage tokens, so their 0.0% is not evidence of cache misses. `-` means no trace was produced.
- Three cells have no trace because environment/agent setup failed. The complete matrix therefore has 15 result records but only 12 trace files.
- The final outcome was 0/5 passed for A, 0/5 for B, and 0/5 for Best.

## Totals and required figures (computed from `traces/` and `runs/*/result.json`)

| Config | Tasks passed | Cost per passed task | LLM call/latency entries (labeled usage record) | Median latency per LLM call | Switches |
| :--- | :---: | :--- | ---: | ---: | ---: |
| A | 0 / 5 | n/a (0 passed) | 13 | 925 ms | 0 |
| B | 0 / 5 | n/a (0 passed) | 16 | 276.5 ms | 0 |
| Best | 0 / 5 | n/a (0 passed) | 18 | 1094.5 ms | 8 |

The "LLM call/latency entries" column counts latency entries, not calls proven to return tokens. The trace records show 9 of A's calls, 0 of B's calls, and 14 of Best's calls returned non-zero usage tokens.

Spend split, summed over each configuration's trace-bearing tasks (per-model published reference rates, as logged in the traces' `actualUsage`). With 0 tasks passed there is no cost per passed task, so the total is shown instead:

| Config | Cached input | Uncached input | Cache write | Output | Total |
| :--- | ---: | ---: | ---: | ---: | ---: |
| A | $0.000269 | $0.002428 | $0.000000 | $0.000507 | $0.003204 |
| B | $0.000000 | $0.000000 | $0.000000 | $0.000000 | $0.000000 (B traces reported zero usage tokens) |
| Best | $0.000264 | $0.002418 | $0.000000 | $0.000367 | $0.003049 |

Wall-clock time per task (Harbor `result.json`, whole trial including environment setup / agent execution time only):

| Task | A trial / agent | B trial / agent | Best trial / agent |
| :--- | ---: | ---: | ---: |
| `copier-org__copier-2646` | 654 s / 104 s | 525 s / 525 s | 172 s / 10 s |
| `olofk__fusesoc-776_interface` | 148 s / 7 s | 239 s / 19 s | 189 s / 9 s |
| `pyinfra-dev__pyinfra-1679_interface` | 487 s / 7 s | 186 s / 19 s | 3142 s / 3000 s (agent timeout) |
| `sigma67__ytmusicapi-909_interface` | 154 s / 3 s | 226 s / 19 s | 227 s / 9 s |
| `nesquena__hermes-webui-330_interface` | 13630 s (environment start timeout) | 340 s / 22 s | 2654 s (environment start timeout) |

**Reading these numbers honestly:** most runs ended after 3 to 19 seconds of agent time because the provider returned 429 (see `FAILURES.md`). Those 0/5 results mostly reflect rate limits and infrastructure, not the quality of any routing or model choice. The pyinfra Best run hit a 3000s timeout. The session log shows a model-issued `grep -R "gateway timeout" -n .. | head` command that hung, which is a runaway command, not a routing success.

## Spend column definitions (replaces the single "Reference Spend" definition above)

- **Actual Spend**: billed spend. Groq calls at configured Groq rates; OpenRouter `:free` calls at $0.
- **Per-model reference spend**: each call priced at its own model's published reference rate in `config/pricing.json` (the `costUsd` logged in `traces/`). Best total: $0.003049. A total: $0.003204.
- **Reference Spend** in the per-task table above = the same recorded tokens priced at Config A's frontier rates, i.e. the "estimated if pinned to A" figure. Best total: $0.006418.

| Task (Best) | Per-model reference spend | Estimated at A rates |
| :--- | ---: | ---: |
| `pyinfra-dev__pyinfra-1679_interface` | $0.000273 | $0.000546 |
| `copier-org__copier-2646` | $0.001280 | $0.002337 |
| `olofk__fusesoc-776_interface` | $0.000230 | $0.001474 |
| `sigma67__ytmusicapi-909_interface` | $0.001266 | $0.002061 |

## Finding from the traces (ownership)

All non-zero `cacheReadTokens` values across `traces/*/*.jsonl` are multiples of 64 (1024, 1536, 1792, 2048, 2112), which is consistent with block-based provider caching. On the **first call of two separate Best tasks** (`olofk__fusesoc-776_interface`, `sigma67__ytmusicapi-909_interface`), the economy model reported a cache read of 2112 tokens, although the session had no earlier call. That suggests a static prefix of about 2.1K tokens (probably Pi's system prompt and tool list) stays cached across runs. This was not verified against provider documentation. It means the "cache is cold at turn 0" assumption in the estimator (`COLD_CACHE_SWITCH`, prefix 0) understates the warm prefix on those calls.