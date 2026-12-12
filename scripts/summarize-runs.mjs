import fs from "node:fs";
import path from "node:path";

function findTrialResultJsons(dir, found = []) {
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name === "result.json") found.push(full);
    else if (entry.isDirectory()) findTrialResultJsons(full, found);
  }
  return found;
}

function extractPassedAndDuration(resultFiles, taskId) {
  const candidates = [];
  for (const file of resultFiles) {
    const res = JSON.parse(fs.readFileSync(file, "utf8"));
    if (res.verifier_result || res.exception_info !== undefined) {
      const reward = res.verifier_result?.rewards?.reward;
      const hasErr = res.exception_info !== null && res.exception_info !== undefined;

      const startIso = res.agent_execution?.started_at || res.started_at;
      const finishIso = res.agent_execution?.finished_at || res.finished_at;
      const parsedStart = startIso ? Date.parse(startIso) : NaN;
      const parsedFinish = finishIso ? Date.parse(finishIso) : NaN;
      const fileMtime = fs.statSync(file).mtimeMs;

      let dur =
        typeof res.duration_sec === "number" && Number.isFinite(res.duration_sec)
          ? res.duration_sec
          : null;
      if (dur === null && Number.isFinite(parsedStart) && Number.isFinite(parsedFinish)) {
        dur = Math.max(0, (parsedFinish - parsedStart) / 1000);
      }

      const sortTs = Number.isFinite(parsedFinish)
        ? parsedFinish
        : Number.isFinite(parsedStart)
          ? parsedStart
          : fileMtime;

      const validReward = typeof reward === "number" && Number.isFinite(reward);
      if (hasErr) {
        candidates.push({ passed: false, dur, resultFile: file, sortTs });
      } else if (!validReward) {
        console.error(`[WARN] ${taskId}: invalid/missing numeric reward (${JSON.stringify(reward)}) in ${file} -> marked unknown`);
        candidates.push({ passed: null, dur, resultFile: file, sortTs });
      } else {
        candidates.push({ passed: reward >= 1, dur, resultFile: file, sortTs });
      }
    }
  }
  if (candidates.length === 0) return { passed: null, dur: null, resultFile: null };
  if (candidates.length > 1) {
    candidates.sort((a, b) => b.sortTs - a.sortTs);
    console.error(`[INFO] ${taskId}: ${candidates.length} trials found; selected newest ${candidates[0].resultFile}`);
  }
  return candidates[0];
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

const configs = ["A", "B", "Best"];
const idsFile = fs.existsSync("heldout-ids.txt") ? "heldout-ids.txt" : "HELDOUT.md";
const heldoutIds = fs
  .readFileSync(idsFile, "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));

console.log(
  "| Config | Passed / Total (Unknown) | Cost / Passed (Total) | Cached In / Passed | Uncached+Write / Passed | Output / Passed | Cache Hit [read/(read+in)] | Median Call Latency (ms) | Mean Wall Time (s) | Switches |"
);
console.log("| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |");

for (const cfg of configs) {
  let passed = 0;
  let unknown = 0;
  let durCount = 0;
  let totalCost = 0;
  let totalCachedCost = 0;
  let totalUncachedCost = 0;
  let totalOutputCost = 0;
  let totalRead = 0;
  let totalUncached = 0;
  let totalSwitches = 0;
  let totalWallSec = 0;
  let hasUnpriced = false;
  const latencies = [];

  for (const id of heldoutIds) {
    const files = findTrialResultJsons(path.join("runs", cfg, id));
    const parsed = extractPassedAndDuration(files, id);

    if (parsed.passed === null) {
      unknown += 1;
    } else {
      if (parsed.passed === true) passed += 1;
      if (typeof parsed.dur === "number" && Number.isFinite(parsed.dur)) {
        totalWallSec += parsed.dur;
        durCount += 1;
      }
    }

    const tracePath = path.join("traces", cfg, `${id}.jsonl`);
    if (fs.existsSync(tracePath)) {
      const lines = fs.readFileSync(tracePath, "utf8").trim().split("\n").filter(Boolean);
      const updatedLines = [];
      for (const line of lines) {
        const rec = JSON.parse(line);
        rec.taskOutcome = parsed.passed === null ? "unknown" : parsed.passed ? "passed" : "failed";
        if (parsed.resultFile) rec.harborResultPath = parsed.resultFile;
        updatedLines.push(JSON.stringify(rec));

        if (rec.switchedModel) totalSwitches += 1;
        if (rec.actualUsage) {
          if (rec.actualUsage.pricingStatus === "UNPRICED") hasUnpriced = true;
          totalCost += rec.actualUsage.costUsd || 0;
          totalCachedCost += rec.actualUsage.cachedInputCostUsd || 0;
          totalUncachedCost += rec.actualUsage.uncachedInputCostUsd || 0;
          totalOutputCost += rec.actualUsage.outputCostUsd || 0;
          totalRead += rec.actualUsage.cacheReadTokens || 0;
          totalUncached += rec.actualUsage.inputTokens || 0;
          if (Array.isArray(rec.actualUsage.callLatenciesMs)) {
            latencies.push(...rec.actualUsage.callLatenciesMs);
          } else if (rec.actualUsage.latencyMs) {
            latencies.push(rec.actualUsage.latencyMs);
          }
        }
      }
      fs.writeFileSync(tracePath, updatedLines.join("\n") + (updatedLines.length ? "\n" : ""), "utf8");
    }
  }

  const medianLat = median(latencies).toFixed(0);
  const hitDenom = totalRead + totalUncached;
  const cacheHit = hitDenom > 0 ? ((totalRead / hitDenom) * 100).toFixed(1) : "0.0";
  const fmtPerPass = (val) => {
    if (passed <= 0) return "N/A";
    const amt = `$${(val / passed).toFixed(3)}`;
    return hasUnpriced ? `INCOMPLETE (known=${amt})` : amt;
  };
  const meanWall = durCount > 0 ? (totalWallSec / durCount).toFixed(1) : "N/A";
  const passCell = unknown > 0 ? `${passed}/${heldoutIds.length} (${unknown} unk)` : `${passed}/${heldoutIds.length}`;

  console.log(
    `| ${cfg} | ${passCell} | ${fmtPerPass(totalCost)} | ${fmtPerPass(totalCachedCost)} | ${fmtPerPass(totalUncachedCost)} | ${fmtPerPass(totalOutputCost)} | ${cacheHit}% | ${medianLat} | ${meanWall} | ${totalSwitches} |`
  );
}