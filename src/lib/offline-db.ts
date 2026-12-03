/** IndexedDB helpers para fila offline de medição (browser only). */

const DB_NAME = "rosibel-erp";
const STORE = "medicao_queue";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export type QueuedMedicao = {
  id: string;
  createdAt: string;
  payload: Record<string, string>;
};

export async function enqueueMedicao(payload: Record<string, string>) {
  const db = await openDb();
  const item: QueuedMedicao = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    payload,
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  return item;
}

export async function listQueuedMedicoes(): Promise<QueuedMedicao[]> {
  const db = await openDb();
  const items = await new Promise<QueuedMedicao[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as QueuedMedicao[]);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return items;
}

export async function removeQueuedMedicao(id: string) {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
