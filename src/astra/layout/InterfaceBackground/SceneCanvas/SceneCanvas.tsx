import styles from "./SceneCanvas.module.scss";
import { useSceneCanvas } from "./SceneCanvas.logic";
import type { SceneCanvasProps } from "./SceneCanvas.type";

const SceneCanvas = (props: SceneCanvasProps) => {
  const ref = useSceneCanvas(props);

  return (
    <canvas
      ref={ref}
      className={styles.scene}
      data-palette={props.palette}
      data-preview={props.preview || undefined}
      aria-hidden="true"
    />
  );
};

export default SceneCanvas;
