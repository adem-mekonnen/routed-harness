# Claims and Evidence

| Claim | Confidence | Evidence File |
| :--- | :---: | :--- |
| Path floors are applied after the engine. | High | `src/policy.ts`, unit tests |
| Every decision is logged with estimates and usage. | High | `traces/Best/*.jsonl` |
| Reference-spend gap is 6.0x. | High | `config/pricing.json` |
| Routing saved money. | Low | `RESULTS.md` shows 0/5 passes |

**Weakest claim: cost savings. Because all configurations scored 0/5, we cannot claim success-based savings, only token-price savings.**
