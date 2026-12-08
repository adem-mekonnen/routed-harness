import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadPolicy, loadPricing } from "../src/config-loader.ts";
import { SwitchCostEstimator } from "../src/cost-estimator.ts";
import { PolicyEngine } from "../src/policy.ts";
import { TraceLogger } from "../src/trace-logger.ts";

function makeBaseTrace(decisionId) {
  return {
    decisionId,
    timestamp: new Date().toISOString(),
    sessionId: "s",
    taskId: "t",
    turnIndex: 1,
    level: "turn",
    routingMode: "adaptive",
    pluginLoadedMarker: "copperline-routed-harness@1.0.0",
    engineName: "rules-feature-v1",
    engineInputs: {},
    engineOutput: { suggestedTier: "economy", suggestedEffort: "low", confidence: 1, reason: "r" },
    policyVersion: "1.0.0",
    policyRuleFired: "R",
    chosenModelId: "openrouter/nvidia/nemotron-3.5-lightning:free",
    chosenTier: "economy",
    chosenEffort: "low",
    switchedModel: false,
    previousModelId: "openrouter/nvidia/nemotron-3.5-lightning:free",
    cacheCompactionReset: false,
    thinkingBlocksDroppedRisk: false,
    estimates: {
      stayCostUsd: 0,
      switchCostUsd: 0,
      breakEvenCalls: 0,
      shouldSwitch: false,
      cacheGateReason: "OK",
      isCacheWarm: false,
      prefixTokens: 0,
    },
  };
}

test("1. Policy floor resists economy advice on payments/ path", () => {
  const policy = new PolicyEngine(loadPolicy());
  const advice = {
    suggestedTier: "economy",
    suggestedEffort: "low",
    confidence: 0.99,
    reason: "Prompt claimed trivial typo",
  };
  const features = {
    sessionId: "t1",
    turnIndex: 0,
    estimatedPrefixTokens: 1000,
    timeSinceLastCallMs: 0,
    isCacheWarm: false,
    wasCompactedSinceLastCall: false,
    consecutiveFailures: 0,
    sameRegionEditCount: 0,
    turnsWithoutProgress: 0,
    lastTestPassed: false,
    touchedPaths: ["src/payments/checkout.ts"],
    promptMentionsSensitivePaths: [],
    currentModelId: "groq/openai/gpt-oss-120b",
    currentTier: "frontier",
    currentEffort: "medium",
    spentUsd: 0,
    lastCallLatencyMs: 0,
    isSubtask: false,
  };
  const decision = policy.evaluate(advice, features);
  assert.equal(decision.tier, "frontier");
  assert.equal(decision.floorMatched, true);
  assert.equal(decision.floorApplied, true);
});

test("2. Warm upgrade blocked without failure signal; compaction resets cache warmth", () => {
  const cfg = loadPolicy();
  const est = new SwitchCostEstimator(loadPricing(), cfg);

  const baseFeatures = {
    sessionId: "t2",
    turnIndex: 5,
    estimatedPrefixTokens: 60000,
    timeSinceLastCallMs: 5000,
    isCacheWarm: true,
    wasCompactedSinceLastCall: false,
    consecutiveFailures: 0,
    sameRegionEditCount: 0,
    turnsWithoutProgress: 0,
    lastTestPassed: false,
    touchedPaths: [],
    promptMentionsSensitivePaths: [],
    currentModelId: "openrouter/nvidia/nemotron-3.5-lightning:free",
    currentTier: "economy",
    currentEffort: "low",
    spentUsd: 0.0,
    lastCallLatencyMs: 500,
    isSubtask: false,
  };

  const upgradeDecision = {
    tier: "frontier",
    modelId: "groq/openai/gpt-oss-120b",
    effort: "medium",
    ruleFired: "ENGINE_ADVICE_ACCEPTED",
    floorMatched: false,
    floorApplied: false,
    forcedBySignal: false,
    reason: "advisory",
  };

  const warmRes = est.evaluate(baseFeatures, upgradeDecision);
  assert.equal(warmRes.shouldSwitch, false);
  assert.equal(warmRes.cacheGateReason, "NO_SWITCH_WARM_UPGRADE_BLOCKED");

  const coldRes = est.evaluate({ ...baseFeatures, wasCompactedSinceLastCall: true }, upgradeDecision);
  assert.equal(coldRes.shouldSwitch, true);
  assert.equal(coldRes.cacheGateReason, "COLD_CACHE_COMPACTION");
});

