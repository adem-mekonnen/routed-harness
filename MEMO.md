# To: Copperline VP
# From: Engineering
# Subject: Held-out router evaluation

**Recommendation: No. We cannot conclude that routing saved money without sacrificing task success.** A, B, and Best each passed 0 of 5 held-out tasks. Best's trace-rate-priced usage was below the Config A frontier-price estimate, but none of its tasks succeeded; that is not evidence of quality-preserving savings. The observed task failures, infrastructure errors, and provider limits prevent a production recommendation.

Across Best's four trace-bearing tasks (18 usage records), rate-calculated spend was $0.003050 versus $0.006418 when the same observed tokens are priced at Config A frontier rates. About $0.000524 of the Best trace total comes from the OpenRouter `:free` model's configured published reference price; that endpoint's billed-tier spend is $0 when served as free. Groq spend is also estimated from configured rates, not provider invoices. See `RESULTS.md` for the separate spend columns and accounting assumptions. Three of the 15 task/config cells produced no trace.

The evaluation hit repeated Groq/OpenRouter 429s, an agent timeout, environment-start timeouts, a Node.js download failure, and a Harbor API DNS failure. The runner waited 60 seconds and retried detected 429s once, but rate limits persisted. With n=5 per configuration and no successful tasks, these results are diagnostic only.

For engineers, `/route` shows the active mode and model, up to five recent decisions, chosen model/effort and policy rule, estimated stay-versus-switch costs, and actual usage when captured. Its receipt summarizes the model mix, decision and switch counts, cache-hit rate, rate-calculated routed cost, and a Config A frontier-price estimate for observed tokens.

To disable adaptive routing in an interactive session, use **`/route off`**; this pins the session to the configured frontier model. **`/route off <provider/model>`** pins another registered model. Sensitive-path floors remain active in this override mode. Use **`/route on`** to resume adaptive routing.

**Next step:** stabilize provider quotas and task-image setup, then rerun the held-out matrix with reliable billing exports and repeated trials before making a rollout or savings claim.
