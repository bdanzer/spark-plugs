# spark-plugs

Tiny reactive state "sparks" with React hooks, a selector engine, and time-travel debugging.

## Installation

```bash
yarn add spark-plugs
# or
npm install spark-plugs
```

**Peer dependency:** `react` (version `^18.0.0`).

## Quick start

### Create a spark

```ts
import { plug } from "spark-plugs";

const countSpark = plug(0);

// read
const current = countSpark(); // 0

// write
countSpark(1);
countSpark((prev) => prev + 1);
```

### Use in React with `useSpark`

```tsx
import React from "react";
import { plug, useSpark } from "spark-plugs";

const count = plug(0);

export function Counter() {
  const value = useSpark(count);

  return (
    <button onClick={() => count((n) => n + 1)}>
      Count: {value}
    </button>
  );
}
```

### Derived state with `engine` + `useSpark`

```ts
import { plug, engine, useSpark } from "spark-plugs";

const first = plug("Marty");
const last = plug("McFly");

const fullNameEngine = engine([first, last], (f, l) => `${f} ${l}`);

function Name() {
  const fullName = useSpark(fullNameEngine);
  return <div>{fullName}</div>;
}
```

### Time travel with `fluxCapacitor` + `useFluxCapacitor`

```tsx
import { plug, fluxCapacitor, useFluxCapacitor } from "spark-plugs";

const a = plug(0);
const b = plug(0);

const timeMachine = fluxCapacitor([a, b]);

function TimeTravelControls() {
  const { canUndo, canRedo, undo, redo } = useFluxCapacitor(timeMachine);

  return (
    <div>
      <button onClick={undo} disabled={!canUndo}>Undo</button>
      <button onClick={redo} disabled={!canRedo}>Redo</button>
    </div>
  );
}
```

## API surface

- `plug<T>(initial?: T): Spark<T>`
- `useSpark(...)` — React hook to read sparks and engines
- `engine(sparks, selector)` — derive memoized values from sparks
- `fluxCapacitor(plugs)` / `useFluxCapacitor(engine)` — time travel helpers
- `shallow(a, b)` — shallow comparison utility
- `Store`, `createStore`, `store` — underlying store utilities

## License

MIT

Dispatch test verified - 2025-07-03
