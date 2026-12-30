/* ==========================================================================
   A.A.A. ARCÁDIA (CHAPA OLIMPO) — CLOUD SYNC (Firebase Modular Web SDK v10)
   Carregamento dinâmico via CDN oficial gstatic (zero build / GitHub Pages ready)
   ========================================================================== */
(function () {
  'use strict';

  const SDK_VERSION = '10.14.1';
  const LOCAL_CONFIG_KEY = 'arcadia_firebase_config_v1';

  const state = {
    sdk: null,
    app: null,
    auth: null,
    db: null,
    config: null,
    configSource: 'none', // 'file' | 'local' | 'none'
    status: 'offline',    // 'offline' | 'loading' | 'signed_out' | 'unverified' | 'unauthorized' | 'connected' | 'error'
    user: null,
    member: null,
    members: [],
    errorMessage: '',
    unsubAuth: null,
    unsubEvents: null,
    unsubMembers: null,
    callbacks: {
      onStateChange: function () {},
      onEventsSnapshot: function () {},
      onMembersSnapshot: function () {}
    }
  };

  function getConfig() {
    if (window.ARCADIA_FIREBASE_CONFIG && typeof window.ARCADIA_FIREBASE_CONFIG === 'object' && window.ARCADIA_FIREBASE_CONFIG.projectId) {
      state.configSource = 'file';
      return window.ARCADIA_FIREBASE_CONFIG;
    }
    try {
      const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.apiKey && parsed.authDomain && parsed.projectId) {
          state.configSource = 'local';
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Falha ao ler firebaseConfig salvo localmente:', e);
    }
    state.configSource = 'none';
    return null;
  }

  function parseConfigInput(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;

    // 1. Try direct JSON parse
    try {
      const obj = JSON.parse(text);
      if (obj && obj.apiKey && obj.authDomain && obj.projectId) {
        return pickConfigFields(obj);
      }
    } catch (_) {
      // Fallback to JS snippet extraction
    }

    // 2. Extract fields from Firebase Console JS snippet (const firebaseConfig = { ... })
    const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'];
    const extracted = {};
    keys.forEach(k => {
      const re = new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`);
      const m = text.match(re);
      if (m && m[1]) {
        extracted[k] = m[1].trim();
      }
    });

    if (extracted.apiKey && extracted.authDomain && extracted.projectId) {
      return extracted;
    }
    return null;
  }

  function pickConfigFields(obj) {
    const out = {};
    ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId', 'measurementId'].forEach(k => {
      if (obj[k] != null && String(obj[k]).trim()) {
        out[k] = String(obj[k]).trim();
      }
    });
    return out;
  }

  function saveLocalConfig(cfg) {
    const clean = pickConfigFields(cfg);
    if (!clean.apiKey || !clean.authDomain || !clean.projectId) {
      throw new Error('Configuração incompleta. Informe apiKey, authDomain e projectId.');
    }
    localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(clean));
    state.config = clean;
    state.configSource = 'local';
  }

  function clearLocalConfig() {
    localStorage.removeItem(LOCAL_CONFIG_KEY);
    cleanupListeners();
    if (state.configSource === 'local') {
      state.config = null;
      state.configSource = 'none';
      state.status = 'offline';
      state.user = null;
      state.member = null;
      state.members = [];
      emitState();
    }
  }

  function emitState() {
    if (typeof state.callbacks.onStateChange === 'function') {
      state.callbacks.onStateChange(getSnapshotState());
    }
  }

  function getSnapshotState() {
    return {
      status: state.status,
      configSource: state.configSource,
      projectId: state.config ? state.config.projectId : '',
      user: state.user ? {
        uid: state.user.uid,
        email: state.user.email || '',
        displayName: state.user.displayName || '',
        photoURL: state.user.photoURL || '',
        emailVerified: Boolean(state.user.emailVerified)
      } : null,
      member: state.member ? { ...state.member } : null,
      members: state.members.slice(),
      errorMessage: state.errorMessage || '',
      isFileProtocol: location.protocol === 'file:'
    };
  }

  function cleanupListeners() {
    if (typeof state.unsubEvents === 'function') {
      try { state.unsubEvents(); } catch (_) {}
      state.unsubEvents = null;
    }
    if (typeof state.unsubMembers === 'function') {
      try { state.unsubMembers(); } catch (_) {}
      state.unsubMembers = null;
    }
  }

  async function loadSdk() {
    if (state.sdk) return state.sdk;
    const base = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    state.sdk = { appMod, authMod, fsMod };
    return state.sdk;
  }

  function translateAuthError(err) {
    const code = (err && err.code) || '';
    if (code === 'auth/unauthorized-domain') {
      const host = location.hostname || 'seu-dominio';
      return `Domínio "${host}" não autorizado para Login Google. No Firebase Console, vá em Authentication → Settings → Authorized domains e adicione "${host}" (sem https://).`;
    }
    if (code === 'auth/popup-closed-by-user') return 'Janela de login fechada antes de concluir.';
    if (code === 'auth/popup-blocked') return 'Pop-up bloqueado pelo navegador. Libere pop-ups para este site e tente novamente.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'E-mail ou senha incorretos.';
    }
    if (code === 'auth/invalid-email') return 'E-mail inválido.';
    if (code === 'auth/too-many-requests') return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.';
    if (code === 'auth/operation-not-allowed') return 'Este método de login ainda não foi ativado no Firebase Console (Authentication → Sign-in method).';
    if (code === 'auth/network-request-failed') return 'Sem conexão com a internet para autenticar.';
    return (err && err.message) ? err.message : 'Erro ao conectar com o Firebase.';
  }

  async function init(callbacks) {
    if (callbacks) {
      state.callbacks = { ...state.callbacks, ...callbacks };
    }

    const cfg = getConfig();
    if (!cfg) {
      state.config = null;
      state.status = 'offline';
      state.errorMessage = '';
      emitState();
      return;
    }

    if (location.protocol === 'file:') {
      state.config = cfg;
      state.status = 'offline';
      state.errorMessage = 'Para ativar a nuvem em tempo real, abra pelo GitHub Pages ou localhost (não diretamente via file://).';
      emitState();
      return;
    }

    state.config = cfg;
    state.status = 'loading';
    state.errorMessage = '';
    emitState();

    try {
      const { appMod, authMod, fsMod } = await loadSdk();
      // Reuse existing app if already initialized with same config
      if (!state.app) {
        const existingApps = appMod.getApps();
        state.app = existingApps.length ? existingApps[0] : appMod.initializeApp(cfg);
        state.auth = authMod.getAuth(state.app);
        state.db = fsMod.getFirestore(state.app);
        // Complete pending mobile redirect login if returning from Google OAuth
        if (typeof authMod.getRedirectResult === 'function') {
          authMod.getRedirectResult(state.auth).catch(err => {
            console.warn('Redirect sign-in result warning:', err);
            if (err && err.code) {
              state.errorMessage = translateAuthError(err);
              emitState();
            }
          });
        }
      }

      if (typeof state.unsubAuth === 'function') {
        state.unsubAuth();
      }

      state.unsubAuth = authMod.onAuthStateChanged(state.auth, async (user) => {
        await handleAuthUser(user);
      });
    } catch (err) {
      console.error('Erro ao inicializar Firebase:', err);
      state.status = 'error';
      state.errorMessage = translateAuthError(err);
      emitState();
    }
  }

  async function reconnectWithLocalConfig(rawText) {
    const parsed = parseConfigInput(rawText);
    if (!parsed) {
      throw new Error('Não reconheci o firebaseConfig. Cole o objeto completo contendo apiKey, authDomain e projectId.');
    }
    saveLocalConfig(parsed);
    // Reset app instance cleanly only by reloading if a different app was already initialized
    if (state.app) {
      location.reload();
      return;
    }
    await init(state.callbacks);
  }

  async function handleAuthUser(user) {
    cleanupListeners();
    state.user = user || null;
    state.member = null;
    state.members = [];
    state.errorMessage = '';

    if (!user) {
      state.status = 'signed_out';
      emitState();
      return;
    }

    if (!user.emailVerified) {
      state.status = 'unverified';
      emitState();
      return;
    }

    const emailLower = (user.email || '').toLowerCase();
    const { fsMod } = state.sdk;

    try {
      const memberRef = fsMod.doc(state.db, 'board_members', emailLower);
      const snap = await fsMod.getDoc(memberRef);

      if (!snap.exists()) {
        state.status = 'unauthorized';
        emitState();
        return;
      }

      const memberData = snap.data() || {};
      const userPhoto = (user.photoURL && /^https:\/\//i.test(user.photoURL))
        ? String(user.photoURL).slice(0, 500)
        : '';
      state.member = {
        email: emailLower,
        ...memberData,
        photoURL: memberData.photoURL || userPhoto || ''
      };
      state.status = 'connected';
      emitState();

      // Sync institutional/Google profile photo (non-blocking)
      if (userPhoto && userPhoto !== (memberData.photoURL || '')) {
        fsMod.updateDoc(memberRef, {
          photoURL: userPhoto,
          updatedAt: new Date().toISOString()
        }).catch(() => {});
      }

      // Subscribe to events in real time
      const eventsCol = fsMod.collection(state.db, 'events');
      state.unsubEvents = fsMod.onSnapshot(
        eventsCol,
        (snapshot) => {
          const list = [];
          snapshot.forEach(docSnap => {
            const data = docSnap.data() || {};
            list.push({ ...data, id: data.id || docSnap.id });
          });
          state.callbacks.onEventsSnapshot(list);
        },
        (err) => {
          console.error('Erro no snapshot de eventos:', err);
          state.errorMessage = 'Falha na sincronização de eventos: ' + (err.message || err.code);
          emitState();
        }
      );

      // Subscribe to authorized board members list
      const membersCol = fsMod.collection(state.db, 'board_members');
      state.unsubMembers = fsMod.onSnapshot(
        membersCol,
        (snapshot) => {
          const members = [];
          snapshot.forEach(docSnap => {
            const d = docSnap.data() || {};
            members.push({ email: docSnap.id, ...d });
          });
          members.sort((a, b) => {
            if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
            return (a.name || a.email).localeCompare(b.name || b.email, 'pt-BR');
          });
          state.members = members;
          const self = members.find(m => m.email === emailLower);
          if (self) state.member = self;
          state.callbacks.onMembersSnapshot(members);
          emitState();
        },
        (err) => {
          console.warn('Erro ao ouvir board_members:', err);
        }
      );
    } catch (err) {
      console.error('Erro ao checar permissão em board_members:', err);
      if (err && (err.code === 'permission-denied' || err.code === 'PERMISSION_DENIED')) {
        state.status = 'unauthorized';
      } else {
        state.status = 'error';
        state.errorMessage = err && err.message ? err.message : 'Erro ao validar acesso no Firestore.';
      }
      emitState();
    }
  }

  function sanitizeEventForFirestore(ev) {
    const allowedCategories = ['campeonato', 'treino', 'festa', 'cultural', 'diretoria', 'marketing', 'geral'];
    const allowedStatuses = ['planejado', 'em_producao', 'confirmado', 'concluido', 'cancelado'];
    const allowedPriorities = ['alta', 'media', 'baixa'];
    const dateRe = /^\d{4}-\d{2}-\d{2}$/;
    const timeRe = /^\d{2}:\d{2}$/;

    const clampStr = (v, max) => String(v == null ? '' : v).slice(0, max);
    const cleanDate = (v) => (typeof v === 'string' && dateRe.test(v)) ? v : '';
    const cleanTime = (v) => (typeof v === 'string' && timeRe.test(v)) ? v : '';

    const updatedBy = state.member
      ? clampStr(
          state.member.name
            ? `${state.member.name} (${state.member.directorate || 'Chapa Olimpo'})`
            : state.member.email,
          120
        )
      : (state.user ? clampStr(state.user.displayName || state.user.email, 120) : '');

    return {
      id: clampStr(ev.id, 120),
      title: clampStr((ev.title || 'Sem título').trim(), 140) || 'Sem título',
      category: allowedCategories.includes(ev.category) ? ev.category : 'diretoria',
      status: allowedStatuses.includes(ev.status) ? ev.status : 'planejado',
      priority: allowedPriorities.includes(ev.priority) ? ev.priority : 'media',
      startDate: cleanDate(ev.startDate) || '2027-01-01',
      endDate: cleanDate(ev.endDate),
      startTime: cleanTime(ev.startTime),
      endTime: cleanTime(ev.endTime),
      deadline: cleanDate(ev.deadline),
      location: clampStr(ev.location, 140),
      directorate: clampStr(ev.directorate, 80),
      owner: clampStr(ev.owner, 100),
      budgetCost: Math.min(10000000, Math.max(0, Number(ev.budgetCost) || 0)),
      budgetRevenue: Math.min(10000000, Math.max(0, Number(ev.budgetRevenue) || 0)),
      tags: Array.isArray(ev.tags) ? ev.tags.slice(0, 15).map(t => clampStr(t, 40)) : [],
      description: clampStr(ev.description, 2000),
      internalNotes: clampStr(ev.internalNotes, 2000),
      checklist: Array.isArray(ev.checklist)
        ? ev.checklist.slice(0, 40).map(item => ({
            id: clampStr(item.id || ('chk-' + Math.random().toString(36).slice(2, 8)), 40),
            text: clampStr(item.text, 160),
            done: Boolean(item.done)
          }))
        : [],
      seriesId: clampStr(ev.seriesId, 80),
      updatedBy,
      updatedAt: new Date().toISOString()
    };
  }

  async function saveEvent(ev) {
    if (!isConnected()) return false;
    const { fsMod } = state.sdk;
    const clean = sanitizeEventForFirestore(ev);
    await fsMod.setDoc(fsMod.doc(state.db, 'events', clean.id), clean);
    return true;
  }

  async function saveManyEvents(eventsList) {
    if (!isConnected() || !eventsList.length) return false;
    const { fsMod } = state.sdk;
    const chunkSize = 400;
    for (let i = 0; i < eventsList.length; i += chunkSize) {
      const batch = fsMod.writeBatch(state.db);
      eventsList.slice(i, i + chunkSize).forEach(ev => {
        const clean = sanitizeEventForFirestore(ev);
        batch.set(fsMod.doc(state.db, 'events', clean.id), clean);
      });
      await batch.commit();
    }
    return true;
  }

  async function deleteEvent(eventId) {
    if (!isConnected()) return false;
    const { fsMod } = state.sdk;
    await fsMod.deleteDoc(fsMod.doc(state.db, 'events', eventId));
    return true;
  }

  async function clearAllEvents(ids) {
    if (!isConnected() || !ids.length) return false;
    const { fsMod } = state.sdk;
    const chunkSize = 400;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const batch = fsMod.writeBatch(state.db);
      ids.slice(i, i + chunkSize).forEach(id => {
        batch.delete(fsMod.doc(state.db, 'events', id));
      });
      await batch.commit();
    }
    return true;
  }

  async function addBoardMember({ email, name, directorate, role }) {
    if (!isConnected()) throw new Error('Conecte-se à nuvem primeiro.');
    const emailLower = String(email || '').trim().toLowerCase();
    if (!emailLower || !emailLower.includes('@')) {
      throw new Error('Informe um e-mail válido.');
    }
    const cleanDir = String(directorate || 'Presidente').trim().slice(0, 80);
    // Somente Presidente e Vice-presidente recebem permissão de admin
    const cleanRole = (cleanDir === 'Presidente' || cleanDir === 'Vice-presidente') ? 'admin' : 'diretor';
    const cleanName = String(name || emailLower.split('@')[0]).trim().slice(0, 100) || emailLower;
    const { fsMod } = state.sdk;
    const nowIso = new Date().toISOString();
    const existing = state.members.find(m => m.email === emailLower);
    const preservedPhoto = (existing && existing.photoURL && /^https:\/\//i.test(existing.photoURL))
      ? existing.photoURL.slice(0, 500)
      : '';

    await fsMod.setDoc(fsMod.doc(state.db, 'board_members', emailLower), {
      email: emailLower,
      name: cleanName,
      role: cleanRole,
      directorate: cleanDir,
      photoURL: preservedPhoto,
      addedBy: (state.member && state.member.email) || '',
      createdAt: nowIso,
      updatedAt: nowIso
    });
  }

  async function removeBoardMember(emailLower) {
    if (!isConnected()) throw new Error('Conecte-se à nuvem primeiro.');
    const target = String(emailLower || '').toLowerCase();
    if (state.member && state.member.email === target) {
      throw new Error('Você não pode remover a própria conta de administrador.');
    }
    const { fsMod } = state.sdk;
    await fsMod.deleteDoc(fsMod.doc(state.db, 'board_members', target));
  }

  function isInAppBrowser() {
    const ua = navigator.userAgent || '';
    return /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger/i.test(ua);
  }

  async function signInWithGoogle() {
    if (!state.auth || !state.sdk) throw new Error('Firebase ainda não inicializado.');
    if (isInAppBrowser()) {
      throw new Error('Navegador interno (WhatsApp/Instagram) bloqueia o Login Google. Toque nos 3 pontinhos e escolha "Abrir no Chrome/Safari".');
    }
    const { authMod } = state.sdk;
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await authMod.signInWithPopup(state.auth, provider);
    } catch (err) {
      const code = (err && err.code) || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await authMod.signInWithRedirect(state.auth, provider);
        return;
      }
      throw new Error(translateAuthError(err));
    }
  }

  async function signInWithEmail(email, password) {
    if (!state.auth || !state.sdk) throw new Error('Firebase ainda não inicializado.');
    const { authMod } = state.sdk;
    try {
      await authMod.signInWithEmailAndPassword(state.auth, String(email).trim(), String(password));
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async function sendPasswordReset(email) {
    if (!state.auth || !state.sdk) throw new Error('Firebase ainda não inicializado.');
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) throw new Error('Digite seu e-mail acima para receber o link de redefinição.');
    const { authMod } = state.sdk;
    try {
      await authMod.sendPasswordResetEmail(state.auth, cleanEmail);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async function resendVerificationEmail() {
    if (!state.auth || !state.auth.currentUser || !state.sdk) {
      throw new Error('Nenhum usuário conectado.');
    }
    const { authMod } = state.sdk;
    try {
      await authMod.sendEmailVerification(state.auth.currentUser);
    } catch (err) {
      throw new Error(translateAuthError(err));
    }
  }

  async function reloadCurrentUser() {
    if (!state.auth || !state.auth.currentUser) return;
    await state.auth.currentUser.reload();
    await handleAuthUser(state.auth.currentUser);
  }

  async function signOut() {
    if (!state.auth || !state.sdk) return;
    cleanupListeners();
    await state.sdk.authMod.signOut(state.auth);
  }

  function isConnected() {
    return state.status === 'connected' && Boolean(state.db);
  }

  function getFirebaseConfigFileText() {
    if (!state.config) return '';
    return [
      '// ==========================================================================',
      '// CONFIGURAÇÃO DO FIREBASE — A.A.A. ARCÁDIA (CHAPA OLIMPO)',
      '// ==========================================================================',
      'window.ARCADIA_FIREBASE_CONFIG = ' + JSON.stringify(state.config, null, 2) + ';',
      ''
    ].join('\n');
  }

  window.ArcadiaCloud = {
    init,
    getSnapshotState,
    isConnected,
    parseConfigInput,
    reconnectWithLocalConfig,
    clearLocalConfig,
    getFirebaseConfigFileText,
    signInWithGoogle,
    signInWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    reloadCurrentUser,
    signOut,
    saveEvent,
    saveManyEvents,
    deleteEvent,
    clearAllEvents,
    addBoardMember,
    removeBoardMember
  };
})();
