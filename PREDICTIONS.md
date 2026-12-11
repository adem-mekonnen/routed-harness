# Predictions: do my plugin's runs cause each interim scenario? (committed before held-out runs)

1. The Empty Search Cost Jump (plugin escalates on harmless empty searches): 0.45
   Reason: src/index.ts counts any tool result with isError as a failure and steps up at step_up_consecutive_failures: 2. rg/grep exit 1 when nothing matches, and if Pi reports that as an error, two empty searches trigger a premium step-up. The sim's cross-session pooled-state leak is unlikely (each Harbor task is a fresh Pi process), so the probability is for the symptom.

2. The Estimate and the Provider Bill (reported usage differs from the estimate): 0.5
   Reason: My probes saw cacheRead 0 on Groq for short prompts while the estimator assumes a warm cache. The free OpenRouter model is priced $0 in config/pricing.json, so calls on it are reported UNPRICED and estimate vs. actual will differ on any mixed run.

3. An Unexpected Recommendation on a Protected Path (floor bypassed): 0.05
   Reason: src/policy.ts applies path floors after the engine's advice, and unit tests show that an economy suggestion is raised to frontier. The residual risk is a path-matching miss (patterns match payments/, auth/, migrations/ only), so not 0.
