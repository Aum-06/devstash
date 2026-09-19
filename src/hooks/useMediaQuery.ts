"use client";

import { useEffect, useState } from "react";

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia(query);
    const handler = (event: MediaQueryListEvent): void => setMatches(event.matches);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync initial matchMedia value
    setMatches(media.matches);
    // Modern browsers
    if (media.addEventListener) {
      media.addEventListener("change", handler);
      return () => media.removeEventListener("change", handler);
    }
    // Fallback for Safari <14
    media.addListener(handler);
    return () => media.removeListener(handler);
  }, [query]);

  return matches;
}
