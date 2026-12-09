import { Center } from "@react-three/drei/core/Center.js";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Vignette } from "@react-three/postprocessing";
import { BackgroundStars, GalaxyMouseGroup, MilkyWayGPGPU, SmokeFlow } from "./hyperiux/GalaxyLayers";
import { EdgeBlurEffect } from "./hyperiux/GalaxyEdgeBlur";
import { particleProps, type MilkyWaySceneProps } from "./MilkyWay.type";

const MilkyWayScene = ({ preview, frameLoop, onReady }: MilkyWaySceneProps) => (
  <Canvas
    dpr={preview ? 1 : [1, 2]}
    gl={{ antialias: false, powerPreference: preview ? "low-power" : "high-performance" }}
    camera={{ position: [-1, -1.8, 4], fov: 45, near: 0.01, far: 200 }}
    frameloop={frameLoop}
    onCreated={onReady}
  >
    <color attach="background" args={["#000"]} />
    <BackgroundStars color={particleProps.coreColor} />
    <Center rotation={[-Math.PI / 18, 0, 0]} position={[-1.2, 0.5, 0]}>
      <GalaxyMouseGroup mouseInfluence={!preview} rotation={1} rotationSpeed={particleProps.rotationSpeed}>
        <MilkyWayGPGPU {...particleProps} texSize={preview ? 152 : 400} />
        <SmokeFlow {...particleProps} />
      </GalaxyMouseGroup>
    </Center>
    <EffectComposer multisampling={0}>
      <EdgeBlurEffect blurStrength={1.2} blurStart={0.2} />
      <EdgeBlurEffect blurType="classic" blurStrength={0.3} blurStart={0.1} />
      <Vignette opacity={0.5} offset={0.8} darkness={0.7} />
    </EffectComposer>
  </Canvas>
);

export default MilkyWayScene;
