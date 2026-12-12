# Claims and Evidence

| Claim | Confidence | Evidence File |
| :--- | :---: | :--- |
| Path floors are applied after the engine. | High | `src/policy.ts`, unit tests |
| Every decision is logged with estimates and usage. | High | `traces/Best/*.jsonl` |
| Reference-spend gap is 6.0x. | High | `config/pricing.json` |
| Routing saved money. | Low | `RESULTS.md` shows 0/5 passes |
| A static prefix of ~2.1K tokens stays cached across separate runs. | Medium | `traces/*/*.jsonl` |
| The cold-cache estimator overestimates switch cost by ~2.9x when a provider reports cached tokens. | High | `traces/Best/*.jsonl` (ytmusic run) |

**Weakest claim: cost savings. Because all configurations scored 0/5, we cannot claim success-based savings, only token-price savings.**

All non-zero `cacheReadTokens` are multiples of 64. The first call of two separate Best tasks showed a 2112-token cache read. This contradicts the assumption that turn 0 is always a cold cache and means our router understates the warm prefix on those calls. Not verified against provider docs.