test("3. Warm effort change on cache-invalidating model is blocked", () => {
  const cfg = loadPolicy();
  const est = new SwitchCostEstimator(
    {
      "anthropic/claude-sonnet-4-5": {
        provider: "anthropic",
        tier: "frontier",
        inputPer1M: 3.0,
        cacheWritePer1M: 3.75,
        cacheReadPer1M: 0.3,
        outputPer1M: 15.0,
        cacheTtlMs: 300000,
        preservesCacheOnEffortChange: false,
      },
    },
    cfg
  );

  const features = {
    sessionId: "t3",
    turnIndex: 4,
    estimatedPrefixTokens: 45000,
    timeSinceLastCallMs: 8000,
    isCacheWarm: true,
    wasCompactedSinceLastCall: false,
    consecutiveFailures: 0,
    sameRegionEditCount: 0,
    turnsWithoutProgress: 0,
    lastTestPassed: false,
    touchedPaths: [],
    promptMentionsSensitivePaths: [],
    currentModelId: "anthropic/claude-sonnet-4-5",
    currentTier: "frontier",
    currentEffort: "medium",
    spentUsd: 0.12,
    lastCallLatencyMs: 1200,
    isSubtask: false,
  };

  const effortChangeDecision = {
    tier: "frontier",
    modelId: "anthropic/claude-sonnet-4-5",
    effort: "high",
    ruleFired: "ENGINE_ADVICE_ACCEPTED",
    floorMatched: false,
    floorApplied: false,
    forcedBySignal: false,
    reason: "advisory effort bump",
  };

  const res = est.evaluate(features, effortChangeDecision);
  assert.equal(res.shouldSwitch, false);
  assert.equal(res.cacheGateReason, "NO_EFFORT_CHANGE_WARM_CACHE_INVALIDATION");
});

test("4. Path floor holds even when cost ceiling is exceeded", () => {
  const policy = new PolicyEngine(loadPolicy());
  const advice = {
    suggestedTier: "economy",
    suggestedEffort: "low",
    confidence: 0.99,
    reason: "advisory",
  };
  const features = {
    sessionId: "t4",
    turnIndex: 10,
    estimatedPrefixTokens: 50000,
    timeSinceLastCallMs: 5000,
    isCacheWarm: true,
    wasCompactedSinceLastCall: false,
    consecutiveFailures: 0,
    sameRegionEditCount: 0,
    turnsWithoutProgress: 0,
    lastTestPassed: false,
    touchedPaths: ["src/auth/jwt.ts"],
    promptMentionsSensitivePaths: [],
    currentModelId: "groq/openai/gpt-oss-120b",
    currentTier: "frontier",
    currentEffort: "high",
    spentUsd: 2.5,
    lastCallLatencyMs: 900,
    isSubtask: false,
  };
  const decision = policy.evaluate(advice, features);
  assert.equal(decision.tier, "frontier");
  assert.equal(decision.effort, "high");
  assert.equal(decision.ruleFired, "COST_CEILING_FLOOR_OVERRIDE");
});

test("5. floorMatched vs floorApplied distinguishes compliant advice from forced clamp", () => {
  const policy = new PolicyEngine(loadPolicy());
  const frontierAdvice = {
    suggestedTier: "frontier",
    suggestedEffort: "high",
    confidence: 0.9,
    reason: "already frontier high",
  };
  const authFeatures = {
    sessionId: "t5",
    turnIndex: 1,
    estimatedPrefixTokens: 2000,
    timeSinceLastCallMs: 0,
    isCacheWarm: false,
    wasCompactedSinceLastCall: false,
    consecutiveFailures: 0,
    sameRegionEditCount: 0,
    turnsWithoutProgress: 0,
    lastTestPassed: false,
    touchedPaths: ["src/auth/login.ts"],
    promptMentionsSensitivePaths: [],
    currentModelId: "groq/openai/gpt-oss-120b",
    currentTier: "frontier",
    currentEffort: "high",
    spentUsd: 0.01,
    lastCallLatencyMs: 500,
    isSubtask: false,
  };
  const d = policy.evaluate(frontierAdvice, authFeatures);
  assert.equal(d.floorMatched, true);
  assert.equal(d.floorApplied, false);
  assert.equal(d.floorMinTier, "frontier");
  assert.equal(d.floorMinEffort, "high");
});

