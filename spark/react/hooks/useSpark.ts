import { useCallback, useRef, useSyncExternalStore } from "react";
import { EngineConfig } from "../../internals/engine";
import { Spark } from "../../internals/plug";
import { shallow } from "../../internals/shallow";

export type Selector<T, S> = (value: T) => S;
export type SparkValue<S> = S extends Spark<infer T> ? T : never;

// Helper function to identify EngineConfig objects
const isEngineConfig = (val: any): val is EngineConfig<any, any> =>
  val && val.__isEngineConfig === true;

// 1. Single spark, returns value T directly (This is the one you are using now)
export function useSpark<T>(spark: Spark<T>): T;

// 2. Single spark with selector, returns S
export function useSpark<T, S>(spark: Spark<T>, selector: Selector<T, S>): S;

// 3. NEW Overload for the EngineConfig object
export function useSpark<T extends Spark<any>[], R>(
  config: EngineConfig<T, R>
): R;

// 4. Array of arbitrary Sparks + Selector (kept for flexibility)
export function useSpark<S extends Spark<any>[]>(
  sparks: [...S],
  selector: (...args: { [K in keyof S]: SparkValue<S[K]> }) => any
): any;

// 5. Array of same type sparks
export function useSpark<T, S>(
  sparks: Spark<T>[],
  selector: (values: T[]) => S
): S;

export function useSpark(
  input: Spark<any> | Spark<any>[] | EngineConfig<any, any>,
  selector?: Function
): any {
  // Store the last computed value reference
  const lastValueRef = useRef<any>(undefined);
  const activeConfig = isEngineConfig(input)
    ? input
    : {
        sparks: Array.isArray(input) ? input : [input],
        selector: selector,
      };

  const sparksToSubscribe = Array.isArray(activeConfig.sparks)
    ? activeConfig.sparks
    : [activeConfig.sparks];

  const activeSelector = activeConfig.selector;

  const subscribe = useCallback(
    (subscriber: () => void) => {
      const sparksToUnsubscribe = sparksToSubscribe.map((s) =>
        s.subscribe(subscriber)
      );

      return () =>
        sparksToUnsubscribe.forEach((sparkToUnsub) => sparkToUnsub());
    },
    [sparksToSubscribe]
  );
  const getSnapshot = () => {
    const values = sparksToSubscribe.map((s) => s.store.getStore().get(s));

    if (activeSelector) {
      const newValue = activeSelector(...values);

      // Compare the *newly computed value* to the *last value*
      if (
        Object.is(newValue, lastValueRef.current) ||
        shallow(newValue, lastValueRef.current)
      ) {
        return lastValueRef.current; // Return the stable, previous reference
      }

      // If they are different references (or different primitives), update cache
      lastValueRef.current = newValue;

      return newValue;
    } else {
      // Default case (single plug, no selector):
      // We assume T is stable or handled by the consumer, so we just return the raw value
      return values[0];
    }
  };

  const storeValue = useSyncExternalStore(subscribe, getSnapshot);

  return storeValue;
}

// --- useSpark Implementation ---

// export function useSpark(
//   // We make the implementation signature return 'any' or 'unknown' here because
//   // TypeScript relies entirely on the overloads above for type checking the consumer code.
//   input: Spark<any> | Spark<any>[] | EngineConfig<any, any>,
//   selector?: Function
// ): any {
//   // Explicitly set return type to any/unknown in implementation signature

//   const isEngineConfig = (val: any): val is EngineConfig<any, any> =>
//     val && val.__isEngineConfig === true;

//   let sparksToSubscribe: Spark<any>[];
//   let activeSelector: Function | undefined;

//   if (isEngineConfig(input)) {
//     sparksToSubscribe = Array.isArray(input.sparks)
//       ? input.sparks
//       : [input.sparks];
//     activeSelector = input.selector;
//   } else {
//     sparksToSubscribe = Array.isArray(input) ? input : [input];
//     activeSelector = selector;
//   }

//   const subscribe = useCallback(
//     (subscriber: () => void) => {
//       sparksToSubscribe.forEach((s) => s.subscribe(subscriber));
//       return () => sparksToSubscribe.forEach((s) => s.unsubscribe(subscriber));
//     },
//     [sparksToSubscribe]
//   );

