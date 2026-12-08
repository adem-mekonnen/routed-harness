import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { createAgentSession, SessionManager } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

export default function (pi: ExtensionAPI): void {
  pi.registerTool({
    name: "probe_subtask",
    label: "Probe Subtask",
    description: "Verifies createAgentSession, getLastAssistantText, and getSessionStats.",
    parameters: Type.Object({ objective: Type.String() }),
    async execute(_id, params, _signal, _onUpdate, ctx) {
      const { session } = await createAgentSession({
        cwd: ctx.cwd,
        model: ctx.model,
        thinkingLevel: "low",
        sessionManager: SessionManager.inMemory(ctx.cwd),
      });
      try {
        await session.prompt(params.objective);
        const text = session.getLastAssistantText();
        const stats = session.getSessionStats();
        console.error("[PROBE-SUBTASK] text:", text?.slice(0, 120));
        console.error("[PROBE-SUBTASK] stats.tokens:", JSON.stringify(stats?.tokens));
        return { content: [{ type: "text", text: text || "ok" }], details: { stats } };
      } finally {
        session.dispose();
      }
    },
  });
}