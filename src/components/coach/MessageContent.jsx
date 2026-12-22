import ReactMarkdown from "react-markdown";
import remarkLineBreaks from "@/components/coach/remarkLineBreaks";
import { cn } from "@/lib/utils";

// The coach writes WhatsApp-style bold with single asterisks; markdown needs doubles.
const normalize = (text) => String(text || "").replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1**$2**");

const isDivider = (line) => /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes("-");

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

/** Markdown split around pipe tables, which are rendered as real tables below. */
function toBlocks(text) {
  const lines = text.split("\n");
  const blocks = [];
  let buffer = [];

  const flush = () => {
    const value = buffer.join("\n").trim();
    if (value) blocks.push({ type: "markdown", value });
    buffer = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const next = lines[index + 1] || "";

    if (line.includes("|") && isDivider(next)) {
      flush();
      const header = splitRow(line);
      const rows = [];
      index += 2;
      while (index < lines.length && lines[index].includes("|") && lines[index].trim()) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      index -= 1;
      blocks.push({ type: "table", header, rows });
      continue;
    }

    buffer.push(line);
  }

  flush();
  return blocks;
}

function Heading({ children }) {
  return (
    <p className="mb-1.5 mt-3 font-heading text-[13.5px] font-semibold text-foreground first:mt-0">{children}</p>
  );
}

const MARKDOWN = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  // A soft line break gets a small gap, so each emoji-labeled line stands on its own.
  br: () => <span aria-hidden="true" className="block h-1.5" />,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>,
  li: ({ children }) => <li className="leading-[1.65]">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11.5px] text-foreground">{children}</code>
  ),
  pre: ({ children }) => (
    <pre className="mb-2 overflow-x-auto rounded-xl bg-secondary p-3 font-mono text-[11.5px] text-foreground last:mb-0">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-2 border-l-2 border-primary/40 pl-3 text-muted-foreground last:mb-0">{children}</blockquote>
  ),
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  hr: () => <hr className="my-3 border-border/60" />,
};

function Table({ header, rows }) {
  return (
    <div className="my-2 overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-[12px]">
        <thead>
          <tr className="bg-secondary">
            {header.map((cell, index) => (
              <th
                key={index}
                className="whitespace-nowrap border-b border-border px-2.5 py-1.5 text-left font-heading font-semibold text-foreground"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-border/40 last:border-b-0">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="px-2.5 py-1.5 align-top text-muted-foreground">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MessageContent({ content, className }) {
  const blocks = toBlocks(normalize(content));

  return (
    <div className={cn("break-words text-[13.5px] leading-[1.7]", className)}>
      {blocks.map((block, index) =>
        block.type === "table" ? (
          <Table key={index} header={block.header} rows={block.rows} />
        ) : (
          <ReactMarkdown key={index} components={MARKDOWN} remarkPlugins={[remarkLineBreaks]}>
            {block.value}
          </ReactMarkdown>
        ),
      )}
    </div>
  );
}