import { Fragment, type ReactNode } from "react";

/**
 * Small, safe Markdown renderer for Nish AI answers (no HTML injection: everything becomes React elements).
 * Supports headings, paragraphs, bullet/numbered lists, tables, code blocks, **bold**, *italic* and `code`.
 */
export function Markdown({ text }: { text: string }) {
  return <>{renderBlocks(text)}</>;
}

function renderInline(text: string, keyBase = ""): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (tok.startsWith("**")) out.push(<strong key={k} className="font-semibold text-slate-900">{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) out.push(<code key={k} className="rounded-md bg-sand-strong px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800">{tok.slice(1, -1)}</code>);
    else out.push(<em key={k}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isDivider = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

function renderBlocks(src: string): ReactNode[] {
  const lines = src.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Code block
    if (line.trim().startsWith("```")) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={key++} className="my-3 overflow-x-auto rounded-xl bg-navy p-3 font-mono text-xs leading-relaxed text-slate-100">
          {body.join("\n")}
        </pre>,
      );
      continue;
    }

    // Heading
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      blocks.push(
        <p key={key++} className={`mb-1.5 mt-4 font-semibold text-slate-900 first:mt-0 ${level <= 2 ? "text-base" : "text-sm"}`}>
          {renderInline(h[2], `h${key}`)}
        </p>,
      );
      i++;
      continue;
    }

    // Table
    if (isTableRow(line) && i + 1 < lines.length && isDivider(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) rows.push(cells(lines[i++]));
      const numeric = head.map((_, c) => rows.length > 0 && rows.every((r) => /^[\s\d.,%+\-−]*(RWF)?[\s\d.,%+\-−]*$/i.test(r[c] ?? "")));
      blocks.push(
        <div key={key++} className="my-3 overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-sand">
                {head.map((c, ci) => (
                  <th key={ci} className={`whitespace-nowrap px-3 py-2 font-semibold text-slate-700 ${numeric[ci] ? "text-right" : ""}`}>
                    {renderInline(c, `th${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {head.map((_, ci) => (
                    <td key={ci} className={`px-3 py-2 text-slate-700 ${numeric[ci] ? "whitespace-nowrap text-right tabular-nums" : ""}`}>
                      {renderInline(r[ci] ?? "", `td${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Lists
    const bullet = /^\s*[-*•]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const re = ordered ? numbered : bullet;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={key++} className={`my-2 space-y-1 pl-5 ${ordered ? "list-decimal" : "list-disc"} marker:text-accent`}>
          {items.map((it, ii) => (
            <li key={ii} className="pl-0.5">
              {renderInline(it, `li${key}-${ii}`)}
            </li>
          ))}
        </List>,
      );
      continue;
    }

    // Paragraph: gather until a blank line or another block starts
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !bullet.test(lines[i]) &&
      !numbered.test(lines[i]) &&
      !(isTableRow(lines[i]) && i + 1 < lines.length && isDivider(lines[i + 1]))
    ) {
      para.push(lines[i++]);
    }
    blocks.push(
      <p key={key++} className="my-2 first:mt-0 last:mb-0">
        {para.map((p, pi) => (
          <Fragment key={pi}>
            {pi > 0 && <br />}
            {renderInline(p, `p${key}-${pi}`)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return blocks;
}
