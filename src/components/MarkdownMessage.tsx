"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="text-[14px] font-semibold text-text-primary mt-4 mb-1">{children}</h1>,
        h2: ({ children }) => <h2 className="text-[13px] font-semibold text-text-primary mt-3 mb-1">{children}</h2>,
        h3: ({ children }) => <h3 className="text-[13px] font-medium text-text-primary mt-2 mb-1">{children}</h3>,
        p: ({ children }) => <p className="my-1.5 text-[13px] leading-[1.65]">{children}</p>,
        ul: ({ children }) => <ul className="list-disc ml-4 my-1.5 space-y-0.5 text-[13px]">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal ml-4 my-1.5 space-y-0.5 text-[13px]">{children}</ol>,
        li: ({ children }) => <li className="leading-[1.65]">{children}</li>,
        strong: ({ children }) => <strong className="font-semibold text-text-primary">{children}</strong>,
        em: ({ children }) => <em className="text-text-muted">{children}</em>,
        code: ({ children, className }) => {
          if (className?.includes("language-")) {
            return <code className="block bg-surface-900 border border-border rounded-[var(--radius-md)] p-3 my-2 text-[11px] font-mono text-text-secondary overflow-x-auto whitespace-pre leading-relaxed">{children}</code>;
          }
          return <code className="font-mono text-[12px] text-accent bg-accent-subtle px-1 py-[1px] rounded-[var(--radius-sm)]">{children}</code>;
        },
        pre: ({ children }) => <div className="my-2">{children}</div>,
        a: ({ href, children }) => <a href={href} className="text-accent underline underline-offset-2" target="_blank" rel="noopener noreferrer">{children}</a>,
        blockquote: ({ children }) => <blockquote className="border-l-2 border-border pl-3 my-2 text-text-muted">{children}</blockquote>,
        table: ({ children }) => <div className="overflow-x-auto my-2"><table className="text-[12px] border-collapse w-full">{children}</table></div>,
        th: ({ children }) => <th className="border-b border-border px-3 py-1.5 text-left text-[11px] font-medium text-text-muted uppercase tracking-wider">{children}</th>,
        td: ({ children }) => <td className="border-b border-border-subtle px-3 py-1.5 text-text-secondary">{children}</td>,
        hr: () => <hr className="border-border-subtle my-4" />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
