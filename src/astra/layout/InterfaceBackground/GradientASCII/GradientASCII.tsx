import styles from "./GradientASCII.module.scss";
import { useGradientASCII } from "./GradientASCII.logic";
import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";

const GradientASCII = ({ preview = false, onReady }: InterfaceBackgroundRendererProps) => {
  const canvasRef = useGradientASCII({ preview, onReady });

  return (
    <div className={styles.scene} data-preview={preview || undefined}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
};

export default GradientASCII;
