(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'cc_demo_users',
    TOKEN: 'campus_token',
    CURRENT_USER: 'campus_user',
    COMMENTS: 'cc_comments_overrides',
    TESTIMONIAL_RATINGS: 'cc_testimonial_ratings',
    AUTH_RATINGS: 'cc_auth_ratings',
    RESETS: 'cc_demo_resets',
    MESSAGES: 'cc_contact_messages'
  };

  let cachedColleges = null;
  let cachedPlacements = null;
  let cachedTestimonials = null;
  let cachedComments = null;
  let backendAvailable = null;

  function readLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeLS(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  async function safeFetchJson(url, options, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller && timeoutMs ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, Object.assign({}, options || {}, controller ? { signal: controller.signal } : {}));
      if (timer) clearTimeout(timer);
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return { ok: false, status: resp.status, data: null, nonJson: true };
      const data = await resp.json();
      return { ok: resp.ok, status: resp.status, data };
    } catch (err) {
      if (timer) clearTimeout(timer);
      return { ok: false, status: 0, data: null, error: err };
    }
  }

  async function detectBackend() {
    if (backendAvailable !== null) return backendAvailable;
    const host = (global.location && global.location.hostname) || '';
    // On static hosts (like Vercel), skip waiting for Express API failures if health isn't JSON
    const res = await safeFetchJson('/api/chat/health', { method: 'GET' }, 1500);
    backendAvailable = Boolean(res.ok && res.data && res.data.ok);
    if (!backendAvailable && /vercel\.app$/i.test(host)) {
      backendAvailable = false;
    }
    return backendAvailable;
  }

  async function loadStaticJson(path) {
    const resp = await fetch(path);
    if (!resp.ok) throw new Error('Failed to load ' + path);
    return resp.json();
  }

  async function getColleges(query) {
    if (await detectBackend()) {
      const url = '/api/colleges' + (query ? '?q=' + encodeURIComponent(query) : '');
      const res = await safeFetchJson(url);
      if (res.ok && Array.isArray(res.data)) return res.data;
    }
    if (!cachedColleges) {
      cachedColleges = await loadStaticJson('/data/colleges.json');
    }
    const q = (query || '').trim().toLowerCase();
    if (!q) return cachedColleges.slice();
    return cachedColleges.filter((c) => {
      const hay = [
        c.name,
        c.city,
        c.type,
        c.rank ? String(c.rank) : '',
        (c.courses || []).join(' '),
        (c.placements && c.placements.topRecruiters ? c.placements.topRecruiters.join(' ') : ''),
        c.accreditation || ''
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  async function getCollegeByRank(rank) {
    const r = Number(rank);
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/colleges/' + encodeURIComponent(r));
      if (res.ok && res.data) return res.data;
    }
    const list = await getColleges('');
    return list.find((c) => Number(c.rank) === r) || null;
  }

  async function getPlacementsByRank(rank) {
    const r = String(rank);
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/placements/' + encodeURIComponent(r));
      if (res.ok && res.data) return res.data;
    }
    if (!cachedPlacements) {
      cachedPlacements = await loadStaticJson('/data/placements.json').catch(() => ({}));
    }
    const college = await getCollegeByRank(r);
    return Object.assign({}, (college && college.placements) || {}, cachedPlacements[r] || {});
  }

  function applyLocalTestimonialOverrides(list) {
    const helpMap = readLS(STORAGE_KEYS.TESTIMONIAL_RATINGS, {});
    const authMap = readLS(STORAGE_KEYS.AUTH_RATINGS, {});
    return (list || []).map((t) => {
      const copy = Object.assign({}, t);
      const id = String(copy.id);
      if (helpMap[id]) {
        copy.helpfulCount = (copy.helpfulCount || 0) + (helpMap[id].helpful || 0);
        copy.totalRatings = (copy.totalRatings || 0) + (helpMap[id].total || 0);
      }
      if (Array.isArray(authMap[id]) && authMap[id].length) {
        copy.reviewRatings = (Array.isArray(copy.reviewRatings) ? copy.reviewRatings.slice() : []).concat(authMap[id]);
      }
      return copy;
    });
  }

  async function getTestimonials(collegeRank) {
    let list = null;
    if (await detectBackend()) {
      const url = collegeRank != null
        ? '/api/colleges/' + encodeURIComponent(collegeRank) + '/testimonials'
        : '/api/testimonials';
      const res = await safeFetchJson(url);
      if (res.ok && Array.isArray(res.data)) list = res.data;
    }
    if (!list) {
      if (!cachedTestimonials) {
        cachedTestimonials = await loadStaticJson('/data/testimonials.json').catch(() => []);
      }
      list = applyLocalTestimonialOverrides(cachedTestimonials);
      if (collegeRank != null) {
        list = list.filter((t) => Number(t.collegeRank) === Number(collegeRank));
      }
    }
    return list;
  }

  async function rateReview(reviewId, isHelpful) {
    const id = Number(reviewId);
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/rate-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId: id, isHelpful: Boolean(isHelpful) })
      });
      if (res.ok && res.data && res.data.success) return res.data;
    }
    const map = readLS(STORAGE_KEYS.TESTIMONIAL_RATINGS, {});
    const key = String(id);
    if (!map[key]) map[key] = { helpful: 0, total: 0 };
    if (isHelpful) map[key].helpful += 1;
    map[key].total += 1;
    writeLS(STORAGE_KEYS.TESTIMONIAL_RATINGS, map);
    return { success: true, local: true };
  }

  async function rateReviewAuthenticity(reviewId, rating) {
    const id = Number(reviewId);
    const val = Number(rating);
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/rate-review-authenticity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId: id, rating: val })
      });
      if (res.ok && res.data && res.data.success) return res.data;
    }
    const map = readLS(STORAGE_KEYS.AUTH_RATINGS, {});
    const key = String(id);
    if (!Array.isArray(map[key])) map[key] = [];
    map[key].push(val);
    writeLS(STORAGE_KEYS.AUTH_RATINGS, map);
    return { success: true, local: true };
  }

  async function getComments(rank) {
    const r = String(rank);
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/colleges/' + encodeURIComponent(r) + '/comments');
      if (res.ok && Array.isArray(res.data)) return res.data;
    }
    if (!cachedComments) {
      cachedComments = await loadStaticJson('/data/comments.json').catch(() => ({}));
    }
    const base = Array.isArray(cachedComments[r]) ? cachedComments[r] : [];
    const overrides = readLS(STORAGE_KEYS.COMMENTS, {});
    const local = Array.isArray(overrides[r]) ? overrides[r] : [];
    return base.concat(local);
  }

  async function postComment(rank, payload) {
    const r = String(rank);
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;

    if (await detectBackend()) {
      const res = await safeFetchJson('/api/colleges/' + encodeURIComponent(r) + '/comments', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      if (res.ok && res.data && res.data.success) return res.data;
    }
    const user = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    const entry = {
      id: 'local-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      username: payload.username || user || 'Anonymous Student',
      text: String(payload.text || '').trim(),
      rating: Number(payload.rating) || 5,
      createdAt: new Date().toISOString()
    };
    const overrides = readLS(STORAGE_KEYS.COMMENTS, {});
    if (!Array.isArray(overrides[r])) overrides[r] = [];
    overrides[r].push(entry);
    writeLS(STORAGE_KEYS.COMMENTS, overrides);
    return { success: true, comment: entry, local: true };
  }

  async function login(username, password) {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      if (res.data && typeof res.data.success === 'boolean') {
        if (res.ok && res.data.success) {
          localStorage.setItem(STORAGE_KEYS.TOKEN, res.data.token);
          localStorage.setItem(STORAGE_KEYS.CURRENT_USER, username);
        }
        return res.data;
      }
    }
    // Demo localStorage auth fallback
    const users = readLS(STORAGE_KEYS.USERS, []);
    const found = users.find((u) => (u.username === username || (u.email && u.email === username)) && u.password === password);
    if (!found) {
      return { success: false, message: 'Invalid credentials. In demo mode, sign up first to create a local account.' };
    }
    const token = 'demo-' + btoa(found.username + ':' + Date.now()).replace(/=/g, '');
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, found.username);
    return { success: true, token, local: true };
  }

  async function signup(payload) {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.data && typeof res.data.success === 'boolean') return res.data;
    }
    const users = readLS(STORAGE_KEYS.USERS, []);
    if (users.find((u) => u.username === payload.username || (payload.email && u.email === payload.email))) {
      return { success: false, message: 'User already exists' };
    }
    users.push({
      username: payload.username,
      fullname: payload.fullname || '',
      email: payload.email || null,
      password: payload.password,
      createdAt: new Date().toISOString()
    });
    writeLS(STORAGE_KEYS.USERS, users);
    return { success: true, message: 'Account created (saved locally in demo mode)', local: true };
  }

  async function forgotPassword(payload) {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.data && typeof res.data.success === 'boolean') return res.data;
    }
    const users = readLS(STORAGE_KEYS.USERS, []);
    const ident = payload.email || payload.username;
    const found = users.find((u) => u.username === ident || (u.email && u.email === ident));
    if (!found) return { success: false, message: 'No local demo account found with that username or email.' };
    const token = 'rst_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const resets = readLS(STORAGE_KEYS.RESETS, []);
    resets.push({ username: found.username, token, expires: Date.now() + 3600000 });
    writeLS(STORAGE_KEYS.RESETS, resets);
    return {
      success: true,
      local: true,
      resetUrl: '/reset?token=' + encodeURIComponent(token),
      message: 'Demo reset link generated locally (no email sent).'
    };
  }

  async function resetPassword(token, newPassword) {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword })
      });
      if (res.data && typeof res.data.success === 'boolean') return res.data;
    }
    const resets = readLS(STORAGE_KEYS.RESETS, []);
    const idx = resets.findIndex((r) => r.token === token && r.expires > Date.now());
    if (idx === -1) return { success: false, message: 'Invalid or expired reset token.' };
    const username = resets[idx].username;
    resets.splice(idx, 1);
    writeLS(STORAGE_KEYS.RESETS, resets);
    const users = readLS(STORAGE_KEYS.USERS, []);
    const uidx = users.findIndex((u) => u.username === username);
    if (uidx === -1) return { success: false, message: 'Account not found.' };
    users[uidx].password = newPassword;
    writeLS(STORAGE_KEYS.USERS, users);
    return { success: true, message: 'Password updated locally.', local: true };
  }

  async function getChatConfig() {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/chat/config');
      if (res.ok && res.data) return res.data;
    }
    return { openai: false, local: true };
  }

  async function localSmartChatReply(message) {
    const lc = String(message || '').trim().toLowerCase();
    if (!lc) return 'Please type a question about colleges, placements, fees, courses, or admissions.';
    const colleges = await getColleges('');

    if (/\b(hi|hello|hey|namaste)\b/.test(lc)) {
      return 'Hello! I\'m the Campus Connect Assistant. Ask me about top engineering colleges in Telangana, placements, average packages, fees, recruiters, or admissions!';
    }
    if (/(top|best|recommend).*(college|institute|rank)/.test(lc) || /\btop\s*5\b|\btop\s*10\b/.test(lc)) {
      const top = colleges.slice().sort((a, b) => (a.rank || 999) - (b.rank || 999)).slice(0, 5);
      return 'Top 5 Telangana engineering colleges on Campus Connect:\n' +
        top.map((c) => `#${c.rank} ${c.name} — Avg: ${(c.placements && c.placements.avgPackage) || 'N/A'}, Fees: ${c.annualFees || 'N/A'}`).join('\n');
    }
    // Match a specific college mentioned in query
    const matched = colleges.find((c) => {
      const nameLc = (c.name || '').toLowerCase();
      const abbr = (nameLc.match(/\(([^)]+)\)/) || [])[1] || '';
      const words = nameLc.replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 3);
      return (abbr && lc.includes(abbr)) ||
        (lc.includes('iit') && nameLc.includes('indian institute of technology')) ||
        (lc.includes('iiit') && nameLc.includes('international institute')) ||
        (lc.includes('nit') && nameLc.includes('national institute of technology')) ||
        (lc.includes('bits') && nameLc.includes('birla')) ||
        (lc.includes('jntu') && nameLc.includes('jntu')) ||
        (lc.includes('osmania') && nameLc.includes('osmania')) ||
        (lc.includes('cbit') && nameLc.includes('chaitanya bharathi')) ||
        (lc.includes('vasavi') && nameLc.includes('vasavi')) ||
        (lc.includes('vnr') && nameLc.includes('vnr')) ||
        (lc.includes('snist') && nameLc.includes('sreenidhi')) ||
        (lc.includes('mvsr') && nameLc.includes('mvsr')) ||
        (lc.includes('iare') && nameLc.includes('aeronautical')) ||
        (lc.includes('kmit') && nameLc.includes('keshav memorial')) ||
        words.some((w) => w.length >= 6 && lc.includes(w));
    });

    if (matched) {
      const p = matched.placements || {};
      const recs = (p.topRecruiters || []).slice(0, 4).join(', ') || 'N/A';
      return `#${matched.rank} ${matched.name} (${matched.city || 'Telangana'})\n• Type: ${matched.type || 'Engineering'}\n• Annual Fees: ${matched.annualFees || 'N/A'}\n• Avg Package: ${p.avgPackage || 'N/A'}\n• Top Recruiters: ${recs}\n• Courses: ${(matched.courses || []).join(', ') || 'N/A'}`;
    }

    if (/admission|apply|exam|jee|eamcet|eapcet|gate|cutoff/.test(lc)) {
      return 'Engineering admissions in Telangana primarily accept JEE Main/Advanced (IIT, IIIT, NIT), BITSAT (BITS Hyderabad), and TG EAPCET (state colleges like OU, JNTU, CBIT, Vasavi, VNR, MVSR). M.Tech admissions typically use GATE or TG PGECET.';
    }
    if (/scholar|fee|budget|cheap|afford/.test(lc)) {
      const lowFee = colleges.filter((c) => {
        const m = String(c.annualFees || '').replace(/,/g, '').match(/(\d+)/);
        return m && Number(m[1]) <= 120000;
      }).slice(0, 5);
      return 'State universities and government colleges usually have lower tuition fees, plus merit and reimbursement scholarships are available in Telangana.\nAffordable picks: ' +
        lowFee.map((c) => `${c.name} (${c.annualFees})`).join(', ');
    }
    if (/placement|package|salary|recruit|highest|avg/.test(lc)) {
      const sorted = colleges.filter((c) => c.placements && c.placements.avgPackage)
        .sort((a, b) => parseFloat(b.placements.avgPackage) - parseFloat(a.placements.avgPackage))
        .slice(0, 4);
      return 'Highest average packages among listed colleges:\n' +
        sorted.map((c) => `• ${c.name}: ${c.placements.avgPackage} (Top: ${(c.placements.topRecruiters || []).slice(0, 3).join(', ')})`).join('\n');
    }
    if (/city|hyderabad|warangal|location/.test(lc)) {
      const isWarangal = lc.includes('warangal');
      const subset = colleges.filter((c) => (c.city || '').toLowerCase().includes(isWarangal ? 'warangal' : 'hyderabad')).slice(0, 6);
      return `Colleges in ${isWarangal ? 'Warangal' : 'Hyderabad'} region: ` + subset.map((c) => `#${c.rank} ${c.name}`).join(', ') + '.';
    }
    return 'I can help you explore 21 top Telangana engineering colleges! Try asking: "Top 5 colleges", "Tell me about IIIT Hyderabad", "Best placements", "Affordable fees", or "EAPCET / JEE admissions".';
  }

  async function sendChatMessage(message) {
    if (await detectBackend()) {
      const res = await safeFetchJson('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      }, 15000);
      if (res.ok && res.data && res.data.reply) return res.data.reply;
    }
    return localSmartChatReply(message);
  }

  function saveContactMessage(msg) {
    const list = readLS(STORAGE_KEYS.MESSAGES, []);
    list.push(Object.assign({}, msg, { createdAt: new Date().toISOString() }));
    writeLS(STORAGE_KEYS.MESSAGES, list);
    return { success: true };
  }

  function getCurrentUser() {
    return localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || null;
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    window.location.reload();
  }

  function updateHeaderAuth() {
    const nav = document.querySelector('.main-nav');
    if (!nav) return;
    const user = getCurrentUser();
    if (!user) return;
    const loginLink = nav.querySelector('a[href="/login"]');
    const signupLink = nav.querySelector('a[href="/signup"]');
    if (signupLink) signupLink.remove();
    if (loginLink) {
      loginLink.href = '#';
      loginLink.textContent = `Logout (${user})`;
      loginLink.title = 'Signed in as ' + user;
      loginLink.addEventListener('click', (e) => {
        e.preventDefault();
        logout();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateHeaderAuth);
  } else {
    updateHeaderAuth();
  }

  global.CampusAPI = {
    getColleges,
    getCollegeByRank,
    getPlacementsByRank,
    getTestimonials,
    rateReview,
    rateReviewAuthenticity,
    getComments,
    postComment,
    login,
    signup,
    forgotPassword,
    resetPassword,
    getChatConfig,
    sendChatMessage,
    saveContactMessage,
    getCurrentUser,
    logout
  };
})(window);
