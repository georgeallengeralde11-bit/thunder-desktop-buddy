// Screenshot pictures, in the extension's own IndexedDB. Only the background worker opens it, so
// every page and panel sees the same pictures.
(() => {
  const T = (globalThis.Thunder ??= {});
  let opening = null;
  const open = () => (opening ??= new Promise((resolve, reject) => {
    const r = indexedDB.open('thunder', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('shots');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => { opening = null; reject(r.error); };
  }));
  const run = async (mode, fn) => {
    const tx = (await open()).transaction('shots', mode), r = fn(tx.objectStore('shots'));
    return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(r.result); tx.onerror = tx.onabort = () => reject(tx.error); });
  };
  T.shots = { put: (id, blob) => run('readwrite', (s) => s.put(blob, id)), get: (id) => run('readonly', (s) => s.get(id)), remove: (id) => run('readwrite', (s) => s.delete(id)) };
  T.toDataUrl = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer()); let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return `data:${blob.type};base64,${btoa(s)}`;
  };
  T.fromDataUrl = (url) => fetch(url).then((r) => r.blob());        // decodes in place; nothing is requested
  T.thumbnail = async (blob, width = 240) => {
    const bitmap = await createImageBitmap(blob), k = Math.min(1, width / bitmap.width);
    const c = new OffscreenCanvas(Math.round(bitmap.width * k), Math.round(Math.min(bitmap.height * k, width)));
    c.getContext('2d').drawImage(bitmap, 0, 0, bitmap.width * k, bitmap.height * k);
    return T.toDataUrl(await c.convertToBlob({ type: 'image/jpeg', quality: 0.7 }));
  };
  const two = (n) => String(n).padStart(2, '0');
  T.shotName = (d) => `Thunder screenshot ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} at ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.png`;
})();
