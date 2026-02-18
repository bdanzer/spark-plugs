import { engine } from "./engine";
import { plug, Spark } from "./plug";

type StateSnapshot = Record<string, unknown>;

const historyPlug = plug<StateSnapshot[]>([]);
const historyIndexPlug = plug<number>(0);

export function fluxCapacitor(plugsToTrack: Spark<any>[]) {
  let isTimeTraveling = false;

  let initialState: StateSnapshot = {};
  plugsToTrack.forEach((p) => {
    initialState[p.id] = p.store.getStore().get(p);
  });

  historyPlug.store.quietlySetState({
    key: historyPlug,
    value: [initialState],
  });

  const recordCurrentState = () => {
    if (isTimeTraveling) return;

    const currentHistory = historyPlug();

    const currentState: StateSnapshot = {};

    plugsToTrack.forEach((p) => {
      currentState[p.id] = p.store.getStore().get(p);
    });

    const nextHistory = [...currentHistory, currentState];

    historyPlug(nextHistory);
    historyIndexPlug(currentHistory.length);
  };

  plugsToTrack.forEach((p) => p.subscribe(recordCurrentState));

  const applySnapshot = (index: number) => {
    isTimeTraveling = true;

    const snapshot = (historyPlug() as StateSnapshot[])[index]; // Type assertion

    plugsToTrack.forEach((p) => {
      if (snapshot.hasOwnProperty(p.id)) {
        p.store.setState({ key: p, value: snapshot[p.id] });
      }
    });

    isTimeTraveling = false;
  };

  const undo = () => {
    const currentIndex = historyIndexPlug();

    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;

      historyIndexPlug(newIndex);
      applySnapshot(newIndex);
    }
  };

  const redo = () => {
    const currentIndex = historyIndexPlug();
    const newIndex = currentIndex + 1;

    if (currentIndex < historyPlug().length) {
      historyIndexPlug(newIndex);
      applySnapshot(newIndex);
    }
  };

  const setCurrentIndex = (nextIndex: number) => {
    historyIndexPlug(nextIndex);

    applySnapshot(nextIndex);
  };

  const resetToDefaultValues = () => {
    historyIndexPlug(0);
    historyPlug((p) => p?.[0] !== undefined ? [p[0]] : []);

    applySnapshot(0);
  };

  const timeTravelStatusEngine = engine(
    [historyPlug, historyIndexPlug],
    (history: StateSnapshot[], currentIndex: number) => {
      return {
        stateHistory: history,
        currentIndex,
        canUndo: currentIndex !== 0,
        canRedo: currentIndex < history.length - 1,
        setCurrentIndex,
        resetToDefaultValues,
      };
    }
  );

  return { engine: timeTravelStatusEngine, redo, undo };
}
