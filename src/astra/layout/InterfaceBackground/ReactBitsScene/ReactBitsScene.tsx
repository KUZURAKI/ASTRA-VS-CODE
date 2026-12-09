import SceneCanvas from "../SceneCanvas/SceneCanvas";
import { reactBitsPainters } from "./ReactBitsScene.logic";
import type { ReactBitsSceneProps } from "./ReactBitsScene.type";

const ReactBitsScene = ({ id, ...props }: ReactBitsSceneProps) => (
  <SceneCanvas {...props} palette={id} painter={reactBitsPainters[id]} />
);

export default ReactBitsScene;
