// ========================================================
// MELOMANIAK - APLICACIÓN DE VALORACIÓN DE DISCOS
// ========================================================

const COUNTRIES = [
  { name: 'España', code: 'ES', flag: '🇪🇸' },
  { name: 'Reino Unido', code: 'GB', flag: '🇬🇧' },
  { name: 'Estados Unidos', code: 'US', flag: '🇺🇸' },
  { name: 'Alemania', code: 'DE', flag: '🇩🇪' },
  { name: 'Argentina', code: 'AR', flag: '🇦🇷' },
  { name: 'Australia', code: 'AU', flag: '🇦🇺' },
  { name: 'Bélgica', code: 'BE', flag: '🇧🇪' },
  { name: 'Brasil', code: 'BR', flag: '🇧🇷' },
  { name: 'Canadá', code: 'CA', flag: '🇨🇦' },
  { name: 'Chile', code: 'CL', flag: '🇨🇱' },
  { name: 'Colombia', code: 'CO', flag: '🇨🇴' },
  { name: 'Dinamarca', code: 'DK', flag: '🇩🇰' },
  { name: 'Eslovenia', code: 'SI', flag: '🇸🇮' },
  { name: 'Finlandia', code: 'FI', flag: '🇫🇮' },
  { name: 'Francia', code: 'FR', flag: '🇫🇷' },
  { name: 'Grecia', code: 'GR', flag: '🇬🇷' },
  { name: 'Irlanda', code: 'IE', flag: '🇮🇪' },
  { name: 'Italia', code: 'IT', flag: '🇮🇹' },
  { name: 'Japón', code: 'JP', flag: '🇯🇵' },
  { name: 'México', code: 'MX', flag: '🇲🇽' },
  { name: 'Noruega', code: 'NO', flag: '🇳🇴' },
  { name: 'Países Bajos', code: 'NL', flag: '🇳🇱' },
  { name: 'Rusia', code: 'RU', flag: '🇷🇺' },
  { name: 'Sudáfrica', code: 'ZA', flag: '🇿🇦' },
  { name: 'Suecia', code: 'SE', flag: '🇸🇪' },
  { name: 'Suiza', code: 'CH', flag: '🇨🇭' },
  { name: 'Uruguay', code: 'UY', flag: '🇺🇾' },
  { name: 'Otro', code: 'XX', flag: '🌐' }
];

const DEFAULT_COVER = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiMyMjIiLz48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0MCIgZmlsbD0iIzExMSIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjE0IiBmaWxsPSIjZjU5ZTBiIi8+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNCIgZmlsbD0iIzExMSIvPjwvc3ZnPg==';

const DEFAULT_ARTIST_IMAGE = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%231e293b"/><circle cx="50" cy="38" r="20" fill="%238b5cf6" opacity="0.85"/><path d="M22 84 C22 64 35 58 50 58 C65 58 78 64 78 84 Z" fill="%238b5cf6" opacity="0.85"/><circle cx="75" cy="75" r="14" fill="%23f59e0b"/><path d="M75 69 L75 81 M69 75 L81 75" stroke="%23111" stroke-width="2.5" stroke-linecap="round"/></svg>';

function getCoverUrl(url) {
  return (url && typeof url === 'string' && url.trim()) ? url.trim() : DEFAULT_COVER;
}

function handleCoverError(img) {
  if (!img) return;
  img.onerror = null;
  img.src = DEFAULT_COVER;
}
window.handleCoverError = handleCoverError;

function handleArtistImageError(img) {
  if (!img) return;
  img.onerror = null;
  img.src = DEFAULT_ARTIST_IMAGE;
}
window.handleArtistImageError = handleArtistImageError;

// Estado global de la aplicación
const state = {
  albums: [],
  editingId: null,
  activeTab: 'artists', // Pestaña principal al abrir la aplicación
  searchQuery: '',
  sortBy: 'artist-asc',
  filterCountry: 'all',
  filterScore: 'all',
  filterYear: 'all',
  catalogViewMode: localStorage.getItem('discoteca_catalog_view_mode') || 'compact',
  serverAvailable: false,
  formIsUnrated: false,
  artistsSearchQuery: '',
  artistsSortBy: 'name-asc',
  artistsFilterCountry: 'all',
  openArtistGroups: new Set(),
  supabase: null,
  supabaseConnected: false,
  supabaseChannel: null,
  suppressRealtimeUntil: 0,
  isSyncingFromSupabase: false,
  recentLocalWriteIds: new Map(),
  groupsBySafeKey: {}
};

function markRecentLocalWrite(ids, durationMs = 15000) {
  const now = Date.now();
  const expiry = now + durationMs;
  state.suppressRealtimeUntil = Math.max(state.suppressRealtimeUntil, now + 6000);
  if (Array.isArray(ids)) {
    ids.forEach(id => {
      if (id) state.recentLocalWriteIds.set(String(id), expiry);
    });
  }
  // Limpieza periódica de entradas expiradas
  if (state.recentLocalWriteIds.size > 300) {
    for (const [k, exp] of state.recentLocalWriteIds.entries()) {
      if (exp < now) state.recentLocalWriteIds.delete(k);
    }
  }
}

function isRecentLocalWrite(id) {
  if (!id) return false;
  const key = String(id);
  const exp = state.recentLocalWriteIds.get(key);
  if (!exp) return false;
  if (Date.now() > exp) {
    state.recentLocalWriteIds.delete(key);
    return false;
  }
  return true;
}

function compressImageFile(file, maxDim = 600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error al leer la imagen'));
    reader.onload = (event) => {
      const originalDataUrl = event.target.result;
      if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || originalDataUrl.length < 110000) {
        resolve(originalDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(originalDataUrl);
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          resolve(originalDataUrl);
          return;
        }
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(originalDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed.length < originalDataUrl.length ? compressed : originalDataUrl);
        } catch (_) {
          resolve(originalDataUrl);
        }
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// ========================================================
// INICIALIZACIÓN Y SEGURIDAD (AUTH)
// ========================================================
function getAuthConfig() {
  const cfg = window.SUPABASE_CONFIG || {};
  const requireAuth = cfg.requireAuth === true || localStorage.getItem('discoteca_require_auth') === 'true';
  const authEmail = (cfg.authEmail || localStorage.getItem('discoteca_auth_email') || '').trim();
  return { requireAuth, authEmail };
}

function showAuthLockScreen(errorMsg = '') {
  document.body.classList.add('app-locked');
  const overlay = document.getElementById('authLockOverlay');
  const emailGroup = document.getElementById('authEmailGroup');
  const emailInput = document.getElementById('authEmailInput');
  const savedNotice = document.getElementById('authSavedEmailNotice');
  const savedText = document.getElementById('authSavedEmailText');
  const passInput = document.getElementById('authPasswordInput');
  const errBox = document.getElementById('authErrorMsg');

  const { authEmail } = getAuthConfig();

  if (authEmail) {
    if (emailInput) emailInput.value = authEmail;
    if (emailGroup) emailGroup.style.display = 'none';
    if (savedText) savedText.textContent = authEmail;
    if (savedNotice) savedNotice.style.display = 'flex';
  } else {
    if (emailGroup) emailGroup.style.display = 'block';
    if (savedNotice) savedNotice.style.display = 'none';
  }

  if (errBox) {
    if (errorMsg) {
      errBox.textContent = errorMsg;
      errBox.style.display = 'block';
    } else {
      errBox.style.display = 'none';
      errBox.textContent = '';
    }
  }

  if (overlay) overlay.classList.add('active');
  setTimeout(() => {
    if (authEmail && passInput) passInput.focus();
    else if (emailInput) emailInput.focus();
  }, 50);
}

function hideAuthLockScreen() {
  document.body.classList.remove('app-locked');
  const overlay = document.getElementById('authLockOverlay');
  if (overlay) overlay.classList.remove('active');
  const passInput = document.getElementById('authPasswordInput');
  if (passInput) passInput.value = '';
  const btnLock = document.getElementById('btnLockApp');
  const { requireAuth } = getAuthConfig();
  if (btnLock) btnLock.style.display = requireAuth ? 'inline-flex' : 'none';
}

function setupAuthEvents() {
  const form = document.getElementById('authLoginForm');
  const btnSwitchEmail = document.getElementById('btnSwitchAuthEmail');
  const btnTogglePass = document.getElementById('btnToggleAuthPassword');
  const passInput = document.getElementById('authPasswordInput');

  if (btnSwitchEmail) {
    btnSwitchEmail.addEventListener('click', () => {
      const emailGroup = document.getElementById('authEmailGroup');
      const savedNotice = document.getElementById('authSavedEmailNotice');
      const emailInput = document.getElementById('authEmailInput');
      if (emailGroup) emailGroup.style.display = 'block';
      if (savedNotice) savedNotice.style.display = 'none';
      if (emailInput) emailInput.focus();
    });
  }

  if (btnTogglePass && passInput) {
    btnTogglePass.addEventListener('click', () => {
      const isPass = passInput.type === 'password';
      passInput.type = isPass ? 'text' : 'password';
      btnTogglePass.textContent = isPass ? '🙈' : '👁️';
    });
  }

  if (form) {
    form.addEventListener('submit', handleAuthLoginSubmit);
  }
}

async function handleAuthLoginSubmit(e) {
  e.preventDefault();
  const emailInput = document.getElementById('authEmailInput');
  const passInput = document.getElementById('authPasswordInput');
  const errBox = document.getElementById('authErrorMsg');
  const submitBtn = document.getElementById('btnAuthLoginSubmit');

  const { authEmail } = getAuthConfig();
  const email = (emailInput ? emailInput.value.trim() : '') || authEmail;
  const password = passInput ? passInput.value : '';

  if (!email) {
    if (errBox) {
      errBox.textContent = 'Introduce tu correo electrónico.';
      errBox.style.display = 'block';
    }
    return;
  }
  if (!password) {
    if (errBox) {
      errBox.textContent = 'Introduce tu contraseña.';
      errBox.style.display = 'block';
    }
    return;
  }

  if (!state.supabase) {
    const { url, anonKey } = getSupabaseCredentials();
    if (!url || !anonKey || typeof window.supabase === 'undefined') {
      if (errBox) {
        errBox.textContent = 'No hay conexión configurada con Supabase en este navegador.';
        errBox.style.display = 'block';
      }
      return;
    }
    state.supabase = window.supabase.createClient(url.replace(/\/+$/, ''), anonKey);
  }

  if (errBox) errBox.style.display = 'none';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verificando...';
  }

  try {
    const { data, error } = await state.supabase.auth.signInWithPassword({ email, password });
    if (error || !data || !data.session) {
      if (errBox) {
        errBox.textContent = 'Contraseña o correo incorrectos.';
        errBox.style.display = 'block';
      }
      return;
    }

    localStorage.setItem('discoteca_auth_email', email);
    state.authSession = data.session;
    hideAuthLockScreen();

    await initSupabase();
    await loadAlbumsData();
    renderAllViews();
    showToast('¡Sesión iniciada correctamente!', 'success');
  } catch (err) {
    if (errBox) {
      errBox.textContent = 'Error de conexión al verificar la contraseña.';
      errBox.style.display = 'block';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '🔓 Entrar a Melomaniak';
    }
  }
}

async function lockAppAndSignOut() {
  if (state.supabase) {
    try {
      await state.supabase.auth.signOut();
    } catch (_) {}
  }
  state.authSession = null;
  state.supabaseConnected = false;
  if (state.supabaseChannel && state.supabase) {
    try {
      await state.supabase.removeChannel(state.supabaseChannel);
    } catch (_) {}
    state.supabaseChannel = null;
  }
  showAuthLockScreen('');
}

document.addEventListener('DOMContentLoaded', async () => {
  setupNavigation();
  setupCountrySelect();
  setupFormEvents();
  setupArtistsEvents();
  setupCatalogEvents();
  setupModalEvents();
  setupAuthEvents();
  setDefaultDates();

  const { requireAuth } = getAuthConfig();
  if (requireAuth) {
    showAuthLockScreen('');
  }

  // Configurar input de importación JSON
  const jsonFileInput = document.getElementById('jsonFileInput');
  if (jsonFileInput) {
    jsonFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) handleJsonFileImport(file);
    });
  }

  // Inicializar canciones mínimas para el formulario
  initDefaultTrackRows(4);

  // Inicializar Supabase (si requiere Auth o detecta tabla protegida, se detiene hasta iniciar sesión)
  const ready = await initSupabase();

  const authCfgAfterInit = getAuthConfig();
  if (authCfgAfterInit.requireAuth && !state.authSession) {
    return;
  }

  if (authCfgAfterInit.requireAuth && state.authSession) {
    hideAuthLockScreen();
  }

  // Cargar datos
  await loadAlbumsData();
  renderAllViews();
});

function normalizeCountryStr(str) {
  return (str || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function getCountryMeta(countryName) {
  const raw = (countryName || '').trim();
  if (!raw) return { name: 'Desconocido', code: 'XX', flag: '🌐' };

  // 1. Coincidencia exacta insensible a mayúsculas
  const found = COUNTRIES.find(c => c.name.toLowerCase() === raw.toLowerCase());
  if (found) return found;

  // 2. Coincidencia sin tildes (ej: Belgica -> Bélgica, Sudafrica -> Sudáfrica)
  const norm = normalizeCountryStr(raw);
  const foundNorm = COUNTRIES.find(c => normalizeCountryStr(c.name) === norm);
  if (foundNorm) return foundNorm;

  return { name: raw, code: 'XX', flag: '🌐' };
}

function getComputableCount(alb) {
  if (!alb || !Array.isArray(alb.tracks)) return 0;
  return alb.tracks.filter(t => !t.isExcluded).length;
}

function getSafeArtistKey(name) {
  try {
    return 'art_' + btoa(encodeURIComponent(name || '')).replace(/[^a-zA-Z0-9]/g, '_');
  } catch (_) {
    return 'art_' + String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '_');
  }
}

function setDefaultDates() {
  const today = new Date().toISOString().split('T')[0];
  const reviewDateInput = document.getElementById('albumReviewDate');
  if (reviewDateInput && !reviewDateInput.value && !reviewDateInput.disabled) {
    reviewDateInput.value = today;
  }
}

function setNoReviewDateState(isNoDate) {
  const btn = document.getElementById('btnToggleNoReviewDate');
  const input = document.getElementById('albumReviewDate');
  const notice = document.getElementById('noReviewDateNotice');
  if (!btn || !input) return;

  if (isNoDate) {
    input.value = '';
    input.disabled = true;
    btn.classList.add('active');
    btn.innerHTML = '✓ Sin fecha de valoración';
    btn.title = 'Haz clic para volver a asignar una fecha';
    if (notice) notice.style.display = 'block';
  } else {
    input.disabled = false;
    btn.classList.remove('active');
    btn.innerHTML = 'Sin fecha de valoración';
    btn.title = 'Marcar disco sin fecha de valoración';
    if (notice) notice.style.display = 'none';
    if (!input.value) {
      input.value = new Date().toISOString().split('T')[0];
    }
  }
}

function toggleNoReviewDate() {
  const input = document.getElementById('albumReviewDate');
  if (!input) return;
  const currentlyNoDate = input.disabled || !input.value;
  setNoReviewDateState(!currentlyNoDate);
}

function setUnratedAlbumState(isUnrated) {
  state.formIsUnrated = Boolean(isUnrated);
  const btn = document.getElementById('btnToggleUnratedAlbum');
  if (btn) {
    if (state.formIsUnrated) {
      btn.classList.add('active');
      btn.innerHTML = '✓ Disco Sin Valorar';
      btn.title = 'Haz clic para volver a valorar canciones con notas normales';
    } else {
      btn.classList.remove('active');
      btn.innerHTML = '⚪ Marcar Disco Sin Valorar';
      btn.title = 'Guardar este disco con todas sus canciones pero sin valorarlo (no computa en las medias de la discografía)';
    }
  }
  updateFormScoreAverage();
}

function toggleUnratedAlbum() {
  setUnratedAlbumState(!state.formIsUnrated);
}


function setupCountrySelect() {
  const select = document.getElementById('albumCountry');
  if (!select) return;

  select.innerHTML = '<option value="">-- Selecciona el país del grupo --</option>';
  COUNTRIES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = `${c.flag} ${c.name}`;
    select.appendChild(opt);
  });
}

