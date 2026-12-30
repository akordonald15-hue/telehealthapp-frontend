import type { ReactNode } from "react";
import Link from "next/link";
import content from "./content.json";

type Block =
  | { kind: "heading"; text: string; id: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "table"; headers: string[]; rows: string[][] };

function inline(text: string): ReactNode[] {
  const result: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let previous = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    result.push(text.slice(previous, index));
    result.push(match[1]
      ? <a key={index} href={match[2]} className="underline underline-offset-4">{match[1]}</a>
      : <strong key={index}>{match[3]}</strong>);
    previous = index + match[0].length;
  }
  result.push(text.slice(previous));
  return result;
}

export function PrivacyPolicyContent({ effectiveDate }: { effectiveDate: string | null }) {
  const blocks = content.blocks as Block[];
  return <main className="mx-auto max-w-4xl space-y-6 px-6 py-12 text-slate-900">
    <Link href="/" prefetch={false} className="underline underline-offset-4">Caretekk home</Link>
    <h1 className="text-3xl font-semibold">Caretekk Privacy Policy</h1>
    <p>Effective date: {effectiveDate ? <time dateTime={effectiveDate}>{effectiveDate}</time> : "Pending approval"}</p>
    <address className="not-italic">
      <strong>{content.legalName}</strong> ({content.registration})<br />
      {content.address}<br />
      Privacy contact: <a href={`mailto:${content.contact}`} className="underline">{content.contact}</a>
    </address>
    {blocks.map((block, index) => {
      if (block.kind === "heading") return <h2 key={index} id={block.id} className="pt-5 text-xl font-semibold">{block.text}</h2>;
      if (block.kind === "paragraph") return <p key={index} className="leading-7">{inline(block.text)}</p>;
      if (block.kind === "list") {
        const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{inline(item)}</li>);
        return block.ordered
          ? <ol key={index} className="list-decimal space-y-2 pl-6">{items}</ol>
          : <ul key={index} className="list-disc space-y-2 pl-6">{items}</ul>;
      }
      return <div key={index} className="overflow-x-auto rounded-lg border border-slate-300">
        <table className="w-full text-left text-sm">
          <thead><tr>{block.headers.map((header) => <th key={header} scope="col" className="border-b border-slate-300 bg-slate-50 p-3 font-semibold">{header}</th>)}</tr></thead>
          <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex} className="border-b border-slate-200 p-3 align-top">{inline(cell)}</td>)}</tr>)}</tbody>
        </table>
      </div>;
    })}
  </main>;
}
