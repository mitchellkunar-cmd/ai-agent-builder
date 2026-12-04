import Anthropic from "@anthropic-ai/sdk";
import { formatMessages } from "@/lib/format-messages";

const anthropic = new Anthropic();

export async function POST(request: Request) {
  const { messages, agentContext } = await request.json();

  let systemPrompt = "You are a helpful assistant. Answer questions clearly and concisely. You have knowledge of Oracle Fusion Cloud, ERP, SCM, HCM, and enterprise software, but you can answer any general question.";

  if (agentContext) {
    systemPrompt += `\n\nThe user is currently working on an AIAS workflow agent:\nName: ${agentContext.name}\nCode: ${agentContext.workflowCode}\nDescription: ${agentContext.description}\nStatus: ${agentContext.status}\n${agentContext.nodeCount} nodes, ${agentContext.boCount} BOs\n\nYou can reference this context when answering questions.`;
  }

  const formattedMessages = formatMessages(messages);

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        const stream = anthropic.messages.stream({
          model: "claude-sonnet-5",
          max_tokens: 4000,
          // Keep this lightweight assistant fast and predictable: Sonnet 5 turns
          // adaptive thinking on by default, which could consume the 4K budget
          // and truncate the answer. Disable it for a chat helper.
          thinking: { type: "disabled" },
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
