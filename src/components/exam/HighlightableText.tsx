"use client";

import { useRef } from "react";

export type Range = [number, number];

function merge(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([r[0], r[1]]);
  }
  return out;
}

/**
 * Renders text that the candidate can highlight by selecting it (like the
 * highlighter tool in the Pearson VUE SQE interface). Ranges are char offsets.
 */
export function HighlightableText({
  text,
  ranges,
  enabled,
  onAdd,
  className,
}: {
  text: string;
  ranges: Range[];
  enabled: boolean;
  onAdd: (r: Range) => void;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  const handleMouseUp = () => {
    if (!enabled || !ref.current) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!ref.current.contains(range.commonAncestorContainer)) return;
    const pre = range.cloneRange();
    pre.selectNodeContents(ref.current);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    const end = start + range.toString().length;
    if (end > start) onAdd([start, Math.min(end, text.length)]);
    sel.removeAllRanges();
  };

  const merged = merge(ranges);
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([s, e], i) => {
    if (s > cursor) parts.push(text.slice(cursor, s));
    parts.push(<mark key={i}>{text.slice(s, e)}</mark>);
    cursor = e;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));

  return (
    <p ref={ref} onMouseUp={handleMouseUp} className={className} style={enabled ? { cursor: "text" } : undefined}>
      {parts}
    </p>
  );
}
