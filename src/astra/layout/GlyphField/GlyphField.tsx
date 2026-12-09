import styles from "./GlyphField.module.scss";
import { type GlyphFieldProps } from "./GlyphField.type";
import { useGlyphFieldView } from "./GlyphField.logic";

const GlyphField = (viewProps: GlyphFieldProps) => {
  const { canvasRef } = useGlyphFieldView(viewProps);

  return (
    <canvas aria-hidden="true" className={styles.glyphField} ref={canvasRef} />
  );
};

export default GlyphField;
