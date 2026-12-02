import { get, set, del, keys } from "idb-keyval";
import type { StoredMap } from "../types/GeoPdf.types";

const KEY_PREFIX = "mapvald.map.";
const ACTIVE_KEY = "mapvald.activeMapId";

const mapKey = (id: string): string => `${KEY_PREFIX}${id}`;

export const saveMap = async (m: StoredMap): Promise<void> => {
  await set(mapKey(m.id), m);
};

export const getMap = async (id: string): Promise<StoredMap | undefined> => {
  return (await get(mapKey(id))) as StoredMap | undefined;
};

export const deleteMap = async (id: string): Promise<void> => {
  await del(mapKey(id));
  const active = await getActiveMapId();
  if (active === id) await setActiveMapId(null);
};

export const listMaps = async (): Promise<StoredMap[]> => {
  const allKeys = await keys();
  const mapKeys = allKeys.filter(
    (k): k is string => typeof k === "string" && k.startsWith(KEY_PREFIX),
  );
  const results = await Promise.all(mapKeys.map((k) => get(k) as Promise<StoredMap>));
  return results
    .filter((m): m is StoredMap => Boolean(m))
    .sort((a, b) => b.createdAt - a.createdAt);
};

export const setActiveMapId = async (id: string | null): Promise<void> => {
  if (id === null) {
    await del(ACTIVE_KEY);
    return;
  }
  await set(ACTIVE_KEY, id);
};

export const getActiveMapId = async (): Promise<string | null> => {
  const v = (await get(ACTIVE_KEY)) as string | undefined;
  return v ?? null;
};

export const renameMap = async (id: string, name: string): Promise<void> => {
  const m = await getMap(id);
  if (!m) return;
  await saveMap({ ...m, name });
};

/* A v4 UUID built from getRandomValues (available in INSECURE contexts too,
 * unlike crypto.randomUUID which is secure-context-only). Falls back to
 * Math.random only if getRandomValues is somehow missing. */
const uuidV4 = (): string => {
  const b = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(b);
  } else {
    for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  }
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0"));
  return `${h[0]}${h[1]}${h[2]}${h[3]}-${h[4]}${h[5]}-${h[6]}${h[7]}-${h[8]}${h[9]}-${h[10]}${h[11]}${h[12]}${h[13]}${h[14]}${h[15]}`;
};

/* Always a valid UUID. crypto.randomUUID is unavailable in insecure contexts
 * (e.g. the app served over plain HTTP on a LAN IP for phone testing), so ids
 * stay one consistent shape everywhere the app runs. */
export const newMapId = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return uuidV4();
};
