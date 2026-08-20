/* IndexedDB 데이터 계층 */
const DB = (() => {
  const DB_NAME = "seasideBrewResearch";
  const DB_VER = 1;
  let _db = null;

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("stores")) db.createObjectStore("stores", { keyPath: "id" });
        if (!db.objectStoreNames.contains("products")) db.createObjectStore("products", { keyPath: "id" });
        if (!db.objectStoreNames.contains("images")) {
          const os = db.createObjectStore("images", { keyPath: "id" });
          os.createIndex("productId", "productId", { unique: false });
        }
        if (!db.objectStoreNames.contains("candidates")) db.createObjectStore("candidates", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      req.onsuccess = () => { _db = req.result; resolve(_db); };
      req.onerror = () => reject(req.error);
    });
  }

  function tx(storeName, mode = "readonly") {
    return _db.transaction(storeName, mode).objectStore(storeName);
  }
  function reqP(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll(store) { return reqP(tx(store).getAll()); }
  async function get(store, id) { return reqP(tx(store).get(id)); }
  async function put(store, obj) { return reqP(tx(store, "readwrite").put(obj)); }
  async function del(store, id) { return reqP(tx(store, "readwrite").delete(id)); }
  async function bulkPut(store, objs) {
    return new Promise((resolve, reject) => {
      const t = _db.transaction(store, "readwrite");
      const os = t.objectStore(store);
      objs.forEach(o => os.put(o));
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
    });
  }
  async function clear(store) { return reqP(tx(store, "readwrite").clear()); }
  async function imagesByProduct(productId) {
    return reqP(tx("images").index("productId").getAll(productId));
  }

  /* ID 발급: meta.counters = {store:N, product:N, image:N, candidate:N} */
  async function nextId(prefix) {
    const rec = (await get("meta", "counters")) || { key: "counters", store: 0, product: 0, image: 0, candidate: 0 };
    rec[prefix] = (rec[prefix] || 0) + 1;
    await put("meta", rec);
    const pad = String(rec[prefix]).padStart(4, "0");
    const map = { store: "S", product: "P", image: "IMG", candidate: "C" };
    return `${map[prefix]}-${pad}`;
  }

  /* 분류값: meta.taxonomy — 기본값과 병합 */
  async function getTaxonomy() {
    const rec = await get("meta", "taxonomy");
    const saved = rec ? rec.value : {};
    const merged = {};
    Object.keys(TAXONOMY_DEFAULTS).forEach(k => {
      merged[k] = (saved[k] && saved[k].length) ? saved[k] : [...TAXONOMY_DEFAULTS[k]];
    });
    return merged;
  }
  async function saveTaxonomy(taxonomy) {
    await put("meta", { key: "taxonomy", value: taxonomy });
  }

  /* 전체 백업/복원 */
  async function exportAll() {
    const [stores, products, images, candidates, taxonomy] = await Promise.all([
      getAll("stores"), getAll("products"), getAll("images"), getAll("candidates"), getTaxonomy()
    ]);
    const counters = await get("meta", "counters");
    return {
      program: "SEASIDE BREW 시장조사 시스템",
      version: 1,
      exportedAt: new Date().toISOString(),
      stores, products, images, candidates, taxonomy, counters
    };
  }
  async function importAll(data, { replace = false } = {}) {
    if (replace) {
      await Promise.all([clear("stores"), clear("products"), clear("images"), clear("candidates")]);
    }
    if (data.stores) await bulkPut("stores", data.stores);
    if (data.products) await bulkPut("products", data.products);
    if (data.images) await bulkPut("images", data.images);
    if (data.candidates) await bulkPut("candidates", data.candidates);
    if (data.taxonomy) await saveTaxonomy(data.taxonomy);
    if (data.counters) await put("meta", { ...data.counters, key: "counters" });
  }

  return { open, getAll, get, put, del, bulkPut, clear, imagesByProduct, nextId, getTaxonomy, saveTaxonomy, exportAll, importAll };
})();
