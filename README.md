# The Routed Harness: Pi Model Router

A cache-aware, policy-guarded model router for the Pi coding agent. It routes requests between a Groq frontier model and an OpenRouter economy model based on session signals, while enforcing cost ceilings and path floors.

## Installation & Setup

- **Pi:** `@earendil-works/pi-coding-agent` from `@latest`
- **Harbor:** 0.28.0, using the built-in `pi` adapter

Install dependencies and build the plugin:

```bash
npm install
npm run build
```

Set the provider credentials in your environment. Do not commit secrets:

```bash
export GROQ_API_KEY="your-groq-key"
export OPENROUTER_API_KEY="your-openrouter-key"
```

## The Model Pool

- **Configuration A (frontier):** `groq/openai/gpt-oss-120b`
- **Configuration B (economy):** `openrouter/nvidia/nemotron-3.5-lightning:free`
- **Best:** Rules Engine with adaptive routing

Reference pricing and cache behavior are defined in `config/pricing.json`. The evaluation used a 6.0x reference input/output price gap. Provider free-tier availability is not guaranteed and can return HTTP 429 rate limits.

## Running the Evaluation

```bash
# Baseline A: pinned frontier
./scripts/run-harbor.sh A

# Baseline B: pinned economy
./scripts/run-harbor.sh B

# Best: rules-engine adaptive routing
./scripts/run-harbor.sh Best
```

The runner reads held-out task IDs from `heldout-ids.txt`.

## Architecture & Policy

- **Policy:** `config/policy.yaml` defines tiers, ceilings, cache settings, and path floors. It applies floors after engine advice and protects `payments/`, `auth/`, and `migrations/`.
- **rules-engine:** A deterministic linear score based on failures, repeated edits, stagnant turns, prefix size, subtasks, and test state.
- **llm-engine:** An optional advisor available through `PI_ROUTER_ENGINE=llm`.
- **Switch economics:** The estimator compares warm stay cost with cold cache-write cost and applies policy gates before switching.
- **Trace:** Adaptive decisions carry `pluginLoadedMarker: "copperline-routed-harness@1.0.0"`.

## `/route` Controls

Use `/route` to show the active mode, recent decisions, policy rules, switch estimates, actual usage, and task receipt.

```text
/route off
/route off <provider/model>
/route on
```

## Code Attribution

This project was built for the TRP2 Week 1 Final.

*"pi-jev-router (once-per-session routing) was studied as prior art. No code was copied. All code in `src/` is original, built on the Pi extension API."*

## Documentation Index

- [POLICY.md](POLICY.md) - Human-readable rules and path floors.
- [DESIGN.md](DESIGN.md) - Engines, routing levels, cache logic, and `setModel`.
- [RESULTS.md](RESULTS.md) - A/B/Best performance on held-out tasks.
- [FAILURES.md](FAILURES.md) - Run failures and Brier score.
- [MEMO.md](MEMO.md) - Executive summary for the VP of Engineering.
- [CLAIMS.md](CLAIMS.md) - Claim confidence and evidence.
- [KNOWN_GAPS.md](KNOWN_GAPS.md) - Honest assessment of limits.
