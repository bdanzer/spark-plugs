import { SparkValue } from "../react/hooks/useSpark";
import { Spark } from "./plug";

// Define the structure of the object returned by the engine function
export interface EngineConfig<T extends Spark<any>[], S> {
  sparks: [...T];
  selector: (...args: { [K in keyof T]: SparkValue<T[K]> }) => S;
  // A type discrimination property
  __isEngineConfig: true;
}

export function engine<
  S extends Spark<any>[], // S is inferred as a specific tuple type (e.g., [Spark<string>, Spark<number>])
  R // R is inferred as the return type of the selector function (e.g., string)
>(
  sparks: [...S], // Use [...S] to ensure a specific tuple type is inferred
  selector: (
    // Map the tuple of Spark types S to a tuple of their underlying value types
    ...args: { [K in keyof S]: SparkValue<S[K]> }
  ) => R
): EngineConfig<S, R> {
  // The function returns the strongly typed EngineConfig object

  return {
    sparks,
    selector,
    __isEngineConfig: true,
  } as const;
}
