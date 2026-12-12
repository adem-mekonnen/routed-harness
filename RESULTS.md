# Held-out Results

Pass means Harbor reward `>= 1`. All 15 config-task results are represented below; each scored task received reward 0, while three cells failed before producing a trace.

| Task ID | Config | Pass/Fail | Actual Spend ($0.00) | Reference Spend ($) | Cache Hit Rate | Switches |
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

By benchmark Pass/Fail, Best tied A on all five tasks: both configurations failed every task, so no additional success loss is measurable. Operationally, Best did worse on `pyinfra-dev__pyinfra-1679_interface`: Best ended with an `AgentTimeoutError` after 52m 22s, while A completed with reward 0. On `nesquena__hermes-webui-330_interface`, both configurations timed out during environment startup. The other three tasks failed with reward 0 in both configurations.

## Accounting notes

- **Actual Spend** is trace-derived metered spend: Groq usage is calculated at the configured Groq rates; calls to OpenRouter's `:free` model are billed at $0. No provider invoice export was available, so Groq amounts are rate-based estimates rather than reconciled invoices.
- **Reference Spend** prices the same recorded tokens at Config A's frontier rates from `config/pricing.json` ($0.15/1M input, $0.075/1M cache-read, $0.15/1M cache-write, and $0.60/1M output). A missing trace is shown as `-`, not as a zero-cost result.
- Cache hit rate is `cacheReadTokens / (cacheReadTokens + inputTokens)`. B's traces reported zero usage tokens, so their 0.0% is not evidence of cache misses. `-` means no trace was produced.
- Three cells have no trace because environment/agent setup failed. The complete matrix therefore has 15 result records but only 12 trace files.
- The final outcome was 0/5 passed for A, 0/5 for B, and 0/5 for Best.