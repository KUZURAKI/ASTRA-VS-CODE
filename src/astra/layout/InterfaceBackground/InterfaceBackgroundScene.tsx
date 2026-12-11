import { lazy, Suspense } from "react";
import GlyphField from "../GlyphField/GlyphField";
import BloomField from "./BloomField/BloomField";
import MilkyWay from "./MilkyWay/MilkyWay";
import VelvetHaze from "./VelvetHaze/VelvetHaze";
import VioletAsciiWave from "./VioletAsciiWave/VioletAsciiWave";
import SceneCanvas from "./SceneCanvas/SceneCanvas";
import { paintChromeArcs, paintDither } from "./SceneCanvas/SceneCanvas.gl.logic";
import { paintFlowField } from "./SceneCanvas/FlowField.logic";
import type { InterfaceBackgroundSceneProps } from "./InterfaceBackground.type";

const AnimeFire = lazy(() => import("./AnimeFire/AnimeFire"));
const GradientASCII = lazy(() => import("./GradientASCII/GradientASCII"));
const ReactBitsScene = lazy(() => import("./ReactBitsScene/ReactBitsScene"));

const InterfaceBackgroundScene = ({ id, preview = false, onReady, theme = "dark" }: InterfaceBackgroundSceneProps) => {
  switch (id) {
    case "milky-way":
      return (
        <MilkyWay
          preview={preview}
          fallback={preview ? undefined : <GlyphField onReady={onReady} />}
          onReady={onReady}
        />
      );
    case "violet-ascii-wave":
      return <VioletAsciiWave preview={preview} onReady={onReady} />;
    case "bloom-field":
      return <BloomField preview={preview} onReady={onReady} />;
    case "velvet-haze":
      return <VelvetHaze preview={preview} onReady={onReady} />;
    case "chrome-arcs":
      return <SceneCanvas painter={paintChromeArcs} palette={id} preview={preview} onReady={onReady} />;
    case "flow-field":
      return <SceneCanvas painter={paintFlowField} palette={id} preview={preview} onReady={onReady} />;
    case "dither":
      return <SceneCanvas painter={paintDither} palette={id} preview={preview} onReady={onReady} />;
    case "gradient-ascii":
      return (
        <Suspense fallback={null}>
          <GradientASCII preview={preview} onReady={onReady} />
        </Suspense>
      );
    case "gradient-blinds":
    case "grainient":
    case "faulty-terminal":
      return (
        <Suspense fallback={null}>
          <ReactBitsScene id={id} preview={preview} onReady={onReady} />
        </Suspense>
      );
    case "anime-fire":
      return (
        <Suspense fallback={null}>
          <AnimeFire theme={theme} />
        </Suspense>
      );
    case "standard":
      return <GlyphField onReady={onReady} />;
  }
};

export default InterfaceBackgroundScene;
