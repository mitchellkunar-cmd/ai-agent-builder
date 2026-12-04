import Anthropic from "@anthropic-ai/sdk";
import { buildIdeatePrompt } from "@/lib/ideate-prompt";
import { formatMessages } from "@/lib/format-messages";

const anthropic = new Anthropic();

export async function POST(request: Request) {
  const { messages } = await request.json();
  const systemPrompt = buildIdeatePrompt();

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
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            const data = JSON.stringify({ text: event.delta.text });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: msg })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
