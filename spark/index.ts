export { plug, type Spark } from "./internals/plug";
export { Store, createStore, store } from "./internals/store";
export { engine, type EngineConfig } from "./internals/engine";
export { fluxCapacitor } from "./internals/fluxCapacitor";
export { shallow } from "./internals/shallow";

export {
  useSpark,
  type Selector,
  type SparkValue,
} from "./react/hooks/useSpark";
export { useFluxCapacitor } from "./react/hooks/useFluxCapacitor";

