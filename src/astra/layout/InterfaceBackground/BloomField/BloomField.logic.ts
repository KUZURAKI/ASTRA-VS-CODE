import { useEffect } from "react";

export const useBloomFieldReady = (onReady?: () => void) => {
  useEffect(() => {
    onReady?.();
  }, [onReady]);
};
