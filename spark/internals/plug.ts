import { Store } from "./store";

export type PrevStateFunction<T> = (prevState: T) => T;

export interface Spark<T> {
  (newValue?: T | PrevStateFunction<T>): T;
  id: string;
  store: Store;
  subscribe: (subscriber: () => void) => () => void;
  unsubscribe: (subscriber: () => void) => void;
  quietSet: ({ value }: { value: unknown }) => void;
}

export function plug<T>(initialValue?: T) {
  const store = new Store();
  // Use a fallback UUID generator for compatibility
  function generateUUID(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      try {
        return crypto.randomUUID();
      } catch (e) {
        // Fall through to fallback
      }
    }
    // Fallback implementation
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  const stableId: string = generateUUID();

  const spark: Spark<T> = function (newValue?: T | PrevStateFunction<T>) {
    const existingStoreValue = store.getStore().get(spark) as T;

    if (newValue === undefined) return existingStoreValue;

    const nextState =
      typeof newValue === "function"
        ? (newValue as PrevStateFunction<T>)(existingStoreValue)
        : newValue;

    if (!Object.is(nextState, existingStoreValue)) {
      store.setState({ key: spark, value: nextState });
    }

    return existingStoreValue;
  };

  spark.id = stableId;
  spark.store = store;
  spark.subscribe = store.subscribe;
  spark.unsubscribe = store.unsubscribe;
  spark.quietSet = ({ value }) => {
    store.quietlySetState({ key: spark, value });
  };

  if (arguments.length > 0) {
    store.quietlySetState({ key: spark, value: initialValue });
  }

  return spark;
}
