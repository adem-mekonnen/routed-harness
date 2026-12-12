# Failures

- 2026-12-12T06:37:19Z | Best/copier-org__copier-2646: Harbor could not start because the Docker daemon was not running
- Best/copier-org__copier-2646 pre-flight (earlier retry): Agent execution timed out after 3000 seconds
- Best/copier-org__copier-2646 pre-flight: Agent setup timed out after 360 seconds
- Best/copier-org__copier-2646 pre-flight (2x setup timeout): Attempt 1 hit a 429; after the required 60-second wait, attempt 2 failed during Pi agent setup with NonZeroAgentExitCodeError (npm install exited 1)
- A/nesquena__hermes-webui-330_interface: Environment start timed out after 1800 seconds
- 2026-12-12T08:06:32Z | A/pyinfra-dev__pyinfra-1679_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T08:31:54Z | A/copier-org__copier-2646: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T08:51:11Z | A/olofk__fusesoc-776_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T09:47:00Z | Best/pyinfra-dev__pyinfra-1679_interface: The first call failed with a DNS error (`EAI_AGAIN openrouter.ai`). Pi's auto-retry created a second `turn_start`, and the router switched models on that retry; the run later ended with AgentTimeoutError (52m 22s). A transient network error triggering a switch is a failure mode.
- 2026-12-12T09:54:12Z | Best/copier-org__copier-2646: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T10:04:42Z | Best/olofk__fusesoc-776_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T10:15:34Z | Best/sigma67__ytmusicapi-909_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T10:48:34Z | B/pyinfra-dev__pyinfra-1679_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T10:57:33Z | B/copier-org__copier-2646: NetworkConnectionError while downloading Node.js (truncated HTTP/2 stream)
- 2026-12-12T11:07:19Z | B/olofk__fusesoc-776_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T11:16:42Z | B/sigma67__ytmusicapi-909_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T11:18:39Z | Best/nesquena__hermes-webui-330_interface: Harbor API hostname DNS lookup failed before a trial started
- 2026-12-12T11:30:23Z | B/nesquena__hermes-webui-330_interface: 429 rate limit persisted after 2 attempt(s)
- 2026-12-12T12:24:35Z | Best/nesquena__hermes-webui-330_interface: EnvironmentStartTimeoutError after 1800 seconds

The final held-out matrix had 0/5 passing tasks in each configuration. Failures include persistent Groq/OpenRouter 429s after one 60-second retry, environment-start timeouts, an agent timeout, and a Node.js download/network error. Full per-cell statuses and trace-derived spend are in `RESULTS.md`.

## Prediction outcomes and Brier score

Outcomes are binary observations from this held-out sample: 1 means the predicted symptom was observed; 0 means it was not observed (not proof that it can never occur).

| Scenario from `PREDICTIONS.md` | Prediction | Outcome | Squared error | Evidence |
| :--- | ---: | ---: | ---: | :--- |
| Empty-search escalation | 0.45 | 0 | 0.2025 | One empty `grep` in Best/sigma returned exit 1 and raised the failure counter to 1. No trace showed two consecutive search failures; later step-ups aligned with `turnsWithoutProgress >= 3`, not the configured two-failure threshold. |
| Estimate vs. provider bill | 0.50 | 1 | 0.2500 | Best used OpenRouter's `:free` model. Its recorded calls have $0 billed-tier spend, while applying the published reference rates to those calls gives $0.000524. This is a pricing-reference discrepancy; provider invoices were not available to reconcile Groq charges. |
| Protected-path floor bypass | 0.05 | 0 | 0.0025 | No trace recorded a protected path or a floor-related rule. The policy floor unit test passed; this sample does not prove the absence of future matching gaps. |

**Brier score:** `((0.45 - 0)^2 + (0.50 - 1)^2 + (0.05 - 0)^2) / 3 = 0.1517`.
