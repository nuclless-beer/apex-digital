"use client";
import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from "@/components/liquid-glass/glass-accordion";
export default function Faq({ items }: { items: string[][] }) {
  return (
    <GlassAccordion variant="tiles" className="tilesfaq">
      {items.map(([q, a], i) => (
        <GlassAccordionItem key={q} value={String(i)}>
          <GlassAccordionTrigger>{q}</GlassAccordionTrigger>
          <GlassAccordionContent><p>{a}</p></GlassAccordionContent>
        </GlassAccordionItem>
      ))}
    </GlassAccordion>
  );
}
