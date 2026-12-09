import styles from "./MilkyWay.module.scss";
import { lazy, Suspense } from "react";
import { useMilkyWayFrameLoop } from "./MilkyWay.logic";
import MilkyWayBoundary from "./MilkyWayBoundary";
import type { MilkyWayProps } from "./MilkyWay.type";

const MilkyWayScene = lazy(() => import("./MilkyWayScene"));

const MilkyWay = ({ preview = false, fallback, onReady }: MilkyWayProps) => {
  const { frameLoop, observe } = useMilkyWayFrameLoop();

  return (
    <MilkyWayBoundary fallback={fallback}>
      <Suspense fallback={onReady ? null : fallback}>
        <div ref={observe} className={styles.milkyWay} data-preview={preview || undefined} aria-hidden="true">
          <MilkyWayScene preview={preview} frameLoop={frameLoop} onReady={onReady} />
        </div>
      </Suspense>
    </MilkyWayBoundary>
  );
};

export default MilkyWay;
