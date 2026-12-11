import { describe, expect, it } from "vitest";
import { formatMessages } from "../src/lib/format-messages";

const PNG = "data:image/png;base64,iVBORw0KGgo=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

describe("formatMessages", () => {
  it("passes plain text messages through as strings", () => {
    expect(
      formatMessages([
        { role: "user", content: "Build a PO status checker" },
        { role: "assistant", content: "Here is the JSON." },
      ]),
    ).toEqual([
      { role: "user", content: "Build a PO status checker" },
      { role: "assistant", content: "Here is the JSON." },
    ]);
  });

  it("turns pasted screenshots into base64 image blocks followed by the text", () => {
    expect(formatMessages([{ role: "user", content: "Why won't this save?", images: [PNG, JPEG] }])).toEqual([
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/png", data: "iVBORw0KGgo=" } },
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "/9j/4AAQSkZJRg==" } },
          { type: "text", text: "Why won't this save?" },
        ],
      },
    ]);
  });

  it("skips images that are not base64 data URLs", () => {
    const [message] = formatMessages([
      { role: "user", content: "Two screenshots", images: ["https://example.com/shot.png", PNG] },
    ]);
    expect(message.content).toEqual([
      { type: "image", source: { type: "base64", media_type: "image/png", data: "iVBORw0KGgo=" } },
      { type: "text", text: "Two screenshots" },
    ]);
  });

  it("omits the text block when an image is sent with blank text", () => {
    const [message] = formatMessages([{ role: "user", content: "   ", images: [PNG] }]);
    expect(message.content).toEqual([
      { type: "image", source: { type: "base64", media_type: "image/png", data: "iVBORw0KGgo=" } },
    ]);
  });

  it("ignores images on assistant messages", () => {
    expect(formatMessages([{ role: "assistant", content: "Done.", images: [PNG] }])).toEqual([
      { role: "assistant", content: "Done." },
    ]);
  });
});
