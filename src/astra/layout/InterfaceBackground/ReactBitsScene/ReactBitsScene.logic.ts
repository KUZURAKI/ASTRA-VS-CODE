import { paintFaultyTerminal } from "./FaultyTerminal.logic";
import { paintGradientBlinds } from "./GradientBlinds.logic";
import { paintGrainient } from "./Grainient.logic";

export const reactBitsPainters = {
  "gradient-blinds": paintGradientBlinds,
  grainient: paintGrainient,
  "faulty-terminal": paintFaultyTerminal,
};
