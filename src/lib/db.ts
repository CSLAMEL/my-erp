// 브라우저 안 IndexedDB 에 업체 목록과 업체별 데이터를 저장한다. 서버로는 보내지 않는다.
import { emptyClientData, type Client, type ClientData } from "./types";

const DB_NAME = "my-erp";
const STORE = "kv";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = () => reject(tx.error);
  });
}

const get = <T>(key: string) => run<T | undefined>("readonly", (s) => s.get(key));
const put = (key: string, value: unknown) => run("readwrite", (s) => s.put(value, key));
const del = (key: string) => run("readwrite", (s) => s.delete(key));

export async function loadAll(): Promise<{ clients: Client[]; data: Record<string, ClientData> }> {
  try {
    const clients = (await get<Client[]>("clients")) ?? [];
    const data: Record<string, ClientData> = {};
    for (const c of clients) data[c.id] = { ...emptyClientData(), ...((await get<ClientData>(`client:${c.id}`)) ?? {}) };
    return { clients, data };
  } catch {
    return { clients: [], data: {} };
  }
}

export const saveClients = (clients: Client[]) => put("clients", clients).catch(() => undefined);
export const saveClientData = (id: string, d: ClientData) => put(`client:${id}`, d).catch(() => undefined);
export const deleteClientData = (id: string) => del(`client:${id}`).catch(() => undefined);

export interface Backup {
  app: "my-erp";
  version: 1;
  exportedAt: string;
  clients: Client[];
  data: Record<string, ClientData>;
}

export function isBackup(v: unknown): v is Backup {
  const b = v as Backup;
  return !!b && b.app === "my-erp" && Array.isArray(b.clients) && typeof b.data === "object";
}