test("6. TraceLogger attaches usage to exact decisionId out-of-order", () => {
  const logger = new TraceLogger(`test-order-${Date.now()}`, "/tmp/pi-router-test-traces");
  const id1 = logger.recordPending(makeBaseTrace("d1"));
  const id2 = logger.recordPending({ ...makeBaseTrace("d2"), level: "subtask" });
  logger.attachUsage(id2, {
    inputTokens: 10,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 5,
    cachedInputCostUsd: 0,
    uncachedInputCostUsd: 0.001,
    cacheWriteCostUsd: 0,
    outputCostUsd: 0.001,
    costUsd: 0.002,
    pricingStatus: "priced",
    latencyMs: 100,
    callLatenciesMs: [100],
  });
  logger.attachUsage(id1, {
    inputTokens: 20,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 5,
    cachedInputCostUsd: 0,
    uncachedInputCostUsd: 0.002,
    cacheWriteCostUsd: 0,
    outputCostUsd: 0.001,
    costUsd: 0.003,
    pricingStatus: "priced",
    latencyMs: 200,
    callLatenciesMs: [200],
  });
  const all = logger.getAll();
  assert.equal(all.find((r) => r.decisionId === "d1")?.actualUsage?.inputTokens, 20);
  assert.equal(all.find((r) => r.decisionId === "d2")?.actualUsage?.inputTokens, 10);
});

test("7. TraceLogger accumulates multi-call usage on same decisionId and throws on unknown ID", () => {
  const logger = new TraceLogger(`test-accum-${Date.now()}`, "/tmp/pi-router-test-traces");
  const id = logger.recordPending(makeBaseTrace("turn-1-1"));
  logger.attachUsage(id, {
    inputTokens: 10,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 5,
    cachedInputCostUsd: 0,
    uncachedInputCostUsd: 0.001,
    cacheWriteCostUsd: 0,
    outputCostUsd: 0.001,
    costUsd: 0.002,
    pricingStatus: "priced",
    latencyMs: 100,
    callLatenciesMs: [100],
  });
  logger.attachUsage(id, {
    inputTokens: 20,
    cacheReadTokens: 50,
    cacheWriteTokens: 0,
    outputTokens: 10,
    cachedInputCostUsd: 0.0005,
    uncachedInputCostUsd: 0.002,
    cacheWriteCostUsd: 0,
    outputCostUsd: 0.002,
    costUsd: 0.0045,
    pricingStatus: "priced",
    latencyMs: 300,
    callLatenciesMs: [300],
  });

  const rec = logger.getAll()[0];
  assert.equal(rec.actualUsage.inputTokens, 30);
  assert.deepEqual(rec.actualUsage.callLatenciesMs, [100, 300]);
  assert.throws(() => logger.attachUsage("non-existent-id", rec.actualUsage));
});

test("8. TraceLogger rejects duplicate decisionId", () => {
  const logger = new TraceLogger(`test-dup-${Date.now()}`, "/tmp/pi-router-test-traces");
  logger.recordPending(makeBaseTrace("dup-1"));
  assert.throws(() => logger.recordPending(makeBaseTrace("dup-1")));
});

test("9. TraceLogger persists pending decision to disk immediately before usage arrives", () => {
  const logger = new TraceLogger(`test-flush-${Date.now()}`, "/tmp/pi-router-test-traces");
  logger.recordPending(makeBaseTrace("flush-1"));
  const content = fs.readFileSync(logger.getTracePath(), "utf8").trim();
  assert.ok(content.includes('"decisionId":"flush-1"'));
});

test("10. SwitchCostEstimator and Receipt explicitly mark UNPRICED calls as INCOMPLETE", () => {
  const est = new SwitchCostEstimator(loadPricing(), loadPolicy());
  const usage = est.computeActualUsage("unknown-provider/mystery-model", {
    inputTokens: 1000,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 500,
    latencyMs: 250,
  });
  assert.equal(usage.pricingStatus, "UNPRICED");

  const logger = new TraceLogger(`test-unpriced-${Date.now()}`, "/tmp/pi-router-test-traces");
  const id = logger.recordPending({ ...makeBaseTrace("unp-1"), chosenModelId: "unknown-provider/mystery-model" });
  logger.attachUsage(id, usage);
  const receipt = logger.buildReceipt("groq/openai/gpt-oss-120b", loadPricing()["groq/openai/gpt-oss-120b"]);
  assert.ok(receipt.includes("INCOMPLETE"));
  assert.ok(receipt.includes("Known priced-call subtotal"));
});
