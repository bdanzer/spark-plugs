import { fluxCapacitor } from "../../internals/fluxCapacitor";
import { useSpark } from "./useSpark";

export function useFluxCapacitor(
  timeTravelStatusEngine: ReturnType<typeof fluxCapacitor>
) {
  const status = useSpark(timeTravelStatusEngine.engine);

  return {
    ...status,
    undo: timeTravelStatusEngine.undo,
    redo: timeTravelStatusEngine.redo,
  };
}
