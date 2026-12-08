import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function DestinationGroup({ title, links }: { title: string; links: readonly (readonly [string, string])[] }) {
  return <section className="assistant-directory">
    <h2>{title}</h2>
    {links.map(([label, href]) => <Link className="assistant-row" href={href} key={href}>
      {label}<ArrowUpRight size={16} aria-hidden="true" />
    </Link>)}
  </section>;
}
