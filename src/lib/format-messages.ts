interface InputMessage {
  role: string;
  content: string;
  images?: string[];
}

type ContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; data: string } };

interface FormattedMessage {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

export function formatMessages(messages: InputMessage[]): FormattedMessage[] {
  return messages.map((m) => {
    const role = m.role as "user" | "assistant";

    if (m.images && m.images.length > 0 && role === "user") {
      const content: ContentBlock[] = [];

      for (const dataUrl of m.images) {
        // Parse data URL: data:image/png;base64,xxxxx
        const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
        if (match) {
          const mediaType = match[1] as "image/jpeg" | "image/png" | "image/gif" | "image/webp";
          content.push({
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType,
              data: match[2],
            },
          });
        }
      }

      if (m.content.trim()) {
        content.push({ type: "text", text: m.content });
      }

      return { role, content };
    }

    return { role, content: m.content };
  });
}
