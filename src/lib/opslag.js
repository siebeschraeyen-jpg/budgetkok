// Kleine IndexedDB-opslag: één sleutel met alle gegevens. Alles blijft op dit toestel.
const open = () => new Promise((ok, fout) => {
  const v = indexedDB.open('budgetkok', 1);
  v.onupgradeneeded = () => v.result.createObjectStore('gegevens');
  v.onsuccess = () => ok(v.result);
  v.onerror = () => fout(v.error);
});
const doe = async (modus, werk) => {
  const db = await open();
  try {
    return await new Promise((ok, fout) => {
      const tx = db.transaction('gegevens', modus), vraag = werk(tx.objectStore('gegevens'));
      tx.oncomplete = () => ok(vraag.result);
      tx.onerror = tx.onabort = () => fout(tx.error);
    });
  } finally { db.close(); }
};
export const lees = () => doe('readonly', (s) => s.get('staat'));
export const bewaar = (x) => doe('readwrite', (s) => s.put(x, 'staat'));
// Foto's van kastickets staan apart, onder hun eigen sleutel.
export const leesBon = (id) => doe('readonly', (s) => s.get('bon-' + id));
export const bewaarBon = (id, blob) => doe('readwrite', (s) => s.put(blob, 'bon-' + id));
export const wisBon = (id) => doe('readwrite', (s) => s.delete('bon-' + id));
export const wisAlles = () => doe('readwrite', (s) => s.clear());
