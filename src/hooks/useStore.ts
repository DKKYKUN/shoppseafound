import { useSyncExternalStore, useCallback, useState } from "react";
import { Fish, Fisherman, fishData, fishermenData } from "@/data/mockData";

const FISH_KEY = "seafound_fish_v2";
const FISHERMEN_KEY = "seafound_fishermen_v2";
const ADMIN_KEY = "seafound_admin";

function loadOrSeed<T>(key: string, seed: T): T {
  if (typeof window === "undefined") return seed;
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {}
  localStorage.setItem(key, JSON.stringify(seed));
  return seed;
}

function createStore<T>(key: string, seed: T) {
  let state: T = loadOrSeed(key, seed);
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set: (updater: (prev: T) => T) => {
      state = updater(state);
      try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
      listeners.forEach(l => l());
    },
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}

const fishStore = createStore<Fish[]>(FISH_KEY, fishData);
const fishermenStore = createStore<Fisherman[]>(FISHERMEN_KEY, fishermenData);

export function useFish() {
  const fish = useSyncExternalStore(fishStore.subscribe, fishStore.get, fishStore.get);
  const add = useCallback((f: Omit<Fish, "id">) =>
    fishStore.set(p => [{ ...f, id: Date.now().toString() }, ...p]), []);
  const update = useCallback((id: string, patch: Partial<Fish>) =>
    fishStore.set(p => p.map(f => f.id === id ? { ...f, ...patch } : f)), []);
  const remove = useCallback((id: string) =>
    fishStore.set(p => p.filter(f => f.id !== id)), []);
  return { fish, add, update, remove };
}

export function useFishermen() {
  const fishermen = useSyncExternalStore(fishermenStore.subscribe, fishermenStore.get, fishermenStore.get);
  const update = useCallback((id: string, patch: Partial<Fisherman>) =>
    fishermenStore.set(p => p.map(f => f.id === id ? { ...f, ...patch } : f)), []);
  return { fishermen, update };
}

export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    typeof window !== "undefined" && localStorage.getItem(ADMIN_KEY) === "true");
  const login = (u: string, p: string) => {
    if (u === "admin" && p === "admin123") {
      localStorage.setItem(ADMIN_KEY, "true");
      setIsAdmin(true);
      return true;
    }
    return false;
  };
  const logout = () => { localStorage.removeItem(ADMIN_KEY); setIsAdmin(false); };
  return { isAdmin, login, logout };
}

export const formatRp = (n: number) => "Rp " + n.toLocaleString("id-ID");
export const waLink = (phone: string, msg: string) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
