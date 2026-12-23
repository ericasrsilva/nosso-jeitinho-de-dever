// Liga o app ao Cloud Firestore quando config-firebase.js está preenchido.
// Oferece a mesma interface de armazenamento.js, com login e atualização em tempo real.
(() => {
  if (window.claude || !window.FIREBASE_CONFIG) return;
  const SDK = 'https://www.gstatic.com/firebasejs/12.12.0/firebase-';
  const LOGIN = { 'auth/invalid-credential': 'E-mail ou senha incorretos.', 'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'E-mail ou senha incorretos.', 'auth/invalid-email': 'E-mail inválido.', 'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.', 'auth/network-request-failed': 'Sem conexão. Tente de novo.', 'auth/operation-not-allowed': 'O login por e-mail e senha não está ativado no Firebase.' };
  let sair = null;

  function entrar(au, auth) {
    document.body.classList.add('fora');
    const tela = document.getElementById('tela');
    tela.innerHTML = `<div id="boas"><svg aria-hidden="true"><use href="#pato"/></svg><h1>Nosso jeitinho de dever</h1><p>Entre com o seu acesso para ver as contas de vocês.</p></div>
      <form class="larg form" id="fEntrar" style="margin:auto"><div><label for="e-mail">E-mail</label><input id="e-mail" type="email" autocomplete="username" required></div><div><label for="e-senha">Senha</label><input id="e-senha" type="password" autocomplete="current-password" required></div><p class="erro" role="alert"></p><div><button class="pri">Entrar</button></div></form>`;
    const f = document.getElementById('fEntrar');
    f.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      const bt = f.querySelector('button'), er = f.querySelector('.erro'); bt.disabled = true; er.textContent = '';
      try { await au.signInWithEmailAndPassword(auth, f.querySelector('#e-mail').value.trim(), f.querySelector('#e-senha').value); }
      catch (x) { er.textContent = LOGIN[x?.code] || 'Não foi possível entrar. Tente de novo.'; bt.disabled = false; }
    });
  }

  async function abre() {
    const [ap, au, fs] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(SDK + m + '.js')));
    const app = ap.initializeApp(window.FIREBASE_CONFIG), auth = au.getAuth(app);
    // Cópia local: abre sem internet e envia o que faltou quando ela volta
    const base = fs.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
    await new Promise(ok => {
      let dentro = false;
      au.onAuthStateChanged(auth, u => { if (u) { dentro = true; document.getElementById('tela').innerHTML = '<div class="larg vazio" role="status">Abrindo as contas…</div>'; ok(); } else if (dentro) location.reload(); else entrar(au, auth); });
    });
    sair = () => au.signOut(auth);
    const erro = e => ({ code: { 'permission-denied': 'sem_permissao', 'unavailable': 'unavailable', 'resource-exhausted': 'quota_exceeded' }[e?.code] || 'falha', message: String(e?.message || '') });
    // Sem internet a gravação fica na fila do aparelho: não segura a tela esperando o servidor
    const grava = p => { p.catch(() => {}); return Promise.race([p, new Promise(r => setTimeout(r, navigator.onLine ? 8000 : 300))]).catch(e => { throw erro(e); }); };
    const foto = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata });
    const OP = { includeMetadataChanges: true };
    return {
      doc(p) { const r = fs.doc(base, p); return { set: d => grava(fs.setDoc(r, d)), update: d => grava(fs.updateDoc(r, d)), delete: () => grava(fs.deleteDoc(r)), onSnapshot: (f, e) => fs.onSnapshot(r, OP, s => f(foto(s)), x => e?.(erro(x))) }; },
      collection(c) { return { onSnapshot: (f, e) => fs.onSnapshot(fs.collection(base, c), OP, s => f({ docs: s.docs.map(foto), size: s.size, empty: s.empty, metadata: s.metadata }), x => e?.(erro(x))) }; }
    };
  }
  const downloads = { async save({ filename, data }) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000); return { status: 'saved' };
  } };
  let banco;
  window.claude = {
    use: async n => n === 'downloads' ? downloads : n === 'db' ? (banco ||= abre().catch(e => { console.error(e); return null; })) : null,
    sair: () => sair?.()
  };
})();
