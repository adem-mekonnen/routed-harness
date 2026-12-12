# The Routed Harness: Pi Model Router

A cache-aware, policy-guarded model router for the Pi coding agent. This plugin routes requests between a frontier model (Gemini 4 Hydrogen) and an economy model (Nemotron 3 Ultra) based on session signals, while enforcing strict cost ceilings and security floors.

## Installation & Setup

**Pi Version:** `@earendil-works/pi-coding-agent` v1.2.3
**Harbor Version:** Harbor 0.28.0 (using the built-in `pi` adapter)

1. Install dependencies and build the plugin:
```bash
npm install
npm run build
```


1. Set up your environment variables (do not commit these):

bash




```
export GEMINI_API_KEY="your-google-key"
export OPENROUTER_API_KEY="your-openrouter-key"
```

## The Model Pool
To satisfy the 3x price gap requirement while maintaining a $0 actual spend, we use:


- **Configuration A (Frontier):** Gemini 4 Hydrogen (via Google AI Studio). Reference cost: X.XX/1Minput,X.XX/1Minput,Y.YY / 1M output.
- **Configuration B (Economy):** Nemotron 3 Ultra (via OpenRouter `:free`). Reference cost: $0.00 / 1M input, $0.00 / 1M output.
*(Note: Actual spend on this project was $0.00. Reference spend is calculated using published API pricing rates as of December 2026).*


## Running the Evaluation (Harbor)
To run the router on the held-out SWE-rebench tasks:

bash




```
# Run Baseline A (Pinned Frontier)
./scripts/run-harbor.sh A

# Run Baseline B (Pinned Economy)
./scripts/run-harbor.sh B

# Run Best (Plugin Router Enabled)
./scripts/run-harbor.sh Best
```

The runner reads task IDs from `heldout-ids.txt`.


## Architecture & Policy

- **Policy File:** Located at `config/policy.yaml`. It defines the allowed models, cost ceilings, and strict path floors (`payments/`, `auth/`). Floors are applied *after* the engine's suggestion, ensuring a prompt injection cannot bypass security.
- **Engines:**


1. `rules-engine`: Deterministic heuristics based on failure counts and clean streaks.
2. `llm-engine`: Uses a lightweight model to suggest a tier based on context.
- **Switch Economics:** The router estimates the cost of switching vs. staying. It only switches when the cache is cold (e.g., after compaction or at a fresh sub-task boundary), avoiding the cache-write premium on a warm session.

## Code Attribution
This project was built for the TRP2 Week 1 Final.


- The plugin structure and basic routing loop were inspired by and adapted from `pi-jev-router` (MIT License).
- The two-tier cache-aware estimator, custom policy engine, and sub-task spec generator are original code written for this project.

## Documentation Index

- [POLICY.md](https://policy.md/) - Human-readable rules and path floors.
- [DESIGN.md](https://design.md/) - Deep dive into the engines and cache logic.
- [RESULTS.md](https://results.md/) - A/B/Best performance on held-out tasks.
- [MEMO.md](https://memo.md/) - Executive summary for the VP of Engineering.
- [CLAIMS.md](https://claims.md/) & [KNOWN_GAPS.md](https://known_gaps.md/) - Honest assessment of the router's limits.