// ========================================================
// INTEGRACIÓN CON SUPABASE & PERSISTENCIA DE DATOS
// ========================================================
function normalizeSupabaseUrl(rawUrl) {
  let url = (rawUrl || '').trim();
  if (!url) return '';
  // Si el usuario pega la URL de "Data API" que termina en /rest/v1/ o similar, extraer la URL base del proyecto
  url = url.replace(/\/rest\/v1\/?.*$/i, '');
  url = url.replace(/\/auth\/v1\/?.*$/i, '');
  url = url.replace(/\/storage\/v1\/?.*$/i, '');
  url = url.replace(/\/+$/, '');
  return url;
}

function getSupabaseCredentials() {
  const cfg = window.SUPABASE_CONFIG || {};
  const rawUrl = (cfg.url || localStorage.getItem('discoteca_supabase_url') || '').trim();
  const url = normalizeSupabaseUrl(rawUrl);
  const anonKey = (cfg.anonKey || localStorage.getItem('discoteca_supabase_anon_key') || '').trim();
  return { url, anonKey };
}

function updateSupabaseUI(status, message) {
  const dot = document.getElementById('supabaseStatusDot');
  const bannerDot = document.getElementById('supabaseBannerDot');
  const banner = document.getElementById('supabaseStatusBanner');
  const text = document.getElementById('supabaseStatusText');

  const dotClass = 'supabase-status-dot ' + (status === 'connected' ? 'connected' : status === 'error' ? 'error' : '');
  const bannerDotClass = 'supabase-status-dot large ' + (status === 'connected' ? 'connected' : status === 'error' ? 'error' : '');

  if (dot) dot.className = dotClass;
  if (bannerDot) bannerDot.className = bannerDotClass;
  if (banner) banner.className = 'supabase-status-banner ' + status;
  if (text && message) text.textContent = message;
}

async function initSupabase() {
  const { url, anonKey } = getSupabaseCredentials();

  if (!url || !anonKey) {
    state.supabase = null;
    state.supabaseConnected = false;
    updateSupabaseUI('disconnected', 'No conectado a Supabase (modo local)');
    return false;
  }

  if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
    console.warn('Librería de Supabase no cargada.');
    updateSupabaseUI('error', 'Librería Supabase no disponible (comprueba conexión)');
    return false;
  }

  try {
    const cleanUrl = url.replace(/\/+$/, '');
    if (!state.supabase) {
      state.supabase = window.supabase.createClient(cleanUrl, anonKey);
    }

    const { requireAuth } = getAuthConfig();
    if (requireAuth) {
      const { data: sessionData } = await state.supabase.auth.getSession();
      state.authSession = sessionData ? sessionData.session : null;
      if (!state.authSession) {
        state.supabaseConnected = false;
        updateSupabaseUI('disconnected', 'Bloqueado (inicia sesión con tu contraseña)');
        showAuthLockScreen('');
        return false;
      }
      hideAuthLockScreen();
    } else {
      const btnLock = document.getElementById('btnLockApp');
      if (btnLock) btnLock.style.display = 'none';
    }

    // Comprobar conexión haciendo una consulta ligera a la tabla albums
    const { data, error } = await state.supabase.from('albums').select('id').limit(1);

    if (error) {
      const errMsg = String(error.message || '');
      const isPermDenied = error.code === '42501' || /permission denied/i.test(errMsg);

      if (isPermDenied) {
        const { data: sessCheck } = await state.supabase.auth.getSession();
        if (!sessCheck || !sessCheck.session) {
          // La tabla ya está protegida en Supabase con supabase_security_lock.sql:
          // activar el modo protegido automáticamente y mostrar pantalla de contraseña.
          localStorage.setItem('discoteca_require_auth', 'true');
          state.authSession = null;
          state.supabaseConnected = false;
          updateSupabaseUI('disconnected', 'Base de datos protegida — inicia sesión con tu contraseña');
          showAuthLockScreen('');
          return false;
        }
      }

      console.warn('Error al verificar conexión con Supabase:', error);
      state.supabaseConnected = false;
      updateSupabaseUI('error', `Error: ${errMsg}`);
      return false;
    }

    state.supabaseConnected = true;
    updateSupabaseUI('connected', 'Conectado a Supabase (Sincronización activa)');

    // Habilitar Realtime optimizado (sin eco propio y con actualización directa por fila)
    try {
      if (state.supabaseChannel) {
        await state.supabase.removeChannel(state.supabaseChannel);
        state.supabaseChannel = null;
      }
      state.supabaseChannel = state.supabase
        .channel('public:albums_realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'albums' }, (payload) => {
          handleRealtimeAlbumChange(payload);
        })
        .subscribe();
    } catch (_) {}

    return true;
  } catch (err) {
    console.error('Error inicializando Supabase:', err);
    state.supabaseConnected = false;
    updateSupabaseUI('error', `Error: ${err.message}`);
    return false;
  }
}

function albumToSupabaseRow(album) {
  return {
    id: String(album.id),
    artist: String(album.artist || ''),
    title: String(album.title || ''),
    country: String(album.country || ''),
    country_code: String(album.countryCode || ''),
    is_complete_discography: Boolean(album.isCompleteDiscography),
    release_date: String(album.releaseDate || ''),
    release_year: album.releaseYear ? parseInt(album.releaseYear, 10) : null,
    review_date: String(album.reviewDate || ''),
    cover_url: String(album.coverUrl || ''),
    tracks: Array.isArray(album.tracks) ? album.tracks : [],
    average_rating: (album.averageRating !== null && album.averageRating !== undefined && !isNaN(album.averageRating)) ? parseFloat(album.averageRating) : null,
    is_unrated: Boolean(album.isUnrated),
    artist_image: String(album.artistImage || ''),
    updated_at: new Date().toISOString()
  };
}

function supabaseRowToAlbum(row) {
  return {
    id: row.id,
    artist: row.artist,
    title: row.title,
    country: row.country || '',
    countryCode: row.country_code || '',
    isCompleteDiscography: Boolean(row.is_complete_discography),
    releaseDate: row.release_date || '',
    releaseYear: row.release_year ? parseInt(row.release_year, 10) : null,
    reviewDate: row.review_date || '',
    coverUrl: row.cover_url || '',
    tracks: Array.isArray(row.tracks) ? row.tracks : [],
    averageRating: (row.average_rating !== null && row.average_rating !== undefined && !isNaN(row.average_rating)) ? parseFloat(row.average_rating) : null,
    isUnrated: Boolean(row.is_unrated),
    artistImage: row.artist_image || ''
  };
}

function syncArtistImagesFromAlbums() {
  try {
    const stored = JSON.parse(localStorage.getItem('discoteca_artist_images') || '{}');
    let changed = false;
    state.albums.forEach(a => {
      if (a.artist && a.artistImage) {
        const k = a.artist.trim().toLowerCase();
        if (!stored[k]) {
          stored[k] = a.artistImage;
          changed = true;
        }
      }
    });
    if (changed) {
      localStorage.setItem('discoteca_artist_images', JSON.stringify(stored));
    }
  } catch (_) {}
}

async function fetchAllAlbumsFromSupabase() {
  if (!state.supabase) return { data: null, error: new Error('Supabase no inicializado') };
  const pageSize = 1000;
  let allRows = [];
  let from = 0;

  while (true) {
    const { data, error } = await state.supabase
      .from('albums')
      .select('*')
      .range(from, from + pageSize - 1);

    if (error) return { data: null, error };
    if (!Array.isArray(data) || data.length === 0) break;

    allRows = allRows.concat(data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  return { data: allRows, error: null };
}

async function upsertAlbumsToSupabaseInBatches(albums, batchSize = 20) {
  if (!state.supabase || !Array.isArray(albums) || albums.length === 0) {
    return { error: null };
  }
  const rows = albums.map(albumToSupabaseRow);
  for (let i = 0; i < rows.length; i += batchSize) {
    state.suppressRealtimeUntil = Date.now() + 6000;
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await state.supabase.from('albums').upsert(chunk);
    if (error) return { error };
  }
  return { error: null };
}

function isLocalNodeHost() {
  const host = (window.location.hostname || '').toLowerCase();
  return window.location.protocol.startsWith('http') && (host === 'localhost' || host === '127.0.0.1' || host === '[::1]');
}

async function fetchLocalServerAlbums() {
  if (!window.location.protocol.startsWith('http')) {
    state.serverAvailable = false;
    return null;
  }
  try {
    const res = await fetch('/api/albums', { cache: 'no-cache' });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data)) {
        state.serverAvailable = true;
        return data;
      }
    }
  } catch (_) {}
  state.serverAvailable = false;
  return null;
}

async function loadAlbumsData() {
  // Leer lo que hay actualmente en localStorage
  const saved = localStorage.getItem('discoteca_albums');
  let localAlbums = [];
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) localAlbums = parsed;
    } catch (_) {}
  }

  // Detectar en paralelo si existe servidor Node local (sin bloquear si estamos en hosting estático)
  const serverPromise = fetchLocalServerAlbums();

  // 1. Si Supabase está conectado, cargar desde Supabase prioritariamente
  if (state.supabase && state.supabaseConnected) {
    try {
      const { data, error } = await fetchAllAlbumsFromSupabase();
      if (!error && Array.isArray(data) && data.length > 0) {
        const syncedOnce = localStorage.getItem('discoteca_supabase_synced_once') === 'true';
        // Protección: si aún no se ha completado la sincronización inicial y local tiene más discos,
        // no sobrescribir los discos locales silenciosamente.
        if (syncedOnce || data.length >= localAlbums.length) {
          state.albums = data.map(supabaseRowToAlbum);
          saveAlbumsLocally();
          syncArtistImagesFromAlbums();
          await serverPromise;
          return;
        }
      }
    } catch (e) {
      console.warn('Fallo al consultar Supabase, recurriendo a local:', e);
    }
  }

  // 2. Intentar cargar desde el servidor local API (si está disponible)
  const serverAlbums = (await serverPromise) || [];

  // PROTECCIÓN DE DATOS: Si localStorage tiene más discos que el servidor local,
  // nunca sobrescribir con la lista pequeña del servidor.
  if (localAlbums.length >= serverAlbums.length && localAlbums.length > 0) {
    state.albums = localAlbums;
    // Si el servidor local tenía menos discos, actualizar el archivo data/albums.json
    if (state.serverAvailable && localAlbums.length > serverAlbums.length) {
      saveAlbums(false);
    }
    syncArtistImagesFromAlbums();
    return;
  } else if (serverAlbums.length > 0) {
    state.albums = serverAlbums;
    saveAlbumsLocally();
    syncArtistImagesFromAlbums();
    return;
  } else if (localAlbums.length > 0) {
    state.albums = localAlbums;
    syncArtistImagesFromAlbums();
    return;
  }

  state.albums = [];
}

async function saveAlbums(showNotification = true, options = {}) {
  const { syncAlbums = null, skipSupabase = false } = options || {};
  saveAlbumsLocally();

  let supabaseSynced = false;
  const tasks = [];

  // 1. Sincronizar con Supabase solo los discos modificados (en paralelo con el servidor local)
  if (!skipSupabase && state.supabase && state.supabaseConnected) {
    const targetAlbums = Array.isArray(syncAlbums) ? syncAlbums : state.albums;
    if (targetAlbums.length > 0) {
      const targetIds = targetAlbums.map(a => a.id);
      markRecentLocalWrite(targetIds, 18000);
      tasks.push((async () => {
        try {
          let error = null;
          if (targetAlbums.length <= 20) {
            const rows = targetAlbums.map(albumToSupabaseRow);
            const res = await state.supabase.from('albums').upsert(rows);
            error = res.error;
          } else {
            const res = await upsertAlbumsToSupabaseInBatches(targetAlbums, 20);
            error = res.error;
          }
          if (!error) {
            supabaseSynced = true;
            localStorage.setItem('discoteca_supabase_synced_once', 'true');
          } else {
            console.warn('Error sincronizando con Supabase:', error);
          }
        } catch (err) {
          console.warn('Fallo de conexión al sincronizar con Supabase:', err);
        } finally {
          markRecentLocalWrite(targetIds, 6000);
        }
      })());
    }
  }

  // 2. Sincronizar con servidor local Node solo si fue detectado (o en localhost)
  if (state.serverAvailable || isLocalNodeHost()) {
    tasks.push((async () => {
      try {
        const res = await fetch('/api/albums', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state.albums)
        });
        if (res.ok) {
          state.serverAvailable = true;
        }
      } catch (e) {
        console.warn('Servidor local no disponible para sincronizar:', e);
      }
    })());
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }

  if (showNotification) {
    if (supabaseSynced) {
      showToast('¡Datos guardados y sincronizados con Supabase!', 'success');
    } else {
      showToast('¡Datos guardados correctamente!', 'success');
    }
  }
}

function saveAlbumsLocally() {
  try {
    localStorage.setItem('discoteca_albums', JSON.stringify(state.albums));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage (posible límite de espacio):', err);
  }
}

// ========================================================
// NAVEGACIÓN POR PESTAÑAS
// ========================================================
function setupNavigation() {
  const navButtons = document.querySelectorAll('.nav-btn');
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
  });

  document.querySelectorAll('.tab-content').forEach(tab => {
    tab.classList.toggle('active', tab.id === `tab-${tabId}`);
  });

  if (tabId === 'artists') {
    updateArtistsCountryFilter();
    renderArtists();
  } else if (tabId === 'catalog') {
    updateCatalogYearFilter();
    updateCountryFilterOptions();
    renderCatalog();
  } else if (tabId === 'discographies') {
    renderDiscographies();
  } else if (tabId === 'stats') {
    renderStats();
  }
}

function renderActiveView() {
  if (state.activeTab === 'artists') {
    updateArtistsCountryFilter();
    renderArtists();
  } else if (state.activeTab === 'catalog') {
    updateCatalogYearFilter();
    updateCountryFilterOptions();
    renderCatalog();
  } else if (state.activeTab === 'discographies') {
    renderDiscographies();
  } else if (state.activeTab === 'stats') {
    renderStats();
  }
}

function renderAllViews() {
  renderActiveView();
}

let realtimeSyncTimer = null;
let realtimeRenderTimer = null;

function scheduleActiveViewRefresh() {
  clearTimeout(realtimeRenderTimer);
  realtimeRenderTimer = setTimeout(() => {
    renderActiveView();
  }, 150);
}

function handleRealtimeAlbumChange(payload) {
  if (document.visibilityState !== 'visible') return;
  if (Date.now() < state.suppressRealtimeUntil) return;

  const eventType = payload && payload.eventType;
  const changedId = (payload && payload.new && payload.new.id) || (payload && payload.old && payload.old.id);
  if (changedId && isRecentLocalWrite(changedId)) return;

  if ((eventType === 'INSERT' || eventType === 'UPDATE') && payload.new && payload.new.id) {
    const updatedAlbum = supabaseRowToAlbum(payload.new);
    const idx = state.albums.findIndex(a => a.id === updatedAlbum.id);
    if (idx !== -1) {
      state.albums[idx] = updatedAlbum;
    } else {
      state.albums.unshift(updatedAlbum);
    }
    saveAlbumsLocally();
    syncArtistImagesFromAlbums();
    scheduleActiveViewRefresh();
    return;
  }

  if (eventType === 'DELETE' && payload.old && payload.old.id) {
    const before = state.albums.length;
    state.albums = state.albums.filter(a => a.id !== payload.old.id);
    if (state.albums.length !== before) {
      saveAlbumsLocally();
      scheduleActiveViewRefresh();
    }
    return;
  }

  clearTimeout(realtimeSyncTimer);
  realtimeSyncTimer = setTimeout(() => {
    syncFromSupabaseSilent();
  }, 1200);
}

