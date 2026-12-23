// Guarda os dados no navegador (localStorage) quando o app roda fora do Claude.
// Oferece a mesma interface usada pelo app: doc(), collection() e onSnapshot().
(() => {
  if (window.claude) return;
  const CHAVE = 'jeitinho-de-dever', ouvintes = new Set(), avisa = () => ouvintes.forEach(f => f());
  const le = () => JSON.parse(localStorage.getItem(CHAVE) || '{}');
  const grava = o => { try { localStorage.setItem(CHAVE, JSON.stringify(o)); } catch { throw { code: 'quota_exceeded', message: 'Sem espaço no navegador' }; } setTimeout(avisa); };
  const foto = (id, d) => ({ id, exists: !!d, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } });
  const ouve = f => { ouvintes.add(f); setTimeout(f); return () => ouvintes.delete(f); };
  addEventListener('storage', e => { if (e.key === CHAVE) avisa(); }); // outra aba do mesmo navegador
  const db = {
    doc: p => ({
      async set(d) { const o = le(); o[p] = d; grava(o); },
      async update(d) { const o = le(); if (!o[p]) throw { code: 'unavailable' }; Object.assign(o[p], d); grava(o); },
      async delete() { const o = le(); delete o[p]; grava(o); },
      onSnapshot: f => ouve(() => f(foto(p, le()[p])))
    }),
    collection: c => ({ onSnapshot: f => ouve(() => { const o = le(), docs = Object.keys(o).filter(k => k.startsWith(c + '/')).sort().map(k => foto(k.slice(c.length + 1), o[k])); f({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } }); }) })
  };
  const downloads = { async save({ filename, data }) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000); return { status: 'saved' };
  } };
  navigator.storage?.persist?.();
  window.claude = { use: async n => ({ db, downloads })[n] ?? null };
})();
