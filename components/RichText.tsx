"use client";

import DOMPurify from "dompurify";

/** Render server-supplied rich text (e.g. a product description) safely.
 *  DOMPurify strips scripts/event handlers — vendor content is untrusted. */
export default function RichText({ html, className }: { html: string; className?: string }) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["p", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "span", "div", "h1", "h2", "h3", "h4"],
    ALLOWED_ATTR: [],
  });
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
