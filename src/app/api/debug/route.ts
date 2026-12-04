import Anthropic from "@anthropic-ai/sdk";
import { buildDebugPrompt } from "@/lib/debug-prompt";
import { formatMessages } from "@/lib/format-messages";

const anthropic = new Anthropic();

export async function POST(request: Request) {
  const { messages, agentJson } = await request.json();
  let systemPrompt = buildDebugPrompt();

  if (agentJson) {
    try {
      const parsed = JSON.parse(agentJson);
      const nodes = parsed.Specification?.dataPipeline?.pipelineNodes || [];
      const nodeList = nodes.map((n: { code: string; type: string; metadata?: { name?: string } }) =>
        `${n.type}: ${n.metadata?.name || n.code} (${n.code})`
      ).join("\n");
      systemPrompt += `\n\n## Current Agent Being Debugged\nName: ${parsed.Name}\nCode: ${parsed.WorkflowCode}\nNodes:\n${nodeList}\n\nFull JSON is available — the user may reference specific nodes by name or code. When they describe an issue, relate it to the specific nodes in this workflow.`;
    } catch { /* skip */ }
  }

  const formattedMessages = formatMessages(messages);

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        const stream = anthropic.messages.stream({
          model: "claude-haiku-4-5",
          max_tokens: 4000,
          system: systemPrompt,
          messages: formattedMessages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" },
  });
}
