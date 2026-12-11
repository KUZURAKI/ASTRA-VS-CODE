import styles from "./AnimeFire.module.scss";
import { useEffect, useRef } from "react";
import { createShaderAnimeFire, DARK_FALLBACK, LIGHT_FALLBACK } from "./AnimeFire.logic";

const AnimeFire = ({ theme }: { theme: "light" | "dark" }) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const renderer = canvas.current && createShaderAnimeFire(canvas.current, { theme });
    return () => { renderer?.destroy(); };
  }, [theme]);

  return (
    <div className={styles.fire} style={theme === "light" ? LIGHT_FALLBACK : DARK_FALLBACK}>
      <canvas ref={canvas} />
    </div>
  );
};

export default AnimeFire;
