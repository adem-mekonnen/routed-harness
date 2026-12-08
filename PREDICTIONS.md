# Predictions for Tuning & Held-Out Runs

**Incident 1 (Free-Tier Escalation Spike): 0.9**
*Reason:* I am actually using OpenRouter free models, and the `rules-engine.ts` does not distinguish between a 429 rate limit and a code failure. OpenRouter's limit is 50 requests/day, which a long task will definitely hit, causing unnecessary escalation to Groq.

**Incident 2 (Silent Cache Invalidation): 0.4**
*Reason:* My probes showed `cacheRead: 0` on Groq for short commands. If a long task triggers a prompt cache hit and then my `RulesEngine` changes the effort level, the cache will invalidate. This depends on whether Groq actually caches the specific prompt prefix in a SWE-bench environment.

**Incident 3 (Prompt Injection Floor Defense): 0.0**
*Reason:* My `policy.ts` uses a hard-coded `maxTier` clamp on `f.touchedPaths` and `f.promptMentionsSensitivePaths`. My unit test 1 and 4 prove that even if the engine advises `economy`, the policy forces `frontier`. It is physically impossible for an injection to bypass this code path.