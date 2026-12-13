'use strict';

const quiet = 'The valley is quiet. Be the first light tonight.';
const releaseRoot = 'https://github.com/essenceagency/ember-hollow-downloads/releases/';
const siteRoot = new URL('../', document.currentScript.src);
const get = (id) => document.getElementById(id);

async function readJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Request failed');
  return response.json();
}

async function showPulse() {
  try {
    const pulse = await readJson('https://api.playemberhollow.com/api/public/pulse');
    if (Number.isSafeInteger(pulse.onlinePlayers) && pulse.onlinePlayers >= 5) {
      const huts = pulse.activeMatches;
      get('pulse-status').textContent = `${pulse.onlinePlayers} survivors in the valley` +
        (Number.isSafeInteger(huts) && huts >= 0 ? ` · ${huts} ${huts === 1 ? 'hut' : 'huts'} holding` : '');
    } else {
      get('pulse-status').textContent = quiet;
    }
  } catch {
    get('pulse-status').textContent = quiet;
  }
}

async function showLatestPatch() {
  const entries = await readJson(new URL('patches/index.json', siteRoot));
  const patch = entries[0];
  if (!patch || !/^\d+\.\d+\.\d+$/.test(patch.version)) return;
  get('patch-version').textContent = `Latest update · v${patch.version}`;
  get('patch-title').textContent = patch.title;
  get('patch-summary').textContent = patch.summary;
  get('patch-link').href = new URL(`patch-notes/v${patch.version}/`, siteRoot);
}

async function resolveZips() {
  const { tag_name: tag, assets } = await readJson('https://api.github.com/repos/essenceagency/ember-hollow-downloads/releases/latest');
  if (!/^v\d+\.\d+\.\d+$/.test(tag) || !Array.isArray(assets)) return;
  for (const [id, label, suffix] of [['zip-win', 'Windows', 'win64'], ['zip-mac', 'Mac', 'mac']]) {
    const name = `EmberHollow-${tag.slice(1)}-${suffix}.zip`;
    if (!assets.some((asset) => asset?.name === name)) continue;
    get(id).href = `${releaseRoot}download/${tag}/${name}`;
    get(id).textContent = `Download ${label} ZIP`;
  }
}

function showInvite() {
  const open = get('open-invite');
  const params = new URLSearchParams(location.search);
  const code = params.get('code');
  const handle = params.get('friend') || /\/f\/([^/]+)\/?$/.exec(location.pathname)?.[1];
  if (code && /^[A-Za-z0-9]{4,12}$/.test(code)) {
    get('invite-message').textContent = 'Your squad invited you to a lobby. Open the launcher or enter this code in-game: ' + code.toUpperCase();
    open.href = 'emberhollow://join/' + code.toUpperCase();
  } else if (handle && (/^[A-Za-z0-9_]{3,16}$/.test(handle) || /^[A-Za-z0-9_]{3,16}-\d{4}$/.test(handle))) {
    const clean = handle.replace(/-\d{4}$/, '');
    get('invite-message').textContent = `Add ${clean} as a friend in the launcher.`;
    open.href = 'emberhollow://friend/' + clean;
  } else {
    if (!/\/f\/?$/.test(location.pathname) && !/\/f\/index\.html$/.test(location.pathname)) {
      get('invite-message').textContent = 'This invite could not be found. Ask your squad for a fresh invite or a join code.';
    }
    return;
  }
  open.hidden = false;
}

if (get('pulse-status')) void showPulse();
if (get('patch-title')) showLatestPatch().catch(() => {});
if (get('zip-win')) resolveZips().catch(() => {});
if (get('open-invite')) showInvite();

// Subtle animated drifting embers on the hero canvas (disabled under prefers-reduced-motion)
(function startEmbers() {
  const canvas = document.querySelector('.ember-fx');
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sparks = Array.from({ length: 34 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 1 + Math.random() * 2.2,
    vx: 0.00018 + Math.random() * 0.00045,
    vy: -(0.00045 + Math.random() * 0.0011),
    a: 0.25 + Math.random() * 0.65,
    hue: 22 + Math.random() * 22,
  }));
  function fit() {
    canvas.width = canvas.clientWidth || 1200;
    canvas.height = canvas.clientHeight || 540;
  }
  fit();
  window.addEventListener('resize', fit);
  function tick() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (const s of sparks) {
      s.x += s.vx; s.y += s.vy;
      if (s.y < -0.04 || s.x > 1.04) { s.x = Math.random() * 0.9; s.y = 1.04; }
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${s.hue}, 100%, 66%, ${s.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
