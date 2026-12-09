import { useEdgeBlurEffect } from "./GalaxyEdgeBlur.logic";
import type { EdgeBlurEffectProps } from "./GalaxyEdgeBlur.type";

export function EdgeBlurEffect(props: EdgeBlurEffectProps) {
  const effect = useEdgeBlurEffect(props);
  return <primitive object={effect} dispose={null} />;
}
