"use client";

import { useEffect, useRef, useState } from "react";

/** Element ekrana yaxınlaşanda true olur; ağır animasiyaları yalnız görünəndə işə salmaq üçün. */
export function useInView<T extends Element>(rootMargin = "150px", initial = false) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(initial);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return [ref, inView] as const;
}
