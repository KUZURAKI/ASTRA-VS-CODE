import styles from "./BloomField.module.scss";
import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";
import { useBloomFieldReady } from "./BloomField.logic";

const BloomField = ({ preview, onReady }: InterfaceBackgroundRendererProps) => {
  useBloomFieldReady(onReady);

  return (
    <div
      className={styles.bloom}
      data-preview={preview || undefined}
      aria-hidden="true"
    />
  );
};

export default BloomField;
