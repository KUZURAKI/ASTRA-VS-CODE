import { useCallback, useEffect, useState, type RefCallback } from "react";
import { observeVisibility } from "../../../hooks/observeVisibility";

export const useMilkyWayFrameLoop = () => {
  const [visible, setVisible] = useState(() => !document.hidden);
  const observe: RefCallback<HTMLDivElement> = useCallback((element) => {
    if (element) return observeVisibility(element, setVisible);
  }, []);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", syncMotion);
    return () => {
      preference.removeEventListener("change", syncMotion);
    };
  }, []);

  const frameLoop = !visible ? "never" : reducedMotion ? "demand" : "always";
  return { frameLoop, observe } as const;
};