//   const getSnapshot = () => {
//     console.log({ sparksToSubscribe });
//     const values = sparksToSubscribe.map((s) => s.store.getStore().get(s));

//     console.log({ values });

//     if (activeSelector) {
//       // If we have a selector, return the result of applying it
//       return activeSelector(...values);
//     }

//     // THE FIX: If it was originally a single input and no selector, return the single value (values[0])
//     // The overloads ensure that if the user calls useSpark(plug), we return T, not an array.
//     return values[0];
//   };

//   const storeValue = useSyncExternalStore(subscribe, getSnapshot);

//   return storeValue;
// }

// Another version
// import { useCallback, useSyncExternalStore } from "react";
// import { Spark } from "../../internals/plug";

// export type Selector<T, S> = (value: T) => S;

// // Define a utility type to extract the value type T from a Spark<T>
// export type SparkValue<S> = S extends Spark<infer T> ? T : never;

// // Define an overload that handles an array of arbitrary Sparks
// export function useSpark<S extends Spark<any>[]>(
//   sparks: [...S],
//   selector: (...args: { [K in keyof S]: SparkValue<S[K]> }) => any // The selector receives arguments matching the tuple types
// ): any;

// // Keep the existing single-spark and single-spark-with-selector overloads
// export function useSpark<T>(spark: Spark<T>): T;
// export function useSpark<T, S>(spark: Spark<T>, selector: (value: T) => S): S;

// // Keep the existing all-same-type-array overload
// export function useSpark<T, S>(
//   sparks: Spark<T>[],
//   selector: (values: T[]) => S
// ): S;

// // The implementation remains largely the same, but the types align correctly.
// export function useSpark(
//   sparkOrSparks: Spark<any> | Spark<any>[],
//   selector?: Function // Use a generic Function type for the implementation signature
// ) {
//   const subscribe = useCallback(
//     (subscriber: () => void) => {
//       (Array.isArray(sparkOrSparks) ? sparkOrSparks : [sparkOrSparks]).forEach(
//         (s) => s.subscribe(subscriber)
//       );
//     },
//     [sparkOrSparks]
//   ); // Added dependency to subscribe to correctly update when sparks change

//   const getSnapshot = () => {
//     const values = (
//       Array.isArray(sparkOrSparks) ? sparkOrSparks : [sparkOrSparks]
//     ).map((s) => s.store.getStore().get(s));

//     // If the original input was a single spark, unwrap the value for selectors
//     const finalValue = Array.isArray(sparkOrSparks) ? values : values[0];

//     // Note: The selector expects multiple arguments when `sparkOrSparks` is an array of different types.
//     if (selector) {
//       // This is the key change to support your use case:
//       // The selector is called with arguments spread out only if the input was an array of sparks.
//       return Array.isArray(sparkOrSparks)
//         ? selector(...values)
//         : selector(finalValue);
//     }

//     return finalValue;
//   };

//   const storeValue = useSyncExternalStore(subscribe, getSnapshot);

//   return storeValue;
// }

//Another version

// export function useSpark<T>(spark: Spark<T>): T;
// export function useSpark<T, S>(spark: Spark<T>, selector: Selector<T, S>): S;
// export function useSpark<T, S>(
//   sparks: Spark<T>[],
//   selector: Selector<T[], S>
// ): S;
// export function useSpark<T, S>(
//   spark: Spark<T> | Spark<T>[],
//   selector?: Selector<T, S>
// ) {
//   const subscribe = useCallback((subscriber: () => void) => {
//     Array.isArray(spark)
//       ? spark.forEach((s) => s.subscribe(subscriber))
//       : spark.subscribe(subscriber);
//   }, []);

//   const getSnapshot = () => {
//     const value = Array.isArray(spark)
//       ? spark.map((s) => s.store.getStore().get(spark) as T)
//       : (spark.store.getStore().get(spark) as T);
//     // const value = spark.store.getStore().get(spark) as T;

//     console.log({ value });

//     return selector
//       ? Array.isArray(value)
//         ? selector(...value)
//         : selector(value)
//       : value;
//   };

//   const storeValue = useSyncExternalStore(subscribe, getSnapshot);
//   // const storeValue = useSyncExternalStore(spark.subscribe, getSnapshot);

//   return storeValue;
// }
