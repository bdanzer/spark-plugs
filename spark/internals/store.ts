export class Store {
  store: Map<any, unknown> = new Map();
  subscribers: Set<() => void> = new Set();

  getStore() {
    return this.store;
  }

  setState({ key, value }: { key: any; value: unknown }) {
    this.store.set(key, value);

    this.subscribers.forEach((subscriber) => subscriber());
  }

  quietlySetState({ key, value }: { key: any; value: unknown }) {
    this.store.set(key, value);
  }

  subscribe = (subscriber: () => void) => {
    this.subscribers.add(subscriber);

    return () => {
      this.unsubscribe(subscriber);
    };
  };

  unsubscribe = (subscriber: () => void) => {
    this.subscribers.delete(subscriber);
  };

  clearSubscribers = () => this.subscribers.clear();
}

export function createStore() {
  return new Store();
}

export const store = createStore();
