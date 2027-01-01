import { create } from "zustand";

type State<T> = {
  /** Null until the saved list was read. */
  orders: T[] | null;
  load: () => void;
  /** Reads the latest saved orders, applies the change and saves. False when saving is not allowed. */
  save: (change: (orders: T[]) => T[]) => boolean;
};

/** A list kept in this browser. `read` has to cope with damaged text. */
export function savedList<T>(key: string, read: (raw: string | null) => T[]) {
  const stored = () => {
    try {
      return read(window.localStorage.getItem(key));
    } catch {
      return [];
    }
  };
  const useList = create<State<T>>()((set) => ({
    orders: null,
    load: () => set({ orders: stored() }),
    save: (change) => {
      const orders = change(stored());
      try {
        window.localStorage.setItem(key, JSON.stringify(orders));
      } catch {
        return false;
      }
      set({ orders });
      return true;
    },
  }));

  /** Keeps the customer page and the watchmaker room in step when both are open. */
  function watch(): () => void {
    const { load } = useList.getState();
    load();
    const listen = (event: StorageEvent) => {
      if (event.key === key || event.key === null) load();
    };
    window.addEventListener("storage", listen);
    return () => window.removeEventListener("storage", listen);
  }
  return { useList, watch };
}