// ========================================================
// GESTIÓN DEL FORMULARIO DE VALORACIÓN
// ========================================================
function setupFormEvents() {
  const form = document.getElementById('albumForm');
  const btnAddTrack = document.getElementById('btnAddTrack');
  const btnPasteTracks = document.getElementById('btnPasteTracks');
  const btnResetForm = document.getElementById('btnResetForm');
  const coverUrlInput = document.getElementById('albumCoverUrl');
  const coverFileInput = document.getElementById('albumCoverFile');
  const btnGenerateCover = document.getElementById('btnGenerateCover');

  // Añadir pista
  btnAddTrack.addEventListener('click', () => {
    addTrackRow('', '');
    updateFormScoreAverage();
  });

  // Pegar lista de canciones
  btnPasteTracks.addEventListener('click', openPasteTracksModal);

  // Pegar lista de notas calculadas
  const btnPasteRatings = document.getElementById('btnPasteRatings');
  if (btnPasteRatings) {
    btnPasteRatings.addEventListener('click', openPasteRatingsModal);
  }

  // Cambio en URL de portada
  coverUrlInput.addEventListener('input', (e) => {
    updateCoverPreview(e.target.value);
  });

  // Subida de imagen local optimizada (compresión automática para subida instantánea)
  coverFileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 12 * 1024 * 1024) {
        showToast('La imagen es demasiado pesada (máx 12MB)', 'error');
        return;
      }
      try {
        const dataUrl = await compressImageFile(file, 600, 0.82);
        coverUrlInput.value = dataUrl;
        updateCoverPreview(dataUrl);
      } catch (err) {
        showToast('No se pudo procesar la imagen seleccionada', 'error');
      }
    }
  });

  // Generador de portada con estilo vinilo
  btnGenerateCover.addEventListener('click', generateVinylSvgCover);

  // Botón sin fecha de valoración
  const btnToggleNoReviewDate = document.getElementById('btnToggleNoReviewDate');
  const reviewDateInput = document.getElementById('albumReviewDate');
  if (btnToggleNoReviewDate) {
    btnToggleNoReviewDate.addEventListener('click', toggleNoReviewDate);
  }
  if (reviewDateInput) {
    reviewDateInput.addEventListener('input', () => {
      if (reviewDateInput.value) {
        setNoReviewDateState(false);
      }
    });
  }

  // Botón disco sin valorar
  const btnToggleUnrated = document.getElementById('btnToggleUnratedAlbum');
  if (btnToggleUnrated) {
    btnToggleUnrated.addEventListener('click', toggleUnratedAlbum);
  }

  // Limpiar formulario
  btnResetForm.addEventListener('click', () => {
    resetAlbumForm();
    showToast('Formulario restablecido', 'info');
  });

  // Envío del formulario
  form.addEventListener('submit', handleFormSubmit);
}

function initDefaultTrackRows(count = 4) {
  const tbody = document.getElementById('tracksTableBody');
  tbody.innerHTML = '';
  for (let i = 0; i < count; i++) {
    addTrackRow('', '');
  }
  updateFormScoreAverage();
}

function addTrackRow(title = '', rating = '', isExcluded = false) {
  const tbody = document.getElementById('tracksTableBody');
  const rowCount = tbody.querySelectorAll('tr').length;
  const nextNum = rowCount + 1;

  const isX = (String(rating).trim().toUpperCase() === 'X' || isExcluded === true);
  const displayVal = isX ? 'X' : (rating !== '' && rating !== null ? rating : '');

  const tr = document.createElement('tr');
  tr.className = 'track-row' + (isX ? ' is-x-row' : '');
  tr.innerHTML = `
    <td class="track-num">${nextNum}</td>
    <td>
      <input type="text" class="track-input-title" placeholder="Título de la canción..." value="${escapeHtml(title)}" required />
    </td>
    <td style="text-align: center;">
      <div class="track-rating-control">
        <input type="text" class="track-input-rating ${isX ? 'is-x' : ''}" placeholder="0-10 o X" value="${displayVal}" style="width: 78px;" />
        <button type="button" class="btn-track-x ${isX ? 'active' : ''}" title="Marcar/desmarcar como Intro o track sin nota (X)">
          ${isX ? '✓ X' : 'X'}
        </button>
      </div>
    </td>
    <td style="text-align: center; width: 44px;">
      <button type="button" class="btn-remove-track" title="Eliminar canción">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </td>
  `;

  // Eventos de la fila
  const ratingInput = tr.querySelector('.track-input-rating');
  const btnX = tr.querySelector('.btn-track-x');

  // Botón [X] para marcar intro / no computable
  btnX.addEventListener('click', () => {
    const isCurrentlyX = ratingInput.value.trim().toUpperCase() === 'X';
    if (isCurrentlyX) {
      ratingInput.value = '';
      ratingInput.classList.remove('is-x');
      btnX.classList.remove('active');
      btnX.textContent = 'X';
      tr.classList.remove('is-x-row');
      ratingInput.focus();
    } else {
      ratingInput.value = 'X';
      ratingInput.classList.add('is-x');
      btnX.classList.add('active');
      btnX.textContent = '✓ X';
      tr.classList.add('is-x-row');
    }
    updateFormScoreAverage();
  });

  // Escritura manual en el campo de nota
  ratingInput.addEventListener('input', () => {
    const rawVal = ratingInput.value.trim().toUpperCase();
    if (rawVal === 'X') {
      ratingInput.value = 'X';
      ratingInput.classList.add('is-x');
      btnX.classList.add('active');
      btnX.textContent = '✓ X';
      tr.classList.add('is-x-row');
    } else {
      ratingInput.classList.remove('is-x');
      btnX.classList.remove('active');
      btnX.textContent = 'X';
      tr.classList.remove('is-x-row');

      // Validar rango numérico si escribe un número
      let val = parseFloat(rawVal.replace(',', '.'));
      if (!isNaN(val)) {
        if (val > 10) ratingInput.value = 10;
        if (val < 0) ratingInput.value = 0;
      }
    }
    updateFormScoreAverage();
  });

  const removeBtn = tr.querySelector('.btn-remove-track');
  removeBtn.addEventListener('click', () => {
    if (tbody.querySelectorAll('tr').length <= 1) {
      showToast('Un disco debe tener al menos 1 canción', 'error');
      return;
    }
    tr.remove();
    renumberTrackRows();
    updateFormScoreAverage();
  });

  tbody.appendChild(tr);
}

function renumberTrackRows() {
  const rows = document.querySelectorAll('#tracksTableBody tr');
  rows.forEach((row, index) => {
    const numTd = row.querySelector('.track-num');
    if (numTd) numTd.textContent = index + 1;
  });
}

function updateCoverPreview(url) {
  const container = document.getElementById('coverPreviewContainer');
  if (!url || !url.trim()) {
    container.innerHTML = `
      <div class="cover-placeholder">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        <span>Sin portada</span>
      </div>
    `;
    return;
  }

  const img = new Image();
  img.src = url;
  img.alt = 'Portada del disco';
  img.onload = () => {
    container.innerHTML = '';
    container.appendChild(img);
  };
  img.onerror = () => {
    container.innerHTML = `
      <div class="cover-placeholder">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <span>Error al cargar imagen</span>
      </div>
    `;
  };
}

function generateVinylSvgCover() {
  const artist = document.getElementById('albumArtist').value.trim() || 'Artista';
  const title = document.getElementById('albumTitle').value.trim() || 'Álbum';

  // Elegir paleta de color basada en el título
  const colors = [
    ['#8b5cf6', '#ec4899'],
    ['#3b82f6', '#06b6d4'],
    ['#f59e0b', '#ef4444'],
    ['#10b981', '#059669'],
    ['#6366f1', '#a855f7'],
    ['#d97706', '#b45309']
  ];
  const charCode = (title + artist).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const [col1, col2] = colors[charCode % colors.length];

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${col1}"/>
          <stop offset="100%" stop-color="${col2}"/>
        </linearGradient>
      </defs>
      <rect width="500" height="500" fill="url(#grad)" rx="16"/>
      <circle cx="250" cy="250" r="180" fill="#111116" stroke="rgba(255,255,255,0.15)" stroke-width="8"/>
      <circle cx="250" cy="250" r="140" fill="#181820" stroke="rgba(255,255,255,0.08)" stroke-width="4"/>
      <circle cx="250" cy="250" r="100" fill="#20202a"/>
      <circle cx="250" cy="250" r="50" fill="${col1}"/>
      <circle cx="250" cy="250" r="14" fill="#0d1117"/>
      <text x="250" y="440" fill="#ffffff" font-size="28" font-weight="bold" font-family="system-ui, sans-serif" text-anchor="middle">${escapeXml(title)}</text>
      <text x="250" y="475" fill="rgba(255,255,255,0.85)" font-size="18" font-family="system-ui, sans-serif" text-anchor="middle">${escapeXml(artist)}</text>
    </svg>
  `;

  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  document.getElementById('albumCoverUrl').value = dataUri;
  updateCoverPreview(dataUri);
  showToast('Carátula estilizada generada', 'info');
}

// ========================================================
// CÁLCULO DE LA NOTA MEDIA EN TIEMPO REAL
// ========================================================
function updateFormScoreAverage() {
  const rows = document.querySelectorAll('#tracksTableBody tr');
  let totalTracks = rows.length;
  let excludedCount = 0;
  let filledCount = 0;
  let totalSum = 0;

  rows.forEach(row => {
    const ratingInput = row.querySelector('.track-input-rating');
    const raw = ratingInput ? ratingInput.value.trim().toUpperCase() : '';
    if (raw === 'X') {
      excludedCount++;
    } else {
      const val = parseFloat(raw.replace(',', '.'));
      if (!isNaN(val) && val >= 0 && val <= 10) {
        filledCount++;
        totalSum += val;
      }
    }
  });

  const avgBadge = document.getElementById('formScoreBadge');
  const countBadge = document.getElementById('formTrackCountText');
  const statusBadge = document.getElementById('formScoreStatusTag');

  if (state.formIsUnrated) {
    if (avgBadge) {
      avgBadge.textContent = 'S/V';
      avgBadge.className = 'score-badge-huge unrated';
    }
    if (countBadge) {
      countBadge.textContent = `${totalTracks} canciones añadidas · Marcado como Sin Valorar (no computa en medias)`;
    }
    if (statusBadge) {
      statusBadge.textContent = 'Sin Valorar';
      statusBadge.className = 'score-status-tag unrated';
    }
    return;
  }

  if (totalTracks === 0) {
    avgBadge.textContent = '-';
    countBadge.textContent = '0 canciones añadidas';
    statusBadge.textContent = 'Sin canciones';
    statusBadge.className = 'score-status-tag';
    return;
  }

  const evaluableTracks = totalTracks - excludedCount;

  if (evaluableTracks === 0) {
    avgBadge.textContent = '-';
    countBadge.textContent = `Todas las pistas (${excludedCount}) marcadas como X (Intros / No computan)`;
    statusBadge.textContent = 'Solo Intros';
    statusBadge.className = 'score-status-tag incomplete';
    return;
  }

  const allFilled = (filledCount === evaluableTracks && evaluableTracks > 0);
  const currentAvg = filledCount > 0 ? (totalSum / filledCount).toFixed(2) : '-';

  avgBadge.textContent = currentAvg;
  countBadge.textContent = `${filledCount} de ${evaluableTracks} canciones puntuadas` + (excludedCount > 0 ? ` (${excludedCount} intro/X no computa en la media)` : '');

  // Clase de color según la media
  avgBadge.className = 'score-badge-huge ' + getScoreColorClass(parseFloat(currentAvg));

  if (allFilled) {
    statusBadge.textContent = '¡COMPLETA! (MEDIA FINAL)';
    statusBadge.className = 'score-status-tag complete';
  } else {
    statusBadge.textContent = `Faltan ${evaluableTracks - filledCount} por puntuar`;
    statusBadge.className = 'score-status-tag incomplete';
  }
}

function getScoreColorClass(score) {
  if (isNaN(score) || score === null) return 'gold';
  if (score >= 8.0) return 'emerald'; // 8 o más verde
  if (score >= 7.0) return 'blue';    // 7 o más azul
  if (score >= 6.0) return 'gold';    // 6 o más amarillo
  return 'rose';                      // de 0 a 5.99 en rojo
}

// ========================================================
// GUARDAR DISCO
// ========================================================
function handleFormSubmit(e) {
  e.preventDefault();

  const artist = document.getElementById('albumArtist').value.trim();
  const country = document.getElementById('albumCountry').value;
  const isCompleteDiscography = document.getElementById('albumCompleteDiscography').checked;
  const title = document.getElementById('albumTitle').value.trim();
  const releaseDate = document.getElementById('albumReleaseDate').value;
  const reviewDateInput = document.getElementById('albumReviewDate');
  const reviewDate = (reviewDateInput.disabled || !reviewDateInput.value.trim()) ? '' : reviewDateInput.value.trim();
  const coverUrl = document.getElementById('albumCoverUrl').value.trim();

  // Validaciones
  if (!artist || !title || !releaseDate || !country) {
    showToast('Por favor, rellena todos los campos obligatorios (*)', 'error');
    return;
  }

  // Recoger pistas
  const rows = document.querySelectorAll('#tracksTableBody tr');
  if (rows.length === 0) {
    showToast('Debes añadir al menos una canción al disco', 'error');
    return;
  }

  const tracks = [];
  let unratedCount = 0;
  let totalRatingSum = 0;
  let ratedTracksCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const trackTitle = row.querySelector('.track-input-title').value.trim();
    const ratingInput = row.querySelector('.track-input-rating');
    const rawVal = ratingInput.value.trim().toUpperCase();

    if (!trackTitle) {
      showToast(`Falta el título en la canción #${i + 1}`, 'error');
      return;
    }

    if (rawVal === 'X') {
      tracks.push({
        id: `t-${i + 1}-${Date.now()}`,
        title: trackTitle,
        rating: 'X',
        isExcluded: true
      });
    } else if (rawVal === '') {
      unratedCount++;
      tracks.push({
        id: `t-${i + 1}-${Date.now()}`,
        title: trackTitle,
        rating: null,
        isExcluded: false
      });
    } else {
      const ratingVal = parseFloat(rawVal.replace(',', '.'));
      if (isNaN(ratingVal) || ratingVal < 0 || ratingVal > 10) {
        unratedCount++;
        tracks.push({
          id: `t-${i + 1}-${Date.now()}`,
          title: trackTitle,
          rating: null,
          isExcluded: false
        });
      } else {
        totalRatingSum += ratingVal;
        ratedTracksCount++;
        tracks.push({
          id: `t-${i + 1}-${Date.now()}`,
          title: trackTitle,
          rating: ratingVal,
          isExcluded: false
        });
      }
    }
  }

  // Determinar si el disco queda Sin Valorar:
  // 1) Si se activó el botón de "Disco Sin Valorar"
  // 2) O si no se le ha puesto nota a ninguna canción
  const isUnratedAlbum = Boolean(state.formIsUnrated || ratedTracksCount === 0);

  // Si no está marcado como Sin Valorar y faltan canciones con nota, confirmar
  if (!isUnratedAlbum && unratedCount > 0) {
    const confirmSave = confirm(
      `Faltan ${unratedCount} canciones por puntuar (las marcadas con X no cuentan en la media).\n\n¿Quieres guardarlo de todas formas con la media provisional de las canciones puntuadas?`
    );
    if (!confirmSave) return;
  }

  const averageRating = isUnratedAlbum ? null : (ratedTracksCount > 0 ? parseFloat((totalRatingSum / ratedTracksCount).toFixed(2)) : null);
  const releaseYear = new Date(releaseDate).getFullYear() || parseInt(releaseDate.substring(0, 4)) || 0;
  const countryMeta = getCountryMeta(country);
  const existingAlbum = state.editingId ? state.albums.find(a => a.id === state.editingId) : null;
  const storedArtistImages = getStoredArtistImagesMap();
  const preservedArtistImage = (existingAlbum && existingAlbum.artistImage) || storedArtistImages[artist.trim().toLowerCase()] || '';

  const albumData = {
    id: state.editingId || `alb-${Date.now()}`,
    artist,
    country,
    countryCode: countryMeta.code,
    isCompleteDiscography,
    title,
    releaseDate,
    releaseYear,
    reviewDate: reviewDate,
    coverUrl: coverUrl || '',
    tracks,
    averageRating,
    isUnrated: isUnratedAlbum,
    artistImage: preservedArtistImage
  };

  if (state.editingId) {
    // Modo Edición
    const index = state.albums.findIndex(a => a.id === state.editingId);
    if (index !== -1) {
      state.albums[index] = albumData;
      showToast(`Disco "${title}" actualizado con éxito`, 'success');
    }
    state.editingId = null;
  } else {
    // Nuevo disco
    state.albums.unshift(albumData);
    if (isUnratedAlbum) {
      showToast(`Disco "${title}" guardado (Sin Valorar · no computa en la media)`, 'info');
    } else {
      showToast(`Disco "${title}" guardado (Media: ${averageRating.toFixed(2)})`, 'success');
    }
  }

  // Guardar y sincronizar SOLO este disco (instantáneo) y refrescar vista activa
  saveAlbums(true, { syncAlbums: [albumData] });
  resetAlbumForm();

  // Abrir la tarjeta de este grupo y volver a la pestaña principal de Grupos
  const artistSafeKey = getSafeArtistKey(artist);
  state.openArtistGroups.add(artistSafeKey);
  switchTab('artists');
}

