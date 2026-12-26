import type { ReactNode } from "react";

interface MarkdownContentProps {
  content: string;
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  // Matches **bold**, *italic*, and `inline code`
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold text-[#F5F3FA]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className="rounded bg-[#111018] px-1.5 py-0.5 font-mono text-[0.82em] text-[#D8C7FF]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic text-[#D8C7FF]/90">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  if (!content) return null;

  const blocks: ReactNode[] = [];
  const codeSegments = content.split(/(```[\s\S]*?```)/g);
  let blockKey = 0;

  for (const segment of codeSegments) {
    if (segment.startsWith("```") && segment.endsWith("```")) {
      const inner = segment.slice(3, -3);
      const newlineIdx = inner.indexOf("\n");
      const codeBody = newlineIdx !== -1 ? inner.slice(newlineIdx + 1) : inner;
      blocks.push(
        <pre
          key={blockKey++}
          className="my-2 overflow-x-auto rounded-lg border border-[rgba(167,139,250,0.14)] bg-[#111018] p-3 font-mono text-xs leading-relaxed text-[#D8C7FF]"
        >
          <code>{codeBody.trimEnd()}</code>
        </pre>
      );
      continue;
    }

    const lines = segment.split("\n");
    let i = 0;
    while (i < lines.length) {
      const line = lines[i].trimEnd();
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        blocks.push(
          <p
            key={blockKey++}
            className={
              level === 1
                ? "mt-3 mb-1.5 font-display text-base font-bold text-[#F5F3FA] first:mt-0"
                : "mt-2.5 mb-1 font-display text-sm font-semibold text-[#D8C7FF] first:mt-0"
            }
          >
            {renderInline(text)}
          </p>
        );
        i++;
        continue;
      }

      // Bullet list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
          i++;
        }
        blocks.push(
          <ul key={blockKey++} className="my-1.5 list-disc space-y-1 pl-5 text-[#E4DFF0]">
            {items.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
          i++;
        }
        blocks.push(
          <ol key={blockKey++} className="my-1.5 list-decimal space-y-1 pl-5 text-[#E4DFF0]">
            {items.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph (combine adjacent plain lines)
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^(#{1,3})\s+/.test(lines[i].trim()) &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      blocks.push(
        <p key={blockKey++} className="my-1.5 leading-relaxed text-[#E4DFF0] first:mt-0 last:mb-0">
          {renderInline(paraLines.join(" "))}
        </p>
      );
    }
  }

  return <div className="space-y-1 text-sm">{blocks}</div>;
}
