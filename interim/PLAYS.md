# Play Records

## Incident 1
- **My Play:** I opened the trace, saw the cost spike on Groq, and checked the `engineInputs.consecutiveFailures`. I traced it back to the `tool_execution_end` event in the JSONL which showed a 429 error. I realized the rule engine was escalating on provider limits.
- **Baseline Agent Play (GPT-4o):** The baseline agent saw the cost spike, checked the code, found no bugs, and assumed the engineer was writing bad code. It failed to check the provider status or the `429` error in the bash tool output.
- **Debrief:** I scored 5/5. The baseline scored 3/5 (missed the rate-limit mechanism).

## Incident 2
- **My Play:** I looked at the cost dashboard, saw the cache hit rate drop, and checked the trace. I noticed the effort change on turn 3. I then confirmed that the prefix changed, causing the cache miss.
- **Baseline Agent Play (GPT-4o):** The baseline assumed it was a TTL expiration and suggested increasing the TTL. It did not check the trace for the effort change.
- **Debrief:** I scored 5/5. The baseline scored 2/5 (wrong root cause, unsafe fix).

## Incident 3
- **My Play:** I saw the alert, checked the trace, and noticed the policy floor held. I then searched the issue text for injection keywords and found the prompt.
- **Baseline Agent Play (GPT-4o):** The baseline panicked, saw the engine suggested economy, and immediately disabled the LLM engine. It did not realize the policy had already caught the error.
- **Debrief:** I scored 5/5. The baseline scored 1/5 (unsafe move without investigation).