function resetAlbumForm() {
  state.editingId = null;
  document.getElementById('albumForm').reset();
  document.getElementById('formTitle').textContent = 'Nueva Valoración de Disco';
  document.getElementById('btnSubmitAlbum').textContent = 'Guardar Disco y Calcular Media';
  document.getElementById('albumCoverUrl').value = '';
  document.getElementById('albumCoverFile').value = '';
  updateCoverPreview('');
  setNoReviewDateState(false);
  setUnratedAlbumState(false);
  setDefaultDates();
  initDefaultTrackRows(4);
}

function editAlbum(albumId) {
  const album = state.albums.find(a => a.id === albumId);
  if (!album) return;

  state.editingId = album.id;
  document.getElementById('formTitle').textContent = `Editar Disco: ${album.title}`;
  document.getElementById('btnSubmitAlbum').textContent = 'Actualizar Disco';

  document.getElementById('albumArtist').value = album.artist;
  document.getElementById('albumCountry').value = album.country;
  document.getElementById('albumCompleteDiscography').checked = !!album.isCompleteDiscography;
  document.getElementById('albumTitle').value = album.title;
  document.getElementById('albumReleaseDate').value = album.releaseDate;

  if (!album.reviewDate) {
    setNoReviewDateState(true);
  } else {
    setNoReviewDateState(false);
    document.getElementById('albumReviewDate').value = album.reviewDate;
  }

  document.getElementById('albumCoverUrl').value = album.coverUrl || '';

  updateCoverPreview(album.coverUrl || '');

  // Sincronizar estado de disco sin valorar
  setUnratedAlbumState(Boolean(album.isUnrated || album.averageRating === null));

  // Cargar canciones
  const tbody = document.getElementById('tracksTableBody');
  tbody.innerHTML = '';
  if (album.tracks && album.tracks.length > 0) {
    album.tracks.forEach(track => {
      addTrackRow(track.title, track.rating, track.isExcluded);
    });
  } else {
    initDefaultTrackRows(3);
  }

  updateFormScoreAverage();
  switchTab('form');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteAlbum(albumId) {
  const album = state.albums.find(a => a.id === albumId);
  if (!album) return;

  if (confirm(`¿Estás seguro de que deseas eliminar el disco "${album.title}" de ${album.artist}?`)) {
    state.albums = state.albums.filter(a => a.id !== albumId);

    // Borrar únicamente ese registro de Supabase sin re-subir el resto
    if (state.supabase && state.supabaseConnected) {
      markRecentLocalWrite([albumId], 15000);
      (async () => {
        try {
          await state.supabase.from('albums').delete().eq('id', albumId);
        } catch (err) {
          console.warn('Error borrando en Supabase:', err);
        } finally {
          markRecentLocalWrite([albumId], 5000);
        }
      })();
    }

    saveAlbums(false, { skipSupabase: true });
    renderAllViews();
    showToast(`Disco "${album.title}" eliminado`, 'info');
  }
}

// ========================================================
// MODAL: PEGAR LISTA DE CANCIONES RÁPIDA
// ========================================================
function openPasteTracksModal() {
  const modal = document.getElementById('pasteTracksModal');
  const textarea = document.getElementById('pasteTracksTextarea');
  if (!modal || !textarea) return;
  textarea.value = '';
  modal.classList.add('active');
  setTimeout(() => textarea.focus(), 50);
}

function closePasteTracksModal() {
  const modal = document.getElementById('pasteTracksModal');
  if (modal) modal.classList.remove('active');
}

function handlePasteTracksConfirm() {
  const modal = document.getElementById('pasteTracksModal');
  if (!modal || !modal.classList.contains('active')) return;

  const textarea = document.getElementById('pasteTracksTextarea');
  if (!textarea) return;
  const text = textarea.value.trim();
  if (!text) {
    closePasteTracksModal();
    return;
  }

  // Dividir por líneas y limpiar prefijos tipo "1. ", "01 - ", "Track 1: "
  const lines = text.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  if (lines.length === 0) return;

  const tbody = document.getElementById('tracksTableBody');
  // Comprobar si ya había canciones escritas con título
  const currentInputs = tbody.querySelectorAll('.track-input-title');
  const hasExistingFilledTracks = Array.from(currentInputs).some(inp => inp.value.trim().length > 0);

  if (hasExistingFilledTracks) {
    const replace = confirm(
      `Ya tienes canciones escritas en el formulario.\n\n` +
      `¿Deseas REEMPLAZAR la lista actual por las ${lines.length} canciones que vas a pegar?\n\n` +
      `• Pulsa ACEPTAR para vaciar la lista actual y poner las nuevas.\n` +
      `• Pulsa CANCELAR para añadirlas a continuación al final de las que ya tienes.`
    );
    if (replace) {
      tbody.innerHTML = '';
    }
  } else {
    // Si solo había filas vacías por defecto, limpiar para poner únicamente las nuevas
    tbody.innerHTML = '';
  }

  lines.forEach(line => {
    // Limpieza de números al inicio (ej: "1. Song" o "02 - Song")
    const cleanedTitle = line.replace(/^\d+[\.\-\)\s]+\s*/, '').trim();
    if (cleanedTitle) {
      addTrackRow(cleanedTitle, '');
    }
  });

  updateFormScoreAverage();
  closePasteTracksModal();
  showToast(`¡Se añadieron ${lines.length} canciones! Ahora ponles nota`, 'success');
}

// ========================================================
// MODAL: PEGAR LISTA DE NOTAS COMPUTADAS
// ========================================================
function openPasteRatingsModal() {
  const modal = document.getElementById('pasteRatingsModal');
  const textarea = document.getElementById('pasteRatingsTextarea');
  if (!modal || !textarea) return;
  textarea.value = '';
  modal.classList.add('active');
  setTimeout(() => textarea.focus(), 50);
}

function closePasteRatingsModal() {
  const modal = document.getElementById('pasteRatingsModal');
  if (modal) modal.classList.remove('active');
}

function parsePastedRatings(rawText) {
  if (!rawText || !rawText.trim()) return [];

  // Dividir por líneas: cada línea representa la nota de una canción en orden
  let lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

  // Si pegó una única línea separada por comas o punto y coma
  if (lines.length === 1 && (lines[0].includes(',') || lines[0].includes(';')) && !/^\d+[\.,]\d+$/.test(lines[0])) {
    lines = lines[0].split(/[,;]+/).map(l => l.trim()).filter(l => l.length > 0);
  }

  const results = [];

  lines.forEach(line => {
    // 1. "y las que lleven X que se ponga la X porque es una intro"
    // Si la línea contiene la letra X o indica Intro
    const hasX = /\bX\b/i.test(line) ||
                 /^\[?x\]?$/i.test(line) ||
                 /\b(?:intro|skit)\b/i.test(line) ||
                 /[xX]/.test(line);

    if (hasX) {
      results.push('X');
      return;
    }

    // 2. Si no lleva X, extraer la nota numérica para la canción
    // Quitar prefijo de numeración tipo "1. ", "01 - ", "Track 1: ", "Pista 1: "
    let clean = line.replace(/^\s*(?:#|\btrack\b|\bpista\b|\bcancion\b|\bcanción\b)?\s*\d+\s*[:\.\-\)]\s+/i, '').trim();
    clean = clean.replace(/\s*\/\s*10\b/i, '').trim();

    // Extraer número (permite 8.5, 8,5, 10, etc.)
    const match = clean.match(/(\d+(?:[\.,]\d+)?)/);
    if (match) {
      let num = parseFloat(match[1].replace(',', '.'));
      if (!isNaN(num)) {
        num = Math.max(0, Math.min(10, num));
        results.push(parseFloat(num.toFixed(2)));
        return;
      }
    }

    // Fallback: cualquier número presente en la línea
    const fallbackMatch = line.match(/(\d+(?:[\.,]\d+)?)/);
    if (fallbackMatch) {
      let num = parseFloat(fallbackMatch[1].replace(',', '.'));
      if (!isNaN(num)) {
        num = Math.max(0, Math.min(10, num));
        results.push(parseFloat(num.toFixed(2)));
      }
    }
  });

  return results;
}

function handlePasteRatingsConfirm() {
  const modal = document.getElementById('pasteRatingsModal');
  if (!modal || !modal.classList.contains('active')) return;

  const textarea = document.getElementById('pasteRatingsTextarea');
  if (!textarea) return;

  const text = textarea.value.trim();
  if (!text) {
    closePasteRatingsModal();
    return;
  }

  const ratings = parsePastedRatings(text);

  if (ratings.length === 0) {
    showToast('No se detectaron notas. Pega una nota (0-10 o X) por línea.', 'error');
    return;
  }

  const tbody = document.getElementById('tracksTableBody');
  const rows = tbody.querySelectorAll('tr');

  let appliedCount = 0;
  let introsCount = 0;

  for (let i = 0; i < ratings.length; i++) {
    const val = ratings[i];
    const isX = (val === 'X');
    if (isX) introsCount++;

    if (i < rows.length) {
      // Modificar la fila existente correspondiente
      const tr = rows[i];
      const ratingInput = tr.querySelector('.track-input-rating');
      const btnX = tr.querySelector('.btn-track-x');

      if (ratingInput && btnX) {
        if (isX) {
          ratingInput.value = 'X';
          ratingInput.classList.add('is-x');
          btnX.classList.add('active');
          btnX.textContent = '✓ X';
          tr.classList.add('is-x-row');
        } else {
          ratingInput.value = val;
          ratingInput.classList.remove('is-x');
          btnX.classList.remove('active');
          btnX.textContent = 'X';
          tr.classList.remove('is-x-row');
        }
        appliedCount++;
      }
    } else {
      // Si hay más notas que filas, añadir automáticamente filas para completar
      addTrackRow('', isX ? 'X' : val, isX);
      appliedCount++;
    }
  }

  updateFormScoreAverage();
  closePasteRatingsModal();

  const introMsg = introsCount > 0 ? ` (${introsCount} ${introsCount === 1 ? 'intro con X' : 'intros con X'})` : '';
  showToast(`¡Se aplicaron las notas a ${appliedCount} canciones${introMsg}!`, 'success');
}

// ========================================================
// SECCIÓN: GRUPOS MUSICALES (PESTAÑA PRINCIPAL)
// ========================================================
let currentEditingArtistName = '';
let currentEditingArtistImage = '';

function setupArtistsEvents() {
  const searchInput = document.getElementById('artistsSearch');
  const sortSelect = document.getElementById('artistsSort');
  const filterCountrySelect = document.getElementById('artistsFilterCountry');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.artistsSearchQuery = e.target.value.toLowerCase().trim();
      renderArtists();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.artistsSortBy = e.target.value;
      renderArtists();
    });
  }

  if (filterCountrySelect) {
    filterCountrySelect.addEventListener('change', (e) => {
      state.artistsFilterCountry = e.target.value;
      renderArtists();
    });
  }

  // Eventos para el modal de foto del grupo
  const imgUrlInput = document.getElementById('artistImageUrlInput');
  const imgFileInput = document.getElementById('artistImageFileInput');
  const imgPreview = document.getElementById('artistImageModalPreview');
  const btnRemoveImg = document.getElementById('btnRemoveArtistImg');

  if (imgUrlInput && imgPreview) {
    imgUrlInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      currentEditingArtistImage = val;
      imgPreview.src = val || DEFAULT_ARTIST_IMAGE;
      if (btnRemoveImg) btnRemoveImg.style.display = val ? 'inline-flex' : 'none';
    });
  }

  if (imgFileInput && imgPreview) {
    imgFileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 12 * 1024 * 1024) {
          showToast('La imagen es demasiado pesada (máx 12MB)', 'error');
          return;
        }
        try {
          const dataUrl = await compressImageFile(file, 500, 0.82);
          currentEditingArtistImage = dataUrl;
          imgPreview.src = dataUrl;
          if (imgUrlInput) imgUrlInput.value = '';
          if (btnRemoveImg) btnRemoveImg.style.display = 'inline-flex';
        } catch (_) {
          showToast('No se pudo procesar la imagen del grupo', 'error');
        }
      }
    });
  }
}

function updateArtistsCountryFilter() {
  const select = document.getElementById('artistsFilterCountry');
  if (!select) return;

  const currentVal = state.artistsFilterCountry || 'all';
  const countries = new Set();
  state.albums.forEach(a => {
    if (a.country && a.country.trim()) countries.add(a.country.trim());
  });

  const sorted = Array.from(countries).sort((a, b) => a.localeCompare(b));

  let html = '<option value="all">Todos los países</option>';
  sorted.forEach(c => {
    const meta = getCountryMeta(c);
    html += `<option value="${escapeHtml(c)}">${meta.flag} ${escapeHtml(c)}</option>`;
  });
  select.innerHTML = html;
  select.value = currentVal;
  if (select.value !== currentVal) {
    state.artistsFilterCountry = 'all';
    select.value = 'all';
  }
}

function getStoredArtistImagesMap() {
  try {
    return JSON.parse(localStorage.getItem('discoteca_artist_images') || '{}');
  } catch (_) {
    return {};
  }
}

function getGroupsData() {
  const groupMap = {};
  const storedArtistImages = getStoredArtistImagesMap();

  state.albums.forEach(album => {
    const artistRaw = (album.artist || '').trim();
    if (!artistRaw) return;

    const key = artistRaw.toLowerCase();
    if (!groupMap[key]) {
      groupMap[key] = {
        key: key,
        name: artistRaw,
        country: album.country || '',
        countryCode: album.countryCode || '',
        isComplete: false,
        image: album.artistImage || storedArtistImages[key] || '',
        albums: []
      };
    }

    if (album.isCompleteDiscography) {
      groupMap[key].isComplete = true;
    }

    if (!groupMap[key].country && album.country) {
      groupMap[key].country = album.country;
      groupMap[key].countryCode = album.countryCode;
    }

    if (!groupMap[key].image && album.artistImage) {
      groupMap[key].image = album.artistImage;
    }

    groupMap[key].albums.push(album);
  });

  const groups = Object.values(groupMap);

  groups.forEach(group => {
    // Ordenar discos por año de lanzamiento ascendente (cronológico)
    group.albums.sort((a, b) => {
      const yearA = parseInt(a.releaseYear) || (a.releaseDate ? parseInt(a.releaseDate.substring(0, 4)) : 0) || 0;
      const yearB = parseInt(b.releaseYear) || (b.releaseDate ? parseInt(b.releaseDate.substring(0, 4)) : 0) || 0;
      if (yearA !== yearB) return yearA - yearB;
      return (a.title || '').localeCompare(b.title || '');
    });

    const ratedAlbums = group.albums.filter(alb => !alb.isUnrated && alb.averageRating !== null && !isNaN(alb.averageRating));
    const unratedAlbums = group.albums.filter(alb => alb.isUnrated || alb.averageRating === null || isNaN(alb.averageRating));

    group.ratedAlbums = ratedAlbums;
    group.unratedAlbums = unratedAlbums;
    group.ratedCount = ratedAlbums.length;
    group.unratedCount = unratedAlbums.length;

    if (ratedAlbums.length > 0) {
      const totalScore = ratedAlbums.reduce((sum, alb) => sum + alb.averageRating, 0);
      group.averageScore = parseFloat((totalScore / ratedAlbums.length).toFixed(2));
    } else {
      group.averageScore = null;
    }
  });

  return groups;
}

