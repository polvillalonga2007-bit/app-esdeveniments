// Historial guardat només en aquest navegador (IndexedDB). Res surt de l'ordinador.

export type Registre = {
  id: string;
  data: number;
  prompt: string;
  negatiu: string;
  model: string;
  modelNom: string;
  space: string;
  format: string;
  durada: number;
  qualitat: string;
  ambImatge: boolean;
  video: Blob;
};

const DB = "fotograma";
const STORE = "videos";

function obrir(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function amb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await obrir();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export const llistar = async () =>
  ((await amb("readonly", (s) => s.getAll())) as Registre[]).sort((a, b) => b.data - a.data);
export const desar = (r: Registre) => amb("readwrite", (s) => s.put(r));
export const esborrar = (id: string) => amb("readwrite", (s) => s.delete(id));
export const esborrarTot = () => amb("readwrite", (s) => s.clear());
