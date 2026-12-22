import React from 'react';

/**
 * Pure React Markdown Renderer
 * Parses and safely renders:
 * - Fenced code blocks (```lang ... ```)
 * - Tables (| Header | ... |)
 * - Headings (#, ##, ###, ####)
 * - Bullet lists (- item, * item)
 * - Numbered lists (1. item)
 * - Blockquotes (> quote)
 * - Bold (**text**), Italic (*text*), Inline code (`code`)
 * Fully XSS-safe (zero dangerouslySetInnerHTML).
 */

function renderInline(text, keyPrefix = 'in') {
  if (!text) return null;
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.substring(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}_${idx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-white/10 text-indigo-300 font-mono text-[13px] border border-white/5"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      parts.push(
        <strong key={key} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      parts.push(
        <em key={key} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

export default function MarkdownRenderer({ content, className = '' }) {
  if (!content) return null;

  const lines = content.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Code Block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      blocks.push(
        <div
          key={`code_${i}`}
          className="my-3 rounded-lg overflow-hidden border border-white/10 bg-[#070A12]"
        >
          {lang && (
            <div className="px-3 py-1 bg-white/5 text-[11px] font-mono text-slate-400 border-b border-white/5 uppercase tracking-wider">
              {lang}
            </div>
          )}
          <pre className="p-3.5 text-xs sm:text-sm font-mono text-slate-200 overflow-x-auto leading-relaxed">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      i++;
      continue;
    }

    // 2. Table Block
    if (trimmed.startsWith('|') && trimmed.endsWith('|') && lines[i + 1] && lines[i + 1].trim().includes('---')) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const headerCols = tableLines[0]
          .split('|')
          .slice(1, -1)
          .map((col) => col.trim());
        const bodyRows = tableLines.slice(2).map((rowLine) =>
          rowLine
            .split('|')
            .slice(1, -1)
            .map((col) => col.trim())
        );

        blocks.push(
          <div key={`tbl_${i}`} className="my-3 overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-xs sm:text-sm border-collapse bg-[#0A0F1E]">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  {headerCols.map((h, hIdx) => (
                    <th key={hIdx} className="px-3.5 py-2 font-semibold text-slate-200">
                      {renderInline(h, `th_${hIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-white/[0.02]">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2 text-slate-300">
                        {renderInline(cell, `cell_${rIdx}_${cIdx}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // 3. Headings
    if (trimmed.startsWith('#### ')) {
      blocks.push(
        <h4 key={`h4_${i}`} className="text-sm font-semibold text-indigo-300 mt-4 mb-1 tracking-wide">
          {renderInline(trimmed.slice(5), `h4_${i}`)}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3 key={`h3_${i}`} className="text-base font-semibold text-white mt-4 mb-2 tracking-tight">
          {renderInline(trimmed.slice(4), `h3_${i}`)}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2 key={`h2_${i}`} className="text-lg font-bold text-white mt-5 mb-2 tracking-tight border-b border-white/5 pb-1">
          {renderInline(trimmed.slice(3), `h2_${i}`)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h1 key={`h1_${i}`} className="text-xl font-bold text-white mt-5 mb-2 tracking-tight">
          {renderInline(trimmed.slice(2), `h1_${i}`)}
        </h1>
      );
      i++;
      continue;
    }

    // 4. Blockquotes
    if (trimmed.startsWith('> ')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq_${i}`}
          className="my-3 pl-4 border-l-2 border-indigo-500 text-slate-300 italic text-sm bg-indigo-500/5 py-1.5 pr-3 rounded-r"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx}>{renderInline(ql, `bql_${qIdx}`)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 5. Unordered Lists (- or *)
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const listItems = [];
      while (i < lines.length && (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))) {
        listItems.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <ul key={`ul_${i}`} className="my-2 space-y-1.5 list-disc list-inside text-slate-200">
          {listItems.map((item, itemIdx) => (
            <li key={itemIdx} className="leading-relaxed">
              <span>{renderInline(item, `li_${itemIdx}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 6. Ordered Lists (1. , 2. )
    if (/^\d+\.\s/.test(trimmed)) {
      const listItems = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        const itemContent = lines[i].trim().replace(/^\d+\.\s+/, '');
        listItems.push(itemContent);
        i++;
      }
      blocks.push(
        <ol key={`ol_${i}`} className="my-2 space-y-1.5 list-decimal list-inside text-slate-200">
          {listItems.map((item, itemIdx) => (
            <li key={itemIdx} className="leading-relaxed">
              <span>{renderInline(item, `oli_${itemIdx}`)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 7. Empty line
    if (trimmed === '') {
      i++;
      continue;
    }

    // 8. Normal Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('* ') &&
      !/^\d+\.\s/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }

    blocks.push(
      <p key={`p_${i}`} className="leading-relaxed text-slate-200 my-1.5">
        {renderInline(paraLines.join(' '), `para_${i}`)}
      </p>
    );
  }

  return <div className={`markdown-content space-y-1 ${className}`}>{blocks}</div>;
}