function openArtistImageModal(artistName) {
  currentEditingArtistName = artistName;
  const groups = getGroupsData();
  const group = groups.find(g => g.name.toLowerCase() === artistName.toLowerCase());
  const currentImg = group ? (group.image || '') : '';
  currentEditingArtistImage = currentImg;

  const modal = document.getElementById('artistImageModal');
  const title = document.getElementById('artistImageModalTitle');
  const urlInput = document.getElementById('artistImageUrlInput');
  const fileInput = document.getElementById('artistImageFileInput');
  const preview = document.getElementById('artistImageModalPreview');
  const btnRemove = document.getElementById('btnRemoveArtistImg');

  if (title) title.textContent = `Foto de ${artistName}`;
  if (urlInput) urlInput.value = currentImg.startsWith('data:') ? '' : currentImg;
  if (fileInput) fileInput.value = '';
  if (preview) preview.src = currentImg || DEFAULT_ARTIST_IMAGE;
  if (btnRemove) btnRemove.style.display = currentImg ? 'inline-flex' : 'none';

  if (modal) modal.classList.add('active');
}

function closeArtistImageModal() {
  const modal = document.getElementById('artistImageModal');
  if (modal) modal.classList.remove('active');
  currentEditingArtistName = '';
  currentEditingArtistImage = '';
}

function saveArtistImage(artistName, imageUrl) {
  const norm = (artistName || '').trim().toLowerCase();
  if (!norm) return;

  // 1. Asignar imagen solo a los discos de este grupo en state.albums
  const affectedIds = [];
  state.albums.forEach(album => {
    if ((album.artist || '').trim().toLowerCase() === norm) {
      if (imageUrl) {
        album.artistImage = imageUrl;
      } else {
        delete album.artistImage;
      }
      affectedIds.push(album.id);
    }
  });

  // 2. Guardar en diccionario de imágenes de artistas en localStorage
  try {
    const stored = getStoredArtistImagesMap();
    if (imageUrl) {
      stored[norm] = imageUrl;
    } else {
      delete stored[norm];
    }
    localStorage.setItem('discoteca_artist_images', JSON.stringify(stored));
  } catch (_) {}

  // 3. Actualizar SOLO el campo artist_image en Supabase por IDs exactos (1 petición ligera)
  if (state.supabase && state.supabaseConnected && affectedIds.length > 0) {
    markRecentLocalWrite(affectedIds, 18000);
    (async () => {
      try {
        await state.supabase
          .from('albums')
          .update({
            artist_image: imageUrl || '',
            updated_at: new Date().toISOString()
          })
          .in('id', affectedIds);
      } catch (err) {
        console.warn('Error actualizando foto de grupo en Supabase:', err);
      } finally {
        markRecentLocalWrite(affectedIds, 6000);
      }
    })();
  }

  // 4. Persistir en local (y servidor local si aplica) sin re-subir filas completas a Supabase
  saveAlbums(false, { skipSupabase: true });
  renderArtists();
}

function saveArtistImageFromModal() {
  if (!currentEditingArtistName) return;
  const urlInput = document.getElementById('artistImageUrlInput');
  const finalImage = currentEditingArtistImage || (urlInput ? urlInput.value.trim() : '');
  saveArtistImage(currentEditingArtistName, finalImage);
  closeArtistImageModal();
  showToast(`¡Foto de "${currentEditingArtistName}" guardada!`, 'success');
}

function removeArtistImage() {
  if (!currentEditingArtistName) return;
  const name = currentEditingArtistName;
  saveArtistImage(name, '');
  closeArtistImageModal();
  showToast(`Foto de "${name}" eliminada`, 'info');
}

function renderArtists() {
  const container = document.getElementById('artistsAccordionContainer');
  const countText = document.getElementById('artistsCountText');
  if (!container) return;

  const allGroups = getGroupsData();

  if (allGroups.length === 0) {
    if (countText) countText.textContent = '0 grupos';
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
        <h3>No hay grupos registrados</h3>
        <p>Todavía no has valorado ningún disco en tu colección.</p>
        <button class="btn btn-primary" onclick="switchTab('form')">Iniciar Primera Valoración</button>
      </div>
    `;
    return;
  }

  // Filtrado
  let filtered = allGroups.filter(group => {
    // 1. Búsqueda por texto (nombre de artista o títulos de sus discos)
    if (state.artistsSearchQuery) {
      const q = normalizeCountryStr(state.artistsSearchQuery);
      const nameMatch = normalizeCountryStr(group.name).includes(q);
      const albumMatch = group.albums.some(alb => normalizeCountryStr(alb.title).includes(q));
      if (!nameMatch && !albumMatch) return false;
    }

    // 2. Filtro por país
    if (state.artistsFilterCountry && state.artistsFilterCountry !== 'all') {
      const normGroupCountry = normalizeCountryStr(group.country);
      const normFilterCountry = normalizeCountryStr(state.artistsFilterCountry);
      if (normGroupCountry !== normFilterCountry) return false;
    }

    return true;
  });

  // Ordenación
  filtered.sort((a, b) => {
    switch (state.artistsSortBy) {
      case 'name-asc':
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      case 'name-desc':
        return b.name.localeCompare(a.name, 'es', { sensitivity: 'base' });
      case 'score-desc': {
        const aHas = a.averageScore !== null;
        const bHas = b.averageScore !== null;
        if (aHas && !bHas) return -1;
        if (!aHas && bHas) return 1;
        if (aHas && bHas) {
          const diff = b.averageScore - a.averageScore;
          if (Math.abs(diff) > 0.0001) return diff;
        }
        if (b.albums.length !== a.albums.length) return b.albums.length - a.albums.length;
        return a.name.localeCompare(b.name);
      }
      case 'score-asc': {
        const aHas = a.averageScore !== null;
        const bHas = b.averageScore !== null;
        if (aHas && !bHas) return -1;
        if (!aHas && bHas) return 1;
        if (aHas && bHas) {
          const diff = a.averageScore - b.averageScore;
          if (Math.abs(diff) > 0.0001) return diff;
        }
        if (b.albums.length !== a.albums.length) return b.albums.length - a.albums.length;
        return a.name.localeCompare(b.name);
      }
      case 'albums-desc': {
        if (b.albums.length !== a.albums.length) return b.albums.length - a.albums.length;
        if (a.averageScore !== null && b.averageScore !== null) return b.averageScore - a.averageScore;
        return a.name.localeCompare(b.name);
      }
      case 'albums-asc': {
        if (a.albums.length !== b.albums.length) return a.albums.length - b.albums.length;
        if (a.averageScore !== null && b.averageScore !== null) return b.averageScore - a.averageScore;
        return a.name.localeCompare(b.name);
      }
      default:
        return a.name.localeCompare(b.name);
    }
  });

  // Contador
  const totalAlbumsInFiltered = filtered.reduce((acc, g) => acc + g.albums.length, 0);
  const totalAlbumsAll = allGroups.reduce((acc, g) => acc + g.albums.length, 0);

  if (countText) {
    if (filtered.length === allGroups.length) {
      countText.textContent = `${allGroups.length} ${allGroups.length === 1 ? 'grupo' : 'grupos'} (${totalAlbumsAll} ${totalAlbumsAll === 1 ? 'disco' : 'discos'})`;
    } else {
      countText.textContent = `${filtered.length} de ${allGroups.length} grupos (${totalAlbumsInFiltered} discos)`;
    }
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <h3>No se encontraron grupos</h3>
        <p>Ningún grupo coincide con los filtros o la búsqueda actual.</p>
      </div>
    `;
    return;
  }

  state.groupsBySafeKey = {};
  container.innerHTML = filtered.map(group => {
    const safeKey = getSafeArtistKey(group.name);
    state.groupsBySafeKey[safeKey] = group;
    const isOpen = state.openArtistGroups.has(safeKey);
    const meta = getCountryMeta(group.country);

    const hasScore = group.averageScore !== null;
    const scoreColorClass = hasScore ? getScoreColorClass(group.averageScore) : 'unrated';
    const scoreDisplay = hasScore ? group.averageScore.toFixed(2) : 'S/V';
    const scoreTitle = hasScore ? `Nota media de los discos valorados: ${group.averageScore.toFixed(2)}` : 'Sin discos valorados con nota computable';
    const groupImgSrc = group.image || DEFAULT_ARTIST_IMAGE;

    return `
      <div id="group-card-${safeKey}" class="group-accordion-card ${isOpen ? 'is-open' : ''}">
        <!-- CABECERA COMPACTA DE GRUPO (ESTILO CATÁLOGO DE DISCOS) -->
        <div class="group-compact-header" onclick="toggleArtistGroup('${safeKey}')" title="Haz clic para desplegar los discos de ${escapeHtml(group.name)}">
          
          <!-- 1. IMAGEN DEL GRUPO (Click para poner o cambiar foto) -->
          <div class="group-image-wrap" onclick="event.stopPropagation(); openArtistImageModal('${escapeHtml(group.name)}')" title="Haz clic para poner o cambiar la imagen de ${escapeHtml(group.name)}">
            <img src="${groupImgSrc}" alt="${escapeHtml(group.name)}" loading="lazy" onerror="handleArtistImageError(this)" />
            <div class="group-image-overlay" title="Cambiar foto del grupo">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            </div>
          </div>

          <!-- 2. NOMBRE DEL GRUPO Y PAÍS CON BANDERA -->
          <div class="group-main-col">
            <div class="group-name-text" title="${escapeHtml(group.name)}">
              ${escapeHtml(group.name)}
            </div>
            <div class="group-country-text" title="${escapeHtml(meta.name)}">
              <span class="group-flag-emoji">${meta.flag}</span>
              <span>${escapeHtml(meta.name)}</span>
            </div>
          </div>

          <!-- 3. DISCOS VALORADOS (Solo recuento) -->
          <div class="group-albums-count-col">
            <span class="compact-meta-pill" title="${group.albums.length} discos valorados">
              🎵 <strong>${group.albums.length}</strong> ${group.albums.length === 1 ? 'disco valorado' : 'discos valorados'}
              ${group.unratedCount > 0 ? `<small style="color: #94a3b8; font-size: 0.78rem;">(${group.unratedCount} S/V)</small>` : ''}
            </span>
          </div>

          <!-- 4. DISCOGRAFÍA COMPLETA O PARCIAL -->
          <div class="group-complete-col">
            ${group.isComplete
              ? `<span class="badge-mini-complete" title="Has valorado todos los discos de este grupo">⭐ Completa</span>`
              : `<span class="badge-mini-incomplete" title="Discografía parcial o en progreso">⚪ Parcial</span>`
            }
          </div>

          <!-- 5. NOTA MEDIA COMO ESTÁ -->
          <div class="group-score-col">
            <div class="group-score-pill ${scoreColorClass}" title="${scoreTitle}">
              <span class="group-score-label">Media</span>
              <span class="group-score-val">${scoreDisplay}</span>
            </div>
          </div>

          <!-- 6. FLECHA DESPLEGABLE -->
          <div class="group-chevron-col">
            <div class="group-chevron" title="Desplegar u ocultar discos">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
            </div>
          </div>
        </div>

        <!-- CONTENIDO DESPLEGABLE (carga perezosa para renderizado instantáneo) -->
        <div class="group-dropdown-content">
          <div class="group-albums-list">
            ${isOpen ? renderGroupAlbumsListHtml(group.albums) : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderGroupAlbumsListHtml(albums) {
  return albums.map(alb => {
    const isUnr = Boolean(alb.isUnrated || alb.averageRating === null || isNaN(alb.averageRating));
    const albScoreClass = isUnr ? 'unrated' : getScoreColorClass(alb.averageRating);
    const albScoreDisplay = isUnr ? 'S/V' : alb.averageRating.toFixed(2);
    const albScoreTitle = isUnr ? 'Disco sin valorar' : `Nota media: ${alb.averageRating.toFixed(2)}`;
    const computableTracks = getComputableCount(alb);

    return `
      <div class="group-album-row" onclick="viewAlbumDetail('${alb.id}')">
        <div class="group-album-cover" title="Ver detalle del disco">
          <img src="${getCoverUrl(alb.coverUrl)}" alt="${escapeHtml(alb.title)}" loading="lazy" onerror="handleCoverError(this)" />
        </div>
        <div class="group-album-info">
          <div class="group-album-title" title="${escapeHtml(alb.title)}">${escapeHtml(alb.title)}</div>
          <div class="group-album-meta">
            ${alb.releaseYear ? `<span>📅 Año: <strong>${alb.releaseYear}</strong></span>` : ''}
            <span>🎵 ${computableTracks} ${computableTracks === 1 ? 'canción' : 'canciones'}</span>
            ${alb.reviewDate ? `<span>📝 Valoración: ${alb.reviewDate}</span>` : '<span>📝 Sin fecha</span>'}
          </div>
        </div>
        <div class="group-album-score-col">
          <div class="compact-score-badge ${albScoreClass}" title="${albScoreTitle}">
            ${albScoreDisplay}
          </div>
        </div>
        <div class="group-album-actions" onclick="event.stopPropagation()">
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); viewAlbumDetail('${alb.id}')" title="Ver detalle de canciones y notas">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
            <span>Ver Notas</span>
          </button>
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); editAlbum('${alb.id}')" title="Editar valoración">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>Editar</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleArtistGroup(safeKey) {
  const card = document.getElementById(`group-card-${safeKey}`);
  if (!card) return;

  const isOpen = card.classList.toggle('is-open');
  if (isOpen) {
    state.openArtistGroups.add(safeKey);
    const listEl = card.querySelector('.group-albums-list');
    const group = state.groupsBySafeKey[safeKey];
    if (listEl && !listEl.children.length && group) {
      listEl.innerHTML = renderGroupAlbumsListHtml(group.albums);
    }
  } else {
    state.openArtistGroups.delete(safeKey);
  }
}

// ========================================================
// CATÁLOGO DE DISCOS (ORDENACIÓN Y FILTRADO)
// ========================================================
function setCatalogViewMode(mode) {
  state.catalogViewMode = mode;
  try {
    localStorage.setItem('discoteca_catalog_view_mode', mode);
  } catch (_) {}
  renderCatalog();
}
window.setCatalogViewMode = setCatalogViewMode;

function setupCatalogEvents() {
  const searchInput = document.getElementById('catalogSearch');
  const sortSelect = document.getElementById('catalogSort');
  const filterYearSelect = document.getElementById('catalogFilterYear');
  const filterCountrySelect = document.getElementById('catalogFilterCountry');
  const filterScoreSelect = document.getElementById('catalogFilterScore');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.toLowerCase().trim();
      renderCatalog();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderCatalog();
    });
  }

  if (filterYearSelect) {
    filterYearSelect.addEventListener('change', (e) => {
      state.filterYear = e.target.value;
      renderCatalog();
    });
  }

  if (filterCountrySelect) {
    filterCountrySelect.addEventListener('change', (e) => {
      state.filterCountry = e.target.value;
      renderCatalog();
    });
  }

  if (filterScoreSelect) {
    filterScoreSelect.addEventListener('change', (e) => {
      state.filterScore = e.target.value;
      renderCatalog();
    });
  }
}

function updateCountryFilterOptions() {
  const select = document.getElementById('catalogFilterCountry');
  if (!select) return;

  const currentVal = state.filterCountry;
  const uniqueCountries = [...new Set(state.albums.map(a => a.country).filter(Boolean))].sort();

  select.innerHTML = '<option value="all">Todos los países</option>';
  uniqueCountries.forEach(country => {
    const meta = getCountryMeta(country);
    const opt = document.createElement('option');
    opt.value = country;
    opt.textContent = `${meta.flag} ${country}`;
    select.appendChild(opt);
  });

  select.value = currentVal;
}

