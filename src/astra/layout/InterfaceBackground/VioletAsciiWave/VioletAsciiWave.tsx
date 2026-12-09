import SceneCanvas from "../SceneCanvas/SceneCanvas";
import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";
import { paintVioletAscii } from "./VioletAsciiWave.logic";

const VioletAsciiWave = (props: InterfaceBackgroundRendererProps) => (
  <SceneCanvas {...props} painter={paintVioletAscii} palette="violet-ascii-wave" />
);

export default VioletAsciiWave;
