import styles from "./VelvetHaze.module.scss";
import { useVelvetHaze } from "./VelvetHaze.logic";
import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";

const VelvetHaze = ({ preview = false, onReady }: InterfaceBackgroundRendererProps) => {
  const canvasRef = useVelvetHaze(preview, onReady);

  return (
    <div
      className={styles.haze}
      data-preview={preview || undefined}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} />
    </div>
  );
};

export default VelvetHaze;
