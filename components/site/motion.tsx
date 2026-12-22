"use client";
import { useEffect } from "react";
/** Показывает блоки, когда до них дошли. Без скрипта всё видно сразу. */
export default function Motion() {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("in");
            seen.unobserve(e.target);
          }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  return null;
}
