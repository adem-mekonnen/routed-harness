# To: Copperline VP
# From: Engineering
# Subject: Held-out router evaluation

**Recommendation: No—do not claim that the router saved money without sacrificing task success.** All three configurations passed 0 of 5 held-out tasks. Best showed lower trace-priced spend than the frontier reference on its four trace-bearing tasks, but it did not produce a successful task, and the fifth task timed out before agent execution. These results do not demonstrate a useful quality-preserving saving.

The captured Best traces report $0.003050 of routed cost; pricing the same observed tokens at Config A's frontier rates gives a $0.006418 reference. The OpenRouter `:free` calls account for $0.000524 of that trace-priced amount, while their billed-tier spend is $0. The remaining Groq amount is calculated from configured rates, not reconciled against an invoice. A and B also had no passing tasks; B's apparent $0 spend reflects zero usage tokens in its traces and does not establish a successful free run.

The evaluation was also constrained by repeated provider 429s, an agent timeout, two environment-start timeouts, and a Node.js download failure. Retries waited 60 seconds once for detected 429s, but several rate limits persisted. Three of the 15 matrix cells produced no trace. See `RESULTS.md` and `FAILURES.md` for the per-cell evidence.

For an engineer, `/route` reports the active routing mode and model, the five latest decisions, each selected model/effort and policy rule, the estimated stay-versus-switch costs, and any captured actual usage. Its receipt summarizes model mix, switches, cache-hit rate, routed cost, and the Config A frontier-price estimate for the observed tokens. `/route off` pins the current session to the frontier model by default; `/route off <provider/model>` pins an explicitly selected registered model. Sensitive-path floors remain enforced in this interactive override mode. Use `/route on` to resume adaptive routing.

**Next step:** stabilize provider quotas and task-image setup, then rerun the held-out matrix with reliable billing exports before making a rollout or savings claim. With only five tasks per configuration and no successful tasks, this run is diagnostic—not a basis for a production decision.