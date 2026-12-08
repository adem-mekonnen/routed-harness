import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI): void {
  let callIndex = 0;

  pi.on("turn_start", async (event, ctx) => {
    console.error(
      `[PROBE] turn_start turn=${event.turnIndex} model=${ctx.model?.provider}/${ctx.model?.id} thinking=${pi.getThinkingLevel?.()}`
    );
    if (callIndex === 1) {
      pi.setThinkingLevel("high");
      console.error("[PROBE] Called pi.setThinkingLevel('high')");
    } else if (callIndex === 2) {
      const target = ctx.modelRegistry.find("openrouter", "nvidia/nemotron-3.5-lightning:free");
      if (target) {
        await pi.setModel(target);
        console.error("[PROBE] Called pi.setModel('openrouter/nvidia/nemotron-3.5-lightning:free')");
      } else {
        console.error("[PROBE] WARNING: openrouter/nvidia/nemotron-3.5-lightning:free not found in modelRegistry");
      }
    }
  });

  pi.on("before_provider_request", (event) => {
    callIndex += 1;
    const payload = event.payload as { model?: string };
    console.error(`[PROBE] before_provider_request #${callIndex} payload.model=${payload?.model}`);
    return undefined;
  });

  pi.on("message_end", (event) => {
    const msg = event.message as { role?: string; usage?: unknown } | undefined;
    if (msg?.role === "assistant") {
      console.error(`[PROBE] message_end usage=${JSON.stringify(msg.usage)}`);
    }
  });

  pi.on("turn_end", (event) => {
    const msg = (event as { message?: { usage?: unknown; stopReason?: string } }).message;
    console.error(
      `[PROBE] turn_end stopReason=${msg?.stopReason} usage=${JSON.stringify(msg?.usage)}`
    );
  });
}