function updateCatalogYearFilter() {
  const select = document.getElementById('catalogFilterYear');
  if (!select) return;

  const currentVal = state.filterYear || 'all';
  const yearsSet = new Set();
  state.albums.forEach(a => {
    if (a.releaseYear && !isNaN(a.releaseYear)) {
      yearsSet.add(parseInt(a.releaseYear, 10));
    }
  });

  const sortedYears = Array.from(yearsSet).sort((a, b) => b - a);

  select.innerHTML = '<option value="all">📅 Todos los años</option>' +
    sortedYears.map(y => `<option value="${y}">📅 Año ${y}</option>`).join('');

  if (currentVal !== 'all' && sortedYears.includes(parseInt(currentVal, 10))) {
    select.value = currentVal;
  } else {
    select.value = 'all';
    state.filterYear = 'all';
  }
}

function renderCatalog() {
  const container = document.getElementById('catalogGrid');
  const counterText = document.getElementById('catalogCountText');

  // Actualizar botones de cambio de vista
  const btnCompact = document.getElementById('btnViewCompact');
  const btnGrid = document.getElementById('btnViewGrid');
  if (btnCompact && btnGrid) {
    btnCompact.classList.toggle('active', state.catalogViewMode === 'compact');
    btnGrid.classList.toggle('active', state.catalogViewMode === 'grid');
  }

  let filtered = [...state.albums];

  // Filtro por búsqueda de texto
  if (state.searchQuery) {
    filtered = filtered.filter(a => {
      const matchTitle = (a.title || '').toLowerCase().includes(state.searchQuery);
      const matchArtist = (a.artist || '').toLowerCase().includes(state.searchQuery);
      const matchTrack = a.tracks && a.tracks.some(t => (t.title || '').toLowerCase().includes(state.searchQuery));
      return matchTitle || matchArtist || matchTrack;
    });
  }

  // Filtro por año de publicación
  if (state.filterYear && state.filterYear !== 'all') {
    const targetYear = parseInt(state.filterYear, 10);
    filtered = filtered.filter(a => parseInt(a.releaseYear, 10) === targetYear);
  }

  // Filtro por país
  if (state.filterCountry !== 'all') {
    filtered = filtered.filter(a => a.country === state.filterCountry);
  }

  // Filtro por nota
  if (state.filterScore !== 'all') {
    if (state.filterScore === 'unrated') {
      filtered = filtered.filter(a => a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
    } else {
      // Excluir los no valorados en filtros de notas numéricas
      filtered = filtered.filter(a => !a.isUnrated && a.averageRating !== null && !isNaN(a.averageRating));
      if (state.filterScore === 'green' || state.filterScore === 'masterpiece' || state.filterScore === 'excellent') {
        filtered = filtered.filter(a => a.averageRating >= 8.0);
      } else if (state.filterScore === 'blue' || state.filterScore === 'great') {
        filtered = filtered.filter(a => a.averageRating >= 7.0 && a.averageRating < 8.0);
      } else if (state.filterScore === 'yellow' || state.filterScore === 'passed') {
        filtered = filtered.filter(a => a.averageRating >= 6.0 && a.averageRating < 7.0);
      } else if (state.filterScore === 'red' || state.filterScore === 'failed') {
        filtered = filtered.filter(a => a.averageRating < 6.0);
      }
    }
  }

  // Helper para contar pistas computables (no intros ni excluidas con X)
  const getComputableCount = (alb) => (alb.tracks || []).filter(t => !t.isExcluded).length;

  // Ordenación (con resolución de empates según requisitos)
  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'artist-asc':
        return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      case 'artist-desc':
        return b.artist.localeCompare(a.artist) || a.title.localeCompare(b.title);
      case 'score-desc': {
        const aUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
        const bUnrated = Boolean(b.isUnrated || b.averageRating === null || isNaN(b.averageRating));
        if (aUnrated && !bUnrated) return 1;
        if (!aUnrated && bUnrated) return -1;
        if (aUnrated && bUnrated) return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
        const diff = (b.averageRating || 0) - (a.averageRating || 0);
        if (Math.abs(diff) > 0.0001) return diff;
        // En caso de empate en la nota, gana el que más número de canciones (no intros) tenga:
        const countA = getComputableCount(a);
        const countB = getComputableCount(b);
        if (countB !== countA) return countB - countA;
        return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      }
      case 'score-asc': {
        const aUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
        const bUnrated = Boolean(b.isUnrated || b.averageRating === null || isNaN(b.averageRating));
        if (aUnrated && !bUnrated) return 1;
        if (!aUnrated && bUnrated) return -1;
        if (aUnrated && bUnrated) return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
        const diff = (a.averageRating || 0) - (b.averageRating || 0);
        if (Math.abs(diff) > 0.0001) return diff;
        // En caso de empate en la nota, gana el que más número de canciones (no intros) tenga:
        const countA = getComputableCount(a);
        const countB = getComputableCount(b);
        if (countB !== countA) return countB - countA;
        return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
      }
      case 'year-desc': {
        const diffYear = (b.releaseYear || 0) - (a.releaseYear || 0);
        if (diffYear !== 0) return diffYear;
        const aUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
        const bUnrated = Boolean(b.isUnrated || b.averageRating === null || isNaN(b.averageRating));
        if (aUnrated && !bUnrated) return 1;
        if (!aUnrated && bUnrated) return -1;
        const diffScore = (b.averageRating || 0) - (a.averageRating || 0);
        if (Math.abs(diffScore) > 0.0001) return diffScore;
        const countA = getComputableCount(a);
        const countB = getComputableCount(b);
        if (countB !== countA) return countB - countA;
        return a.artist.localeCompare(b.artist);
      }
      case 'year-asc': {
        const diffYear = (a.releaseYear || 0) - (b.releaseYear || 0);
        if (diffYear !== 0) return diffYear;
        const aUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
        const bUnrated = Boolean(b.isUnrated || b.averageRating === null || isNaN(b.averageRating));
        if (aUnrated && !bUnrated) return 1;
        if (!aUnrated && bUnrated) return -1;
        const diffScore = (b.averageRating || 0) - (a.averageRating || 0);
        if (Math.abs(diffScore) > 0.0001) return diffScore;
        const countA = getComputableCount(a);
        const countB = getComputableCount(b);
        if (countB !== countA) return countB - countA;
        return a.artist.localeCompare(b.artist);
      }
      case 'review-desc':
        if (!a.reviewDate && !b.reviewDate) return 0;
        if (!a.reviewDate) return 1;
        if (!b.reviewDate) return -1;
        return new Date(b.reviewDate) - new Date(a.reviewDate);
      case 'review-asc':
        if (!a.reviewDate && !b.reviewDate) return 0;
        if (!a.reviewDate) return 1;
        if (!b.reviewDate) return -1;
        return new Date(a.reviewDate) - new Date(b.reviewDate);
      case 'title-asc':
        return a.title.localeCompare(b.title);
      default:
        return 0;
    }
  });

  if (counterText) {
    counterText.textContent = `${filtered.length} ${filtered.length === 1 ? 'disco encontrado' : 'discos encontrados'}`;
  }

  if (filtered.length === 0) {
    container.className = 'albums-grid';
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        <h3>No se encontraron discos</h3>
        <p>No hay discos que coincidan con los filtros aplicados o aún no has valorado ninguno.</p>
        <button class="btn btn-primary" onclick="switchTab('form')">Iniciar Valoración</button>
      </div>
    `;
    return;
  }

  // Renderizar según el modo de vista seleccionado (compacta horizontal o cuadrícula)
  if (state.catalogViewMode === 'compact') {
    container.className = 'albums-compact-list';
    container.innerHTML = filtered.map(album => {
      const meta = getCountryMeta(album.country);
      const isUnrated = Boolean(album.isUnrated || album.averageRating === null || isNaN(album.averageRating));
      const scoreColor = isUnrated ? 'unrated' : getScoreColorClass(album.averageRating);
      const scoreDisplay = isUnrated ? 'S/V' : album.averageRating.toFixed(2);
      const scoreTitle = isUnrated ? 'Disco sin valorar (no computa en la media de la discografía)' : `Nota media: ${album.averageRating.toFixed(2)}`;
      const totalTracks = album.tracks ? album.tracks.length : 0;
      const computableTracks = getComputableCount(album);
      const excludedTracks = totalTracks - computableTracks;
      const coverSrc = getCoverUrl(album.coverUrl);

      return `
        <div class="album-compact-row" onclick="viewAlbumDetail('${album.id}')">
          <div class="compact-cover-wrap" title="Ver detalle del disco">
            <img src="${coverSrc}" alt="${escapeHtml(album.title)}" loading="lazy" onerror="handleCoverError(this)" />
          </div>

          <div class="compact-main-info">
            <div class="compact-title" title="${escapeHtml(album.title)}">
              ${escapeHtml(album.title)}
            </div>
            <div class="compact-artist" title="${escapeHtml(album.artist)} (${escapeHtml(album.country)})">
              <span>${meta.flag}</span>
              <strong>${escapeHtml(album.artist)}</strong>
              ${album.isCompleteDiscography ? '<span class="badge-mini-complete" title="Discografía completa puntuada">★ Completa</span>' : ''}
            </div>
          </div>

          <div class="compact-meta-col">
            <span class="compact-meta-pill" title="Año de publicación">
              📅 <strong>${album.releaseYear || 'S/F'}</strong>
            </span>
            <span class="compact-meta-pill" title="${totalTracks} canciones en total (${isUnrated ? 'sin notas asignadas' : `${computableTracks} computables para la media`})">
              🎵 <strong>${totalTracks}</strong> ${totalTracks === 1 ? 'canción' : 'canciones'}
              ${excludedTracks > 0 && !isUnrated ? `<small style="color: var(--accent-rose); font-size: 0.75rem;">(${excludedTracks} intro)</small>` : ''}
              ${isUnrated ? `<small style="color: #94a3b8; font-size: 0.75rem;">(S/V)</small>` : ''}
            </span>
            <span class="compact-meta-pill" title="Fecha de valoración">
              📝 ${album.reviewDate || 'Sin fecha'}
            </span>
          </div>

          <div class="compact-score-col">
            <div class="compact-score-badge ${scoreColor}" title="${scoreTitle}">
              ${scoreDisplay}
            </div>
          </div>

          <div class="compact-actions-col" onclick="event.stopPropagation()">
            <button class="btn btn-secondary btn-sm" onclick="viewAlbumDetail('${album.id}')" title="Ver desglose de canciones y notas">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>Notas</span>
            </button>
            <button class="btn btn-outline btn-sm" onclick="editAlbum('${album.id}')" title="Editar disco">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn btn-outline btn-sm" onclick="deleteAlbum('${album.id}')" title="Eliminar disco" style="color: var(--accent-rose);">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
  } else {
    container.className = 'albums-grid';
    container.innerHTML = filtered.map(album => {
      const meta = getCountryMeta(album.country);
      const isUnrated = Boolean(album.isUnrated || album.averageRating === null || isNaN(album.averageRating));
      const scoreColor = isUnrated ? 'unrated' : getScoreColorClass(album.averageRating);
      const scoreDisplay = isUnrated ? 'S/V' : album.averageRating.toFixed(2);
      const scoreTitle = isUnrated ? 'Disco sin valorar (no computa en la media de la discografía)' : `Nota media del disco: ${album.averageRating.toFixed(2)}`;
      const trackCount = album.tracks ? album.tracks.length : 0;
      const computableTracks = getComputableCount(album);
      const coverSrc = getCoverUrl(album.coverUrl);

      return `
        <div class="album-card">
          <div class="album-card-cover" onclick="viewAlbumDetail('${album.id}')">
            <img src="${coverSrc}" alt="${escapeHtml(album.title)}" loading="lazy" onerror="handleCoverError(this)" />
            <div class="vinyl-peek"></div>
            <div class="album-badge-score ${scoreColor}" title="${scoreTitle}">
              ${scoreDisplay}
            </div>
          </div>

          <div class="album-card-body">
            <h3 class="album-card-title" title="${escapeHtml(album.title)}" onclick="viewAlbumDetail('${album.id}')" style="cursor: pointer;">
              ${escapeHtml(album.title)}
            </h3>
            <div class="album-card-artist">
              <span>${meta.flag}</span>
              <span title="${escapeHtml(album.artist)}">${escapeHtml(album.artist)}</span>
            </div>

            <div class="album-card-meta">
              <span>📅 Año: <strong>${album.releaseYear || 'S/F'}</strong></span>
              <span>🎵 ${trackCount} pistas ${isUnrated ? '(Sin valorar)' : `(${computableTracks} computables)`}</span>
              <span title="Fecha de valoración">📝 ${album.reviewDate || 'Sin fecha'}</span>
            </div>

            <div class="album-card-footer">
              <button class="btn btn-secondary btn-sm" onclick="viewAlbumDetail('${album.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Ver Notas
              </button>
              <div style="display: flex; gap: 0.35rem;">
                <button class="btn btn-outline btn-sm" onclick="editAlbum('${album.id}')" title="Editar disco">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="btn btn-outline btn-sm" onclick="deleteAlbum('${album.id}')" title="Eliminar disco" style="color: var(--accent-rose);">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }
}

// ========================================================
// SECCIÓN: ARTISTAS CON DISCOGRAFÍA COMPLETA
// (Requisito: artistas de los cuales he votado todos sus discos,
//  con su nacionalidad y ordenados por la nota media de todos sus discos)
// ========================================================
function renderDiscographies() {
  const container = document.getElementById('discographiesContainer');
  const countText = document.getElementById('discographiesCountText');

  // Agrupar discos por artista
  const artistMap = {};

  state.albums.forEach(album => {
    const artistName = album.artist.trim();
    if (!artistMap[artistName]) {
      artistMap[artistName] = {
        name: artistName,
        country: album.country,
        countryCode: album.countryCode,
        isComplete: album.isCompleteDiscography,
        albums: []
      };
    }
    // Si algún disco tiene marcado discografía completa, considerarlo
    if (album.isCompleteDiscography) {
      artistMap[artistName].isComplete = true;
    }
    artistMap[artistName].albums.push(album);
  });

  // Filtrar solo los que tienen toda su discografía votada
  const completeArtists = Object.values(artistMap).filter(artist => artist.isComplete);

  // Calcular la nota media general de los discos valorados (excluyendo discos sin valorar)
  completeArtists.forEach(artist => {
    const ratedAlbums = artist.albums.filter(alb => !alb.isUnrated && alb.averageRating !== null && !isNaN(alb.averageRating));
    const unratedAlbums = artist.albums.filter(alb => alb.isUnrated || alb.averageRating === null || isNaN(alb.averageRating));
    artist.ratedCount = ratedAlbums.length;
    artist.unratedCount = unratedAlbums.length;
    const totalScore = ratedAlbums.reduce((sum, alb) => sum + alb.averageRating, 0);
    artist.globalAverage = ratedAlbums.length > 0 ? parseFloat((totalScore / ratedAlbums.length).toFixed(2)) : null;
  });

  // Ordenar por nota media de mayor a menor con resolución de empate solicitada:
  // "si es en discografias completas, gana el que mayor numero de discos tenga."
  completeArtists.sort((a, b) => {
    const aHasScore = a.globalAverage !== null;
    const bHasScore = b.globalAverage !== null;
    if (aHasScore && !bHasScore) return -1;
    if (!aHasScore && bHasScore) return 1;
    if (aHasScore && bHasScore) {
      const diff = b.globalAverage - a.globalAverage;
      if (Math.abs(diff) > 0.0001) return diff;
    }
    // Desempate: gana el que mayor número de discos tenga:
    const albumsA = a.albums ? a.albums.length : 0;
    const albumsB = b.albums ? b.albums.length : 0;
    if (albumsB !== albumsA) return albumsB - albumsA;
    return a.name.localeCompare(b.name);
  });

  countText.textContent = `${completeArtists.length} ${completeArtists.length === 1 ? 'artista con discografía completa' : 'artistas con discografía completa'}`;

  if (completeArtists.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
        <h3>No hay artistas con discografía completa</h3>
        <p>Al añadir o editar un disco, marca la casilla <strong>"He valorado todos los discos de este grupo (Discografía completa)"</strong> para que aparezca en este ranking exclusivo con su nota media global.</p>
        <button class="btn btn-primary" onclick="switchTab('form')">Añadir o Marcar un Artista</button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="ranking-list">
      ${completeArtists.map((artist, index) => {
        const meta = getCountryMeta(artist.country);
        const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : '';
        const rankIcon = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;

        // Helper para contar pistas computables (no intros ni excluidas)
        const getComputableCount = (alb) => (alb.tracks || []).filter(t => !t.isExcluded).length;

        // Ordenar discos de este artista por puntuación (de mayor a menor nota)
        const sortedAlbums = [...artist.albums].sort((a, b) => {
          const aUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
          const bUnrated = Boolean(b.isUnrated || b.averageRating === null || isNaN(b.averageRating));
          if (aUnrated && !bUnrated) return 1;
          if (!aUnrated && bUnrated) return -1;
          if (aUnrated && bUnrated) {
            return (b.releaseYear || 0) - (a.releaseYear || 0) || a.title.localeCompare(b.title);
          }
          const diff = (b.averageRating || 0) - (a.averageRating || 0);
          if (Math.abs(diff) > 0.0001) return diff;
          // Desempate por mayor número de canciones computables
          const countA = getComputableCount(a);
          const countB = getComputableCount(b);
          if (countB !== countA) return countB - countA;
          return (b.releaseYear || 0) - (a.releaseYear || 0) || a.title.localeCompare(b.title);
        });

        return `
          <div class="artist-discography-card">
            <div class="artist-disco-header">
              <div class="artist-rank-badge">
                <div class="rank-number ${rankClass}">
                  ${rankIcon}
                </div>
                <div class="artist-disco-title">
                  <h3>
                    <span>${meta.flag}</span>
                    <span>${escapeHtml(artist.name)}</span>
                  </h3>
                  <p>Nacionalidad: <strong>${escapeHtml(artist.country)}</strong> · Discografía 100% evaluada</p>
                </div>
              </div>

              <div class="artist-disco-stats">
                <div class="artist-stat-item">
                  <span class="stat-label">Discos Registrados</span>
                  <span class="stat-val" style="color: var(--accent-blue);">
                    ${artist.albums.length}
                    ${artist.unratedCount > 0 ? `<small style="font-size: 0.72rem; color: var(--text-secondary); display: block;">(${artist.ratedCount} valorados, ${artist.unratedCount} S/V)</small>` : ''}
                  </span>
                </div>
                <div class="artist-stat-item">
                  <span class="stat-label">Media Global</span>
                  <span class="stat-val" style="${artist.globalAverage === null ? 'color: #94a3b8;' : 'color: ' + getScoreHexColor(artist.globalAverage) + '; font-weight: 800;'}">
                    ${artist.globalAverage !== null ? artist.globalAverage.toFixed(2) : 'S/V'}
                  </span>
                </div>
              </div>
            </div>

            <!-- Discos de este artista -->
            <div class="disco-albums-grid">
              ${sortedAlbums.map(alb => {
                const albUnrated = Boolean(alb.isUnrated || alb.averageRating === null || isNaN(alb.averageRating));
                const albScoreDisplay = albUnrated ? 'S/V' : alb.averageRating.toFixed(2);
                const albScoreClass = albUnrated ? 'mini-album-score unrated' : 'mini-album-score ' + getScoreColorClass(alb.averageRating);
                const albTitleAttr = albUnrated ? 'Disco sin valorar (no computa en la media de la discografía)' : `Nota media: ${alb.averageRating.toFixed(2)}`;
                return `
                  <div class="mini-album-item" onclick="viewAlbumDetail('${alb.id}')" title="${albTitleAttr}">
                    <img class="mini-album-cover" src="${getCoverUrl(alb.coverUrl)}" alt="${escapeHtml(alb.title)}" onerror="handleCoverError(this)" />
                    <div class="mini-album-info">
                      <div class="mini-album-title" title="${escapeHtml(alb.title)}">${escapeHtml(alb.title)}</div>
                      <div class="mini-album-year">${alb.releaseYear || ''}</div>
                    </div>
                    <div class="${albScoreClass}">${albScoreDisplay}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

// ========================================================
// SECCIÓN: ESTADÍSTICAS POR PAÍS
// (Requisito: lista de la cantidad de artistas puntuados por país)
// ========================================================
function renderStats() {
  const container = document.getElementById('statsContainer');

  // Mapear países
  const countryStats = {};

  state.albums.forEach(album => {
    const country = album.country || 'Desconocido';
    if (!countryStats[country]) {
      countryStats[country] = {
        name: country,
        artistsSet: new Set(),
        albumsCount: 0,
        ratedAlbumsCount: 0,
        totalScore: 0
      };
    }
    countryStats[country].artistsSet.add(album.artist.trim());
    countryStats[country].albumsCount++;
    const isUnrated = Boolean(album.isUnrated || album.averageRating === null || isNaN(album.averageRating));
    if (!isUnrated) {
      countryStats[country].ratedAlbumsCount++;
      countryStats[country].totalScore += album.averageRating;
    }
  });

  const statsList = Object.values(countryStats).map(c => ({
    name: c.name,
    artistsCount: c.artistsSet.size,
    albumsCount: c.albumsCount,
    ratedAlbumsCount: c.ratedAlbumsCount,
    averageRating: c.ratedAlbumsCount > 0 ? parseFloat((c.totalScore / c.ratedAlbumsCount).toFixed(2)) : 0,
    artists: Array.from(c.artistsSet)
  }));

  // Ordenar de mayor a menor por cantidad de artistas puntuados
  statsList.sort((a, b) => b.artistsCount - a.artistsCount || b.albumsCount - a.albumsCount);

  // Totales
  const totalCountries = statsList.length;
  const allUniqueArtists = new Set(state.albums.map(a => a.artist.trim())).size;
  const totalAlbums = state.albums.length;
  const maxArtists = statsList.length > 0 ? statsList[0].artistsCount : 1;

  container.innerHTML = `
    <!-- Tarjetas de resumen general -->
    <div class="stats-summary-cards">
      <div class="summary-card">
        <div class="summary-card-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
        </div>
        <div>
          <div class="summary-card-val">${totalCountries}</div>
          <div class="summary-card-label">Países Explorados</div>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-card-icon gold">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
        </div>
        <div>
          <div class="summary-card-val">${allUniqueArtists}</div>
          <div class="summary-card-label">Artistas Puntuados</div>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-card-icon emerald">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
        </div>
        <div>
          <div class="summary-card-val">${totalAlbums}</div>
          <div class="summary-card-label">Discos Valorados</div>
        </div>
      </div>
    </div>

    <!-- Tabla y Gráfico de Artistas por País -->
    <div class="country-table-card">
      <table class="country-table">
        <thead>
          <tr>
            <th style="width: 250px;">País / Nacionalidad</th>
            <th style="text-align: center; width: 140px;">Artistas Puntuados</th>
            <th style="width: 320px;">Distribución Visual</th>
            <th style="text-align: center; width: 120px;">Discos</th>
            <th style="text-align: right; width: 120px;">Nota Media</th>
          </tr>
        </thead>
        <tbody>
          ${statsList.map((c, i) => {
            const meta = getCountryMeta(c.name);
            const percentage = Math.round((c.artistsCount / maxArtists) * 100);

            return `
              <tr>
                <td>
                  <div class="country-name-cell">
                    <span style="font-size: 1.3rem;">${meta.flag}</span>
                    <span>${escapeHtml(c.name)}</span>
                  </div>
                  <small style="color: var(--text-muted); font-size: 0.78rem;">
                    ${c.artists.slice(0, 3).map(a => escapeHtml(a)).join(', ')}${c.artists.length > 3 ? ` +${c.artists.length - 3}` : ''}
                  </small>
                </td>
                <td style="text-align: center;">
                  <strong style="font-size: 1.25rem; color: var(--accent-gold);">${c.artistsCount}</strong>
                </td>
                <td>
                  <div style="font-size: 0.78rem; color: var(--text-secondary); display: flex; justify-content: space-between;">
                    <span>${percentage}% relativo</span>
                    <span>${c.artistsCount} de ${allUniqueArtists} total</span>
                  </div>
                  <div class="country-bar-wrap">
                    <div class="country-bar" style="width: ${percentage}%;"></div>
                  </div>
                </td>
                <td style="text-align: center; font-weight: 600;">
                  ${c.albumsCount}
                </td>
                <td style="text-align: right; font-weight: 800; color: ${getScoreHexColor(c.averageRating)}; font-size: 1.1rem;">
                  ${c.averageRating.toFixed(2)}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ========================================================
// MODAL: VER DETALLE COMPLETO DEL DISCO Y CANCIONES
// ========================================================
function setupModalEvents() {
  const modalDetail = document.getElementById('albumDetailModal');
  const modalPaste = document.getElementById('pasteTracksModal');
  const modalRatings = document.getElementById('pasteRatingsModal');

  // Cerrar modales con botón X o botón cancelar
  document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
    });
  });

  // Cerrar haciendo clic en el fondo semitransparente del modal
  window.addEventListener('click', (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('active');
    }
  });

  // Cerrar con tecla Escape
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    }
  });

  // Confirmar pegar canciones
  const btnConfirmTracks = document.getElementById('btnConfirmPasteTracks');
  if (btnConfirmTracks) {
    btnConfirmTracks.addEventListener('click', handlePasteTracksConfirm);
  }

  // Confirmar pegar notas
  const btnConfirmRatings = document.getElementById('btnConfirmPasteRatings');
  if (btnConfirmRatings) {
    btnConfirmRatings.addEventListener('click', handlePasteRatingsConfirm);
  }
}

function viewAlbumDetail(albumId) {
  const album = state.albums.find(a => a.id === albumId);
  if (!album) return;

  const modal = document.getElementById('albumDetailModal');
  const body = document.getElementById('albumDetailBody');
  const meta = getCountryMeta(album.country);
  const isUnrated = Boolean(album.isUnrated || album.averageRating === null || isNaN(album.averageRating));
  const scoreColor = isUnrated ? 'unrated' : getScoreColorClass(album.averageRating);

  // Canción con nota más alta (Top Track) - ignorando las marcadas con X o discos sin valorar
  let bestTrack = null;
  if (!isUnrated && album.tracks && album.tracks.length > 0) {
    const validTracks = album.tracks.filter(t => t.rating !== null && t.rating !== 'X' && !t.isExcluded && !isNaN(t.rating));
    if (validTracks.length > 0) {
      bestTrack = validTracks.reduce((prev, curr) => (curr.rating > prev.rating ? curr : prev), validTracks[0]);
    }
  }

  body.innerHTML = `
    <div class="detail-album-header">
      <img class="detail-cover" src="${getCoverUrl(album.coverUrl)}" alt="${escapeHtml(album.title)}" onerror="handleCoverError(this)" />
      <div class="detail-info">
        <h2>${escapeHtml(album.title)}</h2>
        <div class="detail-artist">
          <span>${meta.flag}</span> ${escapeHtml(album.artist)} (${escapeHtml(album.country)})
        </div>

        <div style="display: flex; gap: 1rem; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap;">
          ${isUnrated ? `
            <div class="detail-score-circle unrated">
              ⚪ Disco Sin Valorar (No computa en la media de la discografía)
            </div>
          ` : `
            <div class="detail-score-circle ${scoreColor}">
              ⭐ Nota Media: ${album.averageRating.toFixed(2)} / 10
            </div>
          `}
          ${album.isCompleteDiscography ? '<span class="score-status-tag complete">Discografía Completa</span>' : ''}
        </div>

        <div style="font-size: 0.85rem; color: var(--text-secondary); display: flex; gap: 1rem; flex-wrap: wrap;">
          <span>📅 Publicación: <strong>${album.releaseDate || album.releaseYear}</strong></span>
          <span>📝 Puntuado el: <strong>${album.reviewDate || 'Sin fecha'}</strong></span>
        </div>

        ${bestTrack ? `
          <div style="margin-top: 0.65rem; font-size: 0.85rem; background: rgba(245, 158, 11, 0.1); border-left: 3px solid var(--accent-gold); padding: 0.35rem 0.65rem; border-radius: 4px;">
            🏆 <strong>Canción destacada:</strong> "${escapeHtml(bestTrack.title)}" con un <strong>${bestTrack.rating.toFixed(1)}</strong>
          </div>
        ` : ''}
      </div>
    </div>

    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
      <h4 style="font-size: 1rem; font-weight: 700; color: var(--text-main);">
        Desglose de Canciones (${album.tracks ? album.tracks.length : 0} pistas)
      </h4>
      <small style="color: var(--text-secondary);">${isUnrated ? 'Disco sin valorar · Las canciones no tienen nota asignada' : 'Media: suma de notas / canciones puntuadas (intros con X no computan)'}</small>
    </div>

    <div class="detail-tracks-list">
      ${album.tracks && album.tracks.length > 0 ? album.tracks.map((track, i) => {
        const isX = (track.rating === 'X' || track.isExcluded);
        const ratingVal = (!isX && track.rating !== null && !isNaN(track.rating)) ? track.rating : null;
        const percentage = ratingVal !== null ? Math.round(ratingVal * 10) : 0;
        return `
          <div class="detail-track-row ${isX ? 'is-x-track' : ''}">
            <div class="detail-track-title-wrap">
              <span class="detail-track-number">#${i + 1}</span>
              <span class="detail-track-name">${escapeHtml(track.title)}</span>
              ${isX ? '<span class="badge-x-track">X (Intro / No computable)</span>' : ''}
            </div>
            <div class="detail-track-score-wrap">
              ${isX ? `
                <span class="detail-track-score-x" title="No computa para la nota media del disco">
                  [X] Sin nota
                </span>
              ` : `
                <div class="detail-track-bar">
                  <div class="detail-track-bar-fill" style="width: ${percentage}%;"></div>
                </div>
                <span class="detail-track-score" style="color: ${ratingVal !== null ? getScoreHexColor(ratingVal) : 'var(--text-muted)'};">
                  ${ratingVal !== null ? ratingVal.toFixed(1) : '-'}
                </span>
              `}
            </div>
          </div>
        `;
      }).join('') : '<p>Sin canciones registradas</p>'}
    </div>
  `;

  // Configurar botones del pie del modal
  document.getElementById('btnModalEdit').onclick = () => {
    modal.classList.remove('active');
    editAlbum(album.id);
  };

  document.getElementById('btnModalDelete').onclick = () => {
    modal.classList.remove('active');
    deleteAlbum(album.id);
  };

  modal.classList.add('active');
}

function getScoreHexColor(score) {
  if (isNaN(score) || score === null) return '#f59e0b';
  if (score >= 8.0) return '#10b981'; // 8 o más verde
  if (score >= 7.0) return '#38bdf8'; // 7 o más azul
  if (score >= 6.0) return '#f59e0b'; // 6 o más amarillo
  return '#f43f5e';                   // de 0 a 5.99 en rojo
}

// ========================================================
// IMPORTAR / EXPORTAR / COPIAS DE SEGURIDAD
// ========================================================
function exportToJson() {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state.albums, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `mis_discos_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast('Copia de seguridad JSON descargada', 'success');
}

function exportToCsv() {
  let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
  csvContent += 'Artista;Disco;Pais;Año Publicacion;Fecha Valoracion;Nota Media;Discografia Completa;Num Canciones\r\n';

  state.albums.forEach(a => {
    const isUnrated = Boolean(a.isUnrated || a.averageRating === null || isNaN(a.averageRating));
    const scoreStr = isUnrated ? 'SIN VALORAR' : (typeof a.averageRating === 'number' ? a.averageRating.toFixed(2) : a.averageRating).toString().replace('.', ',');
    const row = [
      `"${(a.artist || '').replace(/"/g, '""')}"`,
      `"${(a.title || '').replace(/"/g, '""')}"`,
      `"${(a.country || '').replace(/"/g, '""')}"`,
      a.releaseYear || '',
      a.reviewDate || '',
      scoreStr,
      a.isCompleteDiscography ? 'SI' : 'NO',
      a.tracks ? a.tracks.length : 0
    ].join(';');
    csvContent += row + '\r\n';
  });

  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', encodeURI(csvContent));
  downloadAnchor.setAttribute('download', `catalogo_discos_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  showToast('Archivo CSV para Excel descargado', 'success');
}

function triggerImportJson() {
  const fileInput = document.getElementById('jsonFileInput');
  if (fileInput) {
    fileInput.value = '';
    fileInput.click();
  } else {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.style.display = 'none';
    document.body.appendChild(input);
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) handleJsonFileImport(file);
      input.remove();
    };
    input.click();
  }
}

function handleJsonFileImport(file) {
  if (!file) return;
  const reader = new FileReader();

  reader.onload = async (event) => {
    try {
      const content = event.target.result;
      const imported = JSON.parse(content);

      // Extraer listado de discos de formatos comunes
      let list = null;
      if (Array.isArray(imported)) {
        list = imported;
      } else if (imported && Array.isArray(imported.albums)) {
        list = imported.albums;
      } else if (imported && Array.isArray(imported.discoteca_albums)) {
        list = imported.discoteca_albums;
      } else if (imported && Array.isArray(imported.data)) {
        list = imported.data;
      } else if (imported && typeof imported === 'object' && (imported.title || imported.artist)) {
        list = [imported];
      }

      if (!list || !Array.isArray(list) || list.length === 0) {
        showToast('El archivo no contiene un listado de discos válido', 'error');
        return;
      }

      // Si el usuario ya tiene discos guardados, ofrecer opción segura de FUSIONAR / SUMAR
      if (state.albums.length > 0) {
        const confirmMerge = confirm(
          `El archivo contiene ${list.length} discos y actualmente tienes ${state.albums.length} guardados en tu lista.\n\n` +
          `¿Deseas AÑADIRLOS a tu lista sin borrar lo que ya tienes?\n\n` +
          `• Pulsa ACEPTAR para CONSERVAR tus discos y sumar los del archivo.\n` +
          `• Pulsa CANCELAR si deseas REEMPLAZAR tu lista actual por los del archivo.`
        );

        if (confirmMerge) {
          // Fusionar sin duplicar
          const existingKeys = new Set(state.albums.map(a => `${(a.artist||'').toLowerCase()}___${(a.title||'').toLowerCase()}`));
          const existingIds = new Set(state.albums.map(a => a.id));
          let added = 0;
          const addedAlbums = [];

          list.forEach(alb => {
            const key = `${(alb.artist||'').toLowerCase()}___${(alb.title||'').toLowerCase()}`;
            if (!existingKeys.has(key)) {
              if (existingIds.has(alb.id) || !alb.id) {
                alb.id = `alb-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
              }
              state.albums.push(alb);
              addedAlbums.push(alb);
              existingKeys.add(key);
              existingIds.add(alb.id);
              added++;
            }
          });

          await saveAlbums(false, { syncAlbums: addedAlbums });
          renderAllViews();
          showToast(`¡Importación completada! Se sumaron ${added} discos nuevos conservando los que ya tenías.`, 'success');
          return;
        } else {
          const confirmReplace = confirm(
            `⚠️ ATENCIÓN: Has elegido REEMPLAZAR tus ${state.albums.length} discos actuales.\n\n` +
            `¿Estás seguro de que quieres reemplazar toda tu lista por los ${list.length} discos del archivo?`
          );
          if (!confirmReplace) return;
          state.albums = list;
          await saveAlbums(false);
          renderAllViews();
          showToast(`¡Colección actualizada con ${list.length} discos importados!`, 'success');
          return;
        }
      } else {
        // No había discos, importar directamente
        state.albums = list;
        await saveAlbums(false);
        renderAllViews();
        showToast(`¡Se han importado ${list.length} discos correctamente!`, 'success');
      }
    } catch (err) {
      console.error('Error importando JSON:', err);
      showToast('Error al procesar el archivo JSON: formato corrupto o no válido', 'error');
    }
  };

  reader.onerror = () => {
    showToast('Error al leer el archivo desde tu equipo', 'error');
  };

  reader.readAsText(file, 'utf-8');
}

// ========================================================
// TOAST NOTIFICACIONES
// ========================================================
function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
    <span>${escapeHtml(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

function escapeHtml(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeXml(text) {
  return escapeHtml(text);
}

// ========================================================
// CONTROL DE SUPABASE EN LA INTERFAZ (MODAL Y ACCIONES)
// ========================================================
function openSupabaseModal() {
  const modal = document.getElementById('supabaseModal');
  const urlInput = document.getElementById('supabaseUrlInput');
  const keyInput = document.getElementById('supabaseKeyInput');
  const reqAuthCheck = document.getElementById('supabaseRequireAuthCheckbox');
  const authEmailWrap = document.getElementById('supabaseAuthEmailWrap');
  const authEmailInput = document.getElementById('supabaseAuthEmailInput');
  const btnDisconnect = document.getElementById('btnDisconnectSupabase');

  const { url, anonKey } = getSupabaseCredentials();
  const { requireAuth, authEmail } = getAuthConfig();

  if (urlInput) urlInput.value = url;
  if (keyInput) keyInput.value = anonKey;
  if (reqAuthCheck) {
    reqAuthCheck.checked = requireAuth;
    reqAuthCheck.onchange = () => {
      if (authEmailWrap) authEmailWrap.style.display = reqAuthCheck.checked ? 'block' : 'none';
    };
  }
  if (authEmailWrap) authEmailWrap.style.display = requireAuth ? 'block' : 'none';
  if (authEmailInput) authEmailInput.value = authEmail;

  if (btnDisconnect) {
    btnDisconnect.style.display = (url || anonKey) ? 'inline-flex' : 'none';
  }

  if (state.supabaseConnected) {
    updateSupabaseUI('connected', `Conectado a Supabase (${state.albums.length} discos sincronizados)`);
  } else if (url && anonKey) {
    updateSupabaseUI('error', 'Credenciales configuradas pero no se pudo conectar');
  } else {
    updateSupabaseUI('disconnected', 'No conectado a Supabase');
  }

  if (modal) modal.classList.add('active');
}

function closeSupabaseModal() {
  const modal = document.getElementById('supabaseModal');
  if (modal) modal.classList.remove('active');
}

async function saveSupabaseConfigFromModal() {
  const urlInput = document.getElementById('supabaseUrlInput');
  const keyInput = document.getElementById('supabaseKeyInput');
  const reqAuthCheck = document.getElementById('supabaseRequireAuthCheckbox');
  const authEmailInput = document.getElementById('supabaseAuthEmailInput');

  const rawUrl = urlInput ? urlInput.value.trim() : '';
  const url = normalizeSupabaseUrl(rawUrl);
  const key = (keyInput ? keyInput.value.trim() : '');
  const requireAuth = reqAuthCheck ? reqAuthCheck.checked : false;
  const authEmail = authEmailInput ? authEmailInput.value.trim() : '';

  if (urlInput && url && url !== rawUrl) {
    urlInput.value = url;
  }

  if (!url || !key) {
    showToast('Por favor introduce la Project URL y la API Key (anon / publishable) de Supabase', 'error');
    return;
  }

  localStorage.setItem('discoteca_supabase_url', url);
  localStorage.setItem('discoteca_supabase_anon_key', key);
  localStorage.setItem('discoteca_require_auth', requireAuth ? 'true' : 'false');
  if (authEmail) {
    localStorage.setItem('discoteca_auth_email', authEmail);
  }
  state.supabase = null; // Recrear cliente con las nuevas credenciales

  updateSupabaseUI('disconnected', 'Probando conexión con Supabase...');
  showToast('Conectando a Supabase...', 'info');

  const success = await initSupabase();

  if (requireAuth && !state.authSession) {
    closeSupabaseModal();
    showAuthLockScreen('');
    showToast('Introduce tu correo y contraseña de Supabase para desbloquear', 'info');
    return;
  }

  if (success) {
    showToast('¡Conectado exitosamente con Supabase!', 'success');
    try {
      const { data } = await state.supabase.from('albums').select('id').range(0, 999);
      const remoteCount = Array.isArray(data) ? data.length : 0;
      const localCount = state.albums.length;

      if (remoteCount === 0 && localCount > 0) {
        const uploadConfirm = confirm(
          `¡Conexión establecida con éxito!\n\n` +
          `La tabla de Supabase está vacía y actualmente tienes ${localCount} discos en tu colección local.\n\n` +
          `¿Deseas subir todos tus discos a Supabase ahora mismo?`
        );
        if (uploadConfirm) {
          await uploadAllAlbumsToSupabase();
        }
      } else if (remoteCount > 0 && localCount > 0) {
        const uploadMergeConfirm = confirm(
          `¡Conexión establecida con éxito!\n\n` +
          `• En tu navegador actual tienes: ${localCount} discos.\n` +
          `• En Supabase actualmente hay: ${remoteCount} discos.\n\n` +
          `• Pulsa ACEPTAR para SUBIR tus ${localCount} discos locales a Supabase (sin perder ninguno).\n` +
          `• Pulsa CANCELAR si prefieres DESCARGAR los ${remoteCount} discos que ya están en Supabase.`
        );
        if (uploadMergeConfirm) {
          await uploadAllAlbumsToSupabase();
        } else {
          await downloadAllAlbumsFromSupabase();
        }
      } else if (remoteCount > 0 && localCount === 0) {
        await downloadAllAlbumsFromSupabase();
      }
    } catch (_) {}
  } else {
    showToast('No se pudo conectar a Supabase. Comprueba la URL, la Key y que hayas ejecutado el archivo SQL.', 'error');
  }
}

function disconnectSupabase() {
  if (confirm('¿Deseas desconectar Supabase de esta aplicación? Tus discos locales se conservarán intactos.')) {
    if (state.supabase) {
      try { state.supabase.auth.signOut(); } catch (_) {}
    }
    localStorage.removeItem('discoteca_supabase_url');
    localStorage.removeItem('discoteca_supabase_anon_key');
    localStorage.removeItem('discoteca_supabase_synced_once');
    localStorage.removeItem('discoteca_require_auth');
    if (window.SUPABASE_CONFIG) {
      window.SUPABASE_CONFIG.url = '';
      window.SUPABASE_CONFIG.anonKey = '';
      window.SUPABASE_CONFIG.requireAuth = false;
    }
    state.supabase = null;
    state.supabaseConnected = false;
    state.authSession = null;
    updateSupabaseUI('disconnected', 'No conectado a Supabase');
    const urlInput = document.getElementById('supabaseUrlInput');
    const keyInput = document.getElementById('supabaseKeyInput');
    const reqAuthCheck = document.getElementById('supabaseRequireAuthCheckbox');
    const btnLock = document.getElementById('btnLockApp');
    if (urlInput) urlInput.value = '';
    if (keyInput) keyInput.value = '';
    if (reqAuthCheck) reqAuthCheck.checked = false;
    if (btnLock) btnLock.style.display = 'none';
    showToast('Supabase desconectado. Modo local activo.', 'info');
  }
}

async function uploadAllAlbumsToSupabase() {
  if (!state.supabase || !state.supabaseConnected) {
    showToast('Primero debes conectar tu proyecto de Supabase', 'error');
    return;
  }

  if (state.albums.length === 0) {
    showToast('No hay discos en tu colección local para subir', 'error');
    return;
  }

  try {
    const total = state.albums.length;
    showToast(`Subiendo ${total} discos a Supabase...`, 'info');
    updateSupabaseUI('connected', `Subiendo ${total} discos a Supabase...`);

    const { error } = await upsertAlbumsToSupabaseInBatches(state.albums, 20);

    if (error) {
      console.error('Error subiendo discos:', error);
      showToast(`Error al subir a Supabase: ${error.message}`, 'error');
      updateSupabaseUI('error', `Error subiendo: ${error.message}`);
      return;
    }

    localStorage.setItem('discoteca_supabase_synced_once', 'true');
    showToast(`¡Éxito! Se han subido ${total} discos a Supabase.`, 'success');
    updateSupabaseUI('connected', `Conectado a Supabase (${total} discos sincronizados)`);
  } catch (err) {
    console.error('Error:', err);
    showToast(`Fallo de conexión: ${err.message}`, 'error');
  }
}

async function downloadAllAlbumsFromSupabase() {
  if (!state.supabase || !state.supabaseConnected) {
    showToast('Primero debes conectar tu proyecto de Supabase', 'error');
    return;
  }

  try {
    showToast('Consultando datos de Supabase...', 'info');
    const { data, error } = await fetchAllAlbumsFromSupabase();

    if (error) {
      showToast(`Error de Supabase: ${error.message}`, 'error');
      return;
    }

    if (!Array.isArray(data) || data.length === 0) {
      showToast('La tabla de Supabase no contiene discos.', 'info');
      return;
    }

    state.albums = data.map(supabaseRowToAlbum);
    localStorage.setItem('discoteca_supabase_synced_once', 'true');
    saveAlbumsLocally();
    syncArtistImagesFromAlbums();
    renderAllViews();
    updateSupabaseUI('connected', `Conectado a Supabase (${data.length} discos sincronizados)`);
    showToast(`¡Se han descargado y cargado ${data.length} discos desde Supabase!`, 'success');
  } catch (err) {
    showToast(`Error al descargar: ${err.message}`, 'error');
  }
}

async function syncFromSupabaseSilent() {
  if (!state.supabase || !state.supabaseConnected) return;
  if (state.isSyncingFromSupabase || Date.now() < state.suppressRealtimeUntil) return;
  state.isSyncingFromSupabase = true;
  try {
    const { data, error } = await fetchAllAlbumsFromSupabase();
    if (!error && Array.isArray(data) && data.length > 0) {
      state.albums = data.map(supabaseRowToAlbum);
      localStorage.setItem('discoteca_supabase_synced_once', 'true');
      saveAlbumsLocally();
      syncArtistImagesFromAlbums();
      renderAllViews();
    }
  } catch (_) {} finally {
    state.isSyncingFromSupabase = false;
  }
}

// // Exponer funciones globales en window para llamadas inline HTML
window.switchTab = switchTab;
window.viewAlbumDetail = viewAlbumDetail;
window.editAlbum = editAlbum;
window.deleteAlbum = deleteAlbum;
window.exportToJson = exportToJson;
window.exportToCsv = exportToCsv;
window.triggerImportJson = triggerImportJson;
window.importFromJson = triggerImportJson;
window.handleJsonFileImport = handleJsonFileImport;
window.toggleNoReviewDate = toggleNoReviewDate;
window.setNoReviewDateState = setNoReviewDateState;
window.setCatalogViewMode = setCatalogViewMode;
window.handleCoverError = handleCoverError;
window.openPasteTracksModal = openPasteTracksModal;
window.closePasteTracksModal = closePasteTracksModal;
window.handlePasteTracksConfirm = handlePasteTracksConfirm;
window.openPasteRatingsModal = openPasteRatingsModal;
window.closePasteRatingsModal = closePasteRatingsModal;
window.handlePasteRatingsConfirm = handlePasteRatingsConfirm;
window.toggleUnratedAlbum = toggleUnratedAlbum;
window.setUnratedAlbumState = setUnratedAlbumState;
window.toggleArtistGroup = toggleArtistGroup;
window.renderArtists = renderArtists;
window.openArtistImageModal = openArtistImageModal;
window.closeArtistImageModal = closeArtistImageModal;
window.saveArtistImageFromModal = saveArtistImageFromModal;
window.removeArtistImage = removeArtistImage;
window.handleArtistImageError = handleArtistImageError;
window.openSupabaseModal = openSupabaseModal;
window.closeSupabaseModal = closeSupabaseModal;
window.saveSupabaseConfigFromModal = saveSupabaseConfigFromModal;
window.disconnectSupabase = disconnectSupabase;
window.uploadAllAlbumsToSupabase = uploadAllAlbumsToSupabase;
window.downloadAllAlbumsFromSupabase = downloadAllAlbumsFromSupabase;
window.lockAppAndSignOut = lockAppAndSignOut;

