(() => {
  const A = window.ASSETS;
  const CREAM = '#efe8da';
  const SIZES = { post: [1080, 1350], story: [1080, 1920] };
  // Zones masquées par l'interface Instagram en story (haut : profil, bas : réponse)
  const STORY_SAFE = { top: 250, bottom: 340 };

  /* ---------------- modèles ---------------- */
  const TEMPLATES = {
    annonce: {
      name: 'Annonce',
      desc: 'Logo, accroche et services',
      dim: 10,
      fields: [
        { k: 'title', label: 'Accroche', type: 'textarea', def: "L'art sur peau\nà notre façon" },
        { k: 'services', label: 'Services', def: 'Tattoo – Piercing – Bijoux' },
      ],
    },
    horaires: {
      name: 'Horaires',
      desc: 'Jours et heures d’ouverture',
      dim: 35,
      fields: [
        { k: 'title', label: 'Titre', def: 'Horaires' },
        { k: 'sub', label: 'Sous-titre', def: 'Sur rendez-vous' },
        { k: 'rows', label: 'Jours', type: 'rows', def: [
          ['Lundi', 'Fermé'], ['Mardi', '10h – 18h'], ['Mercredi', '10h – 18h'], ['Jeudi', '10h – 18h'],
          ['Vendredi', '10h – 19h'], ['Samedi', '10h – 17h'], ['Dimanche', 'Fermé'],
        ] },
        { k: 'note', label: 'Note', def: 'Piercings sans rendez-vous le samedi' },
      ],
    },
    communique: {
      name: 'Communiqué',
      desc: 'Info, fermeture, nouveauté',
      dim: 40,
      fields: [
        { k: 'kicker', label: 'Surtitre', def: 'Communiqué' },
        { k: 'title', label: 'Titre', type: 'textarea', def: 'Fermeture\nexceptionnelle' },
        { k: 'body', label: 'Message', type: 'textarea', rows: 5, def: 'Le studio sera fermé du 23 au 27 décembre.\nOn se retrouve dès le samedi 28 pour vos projets et vos bijoux.\nMerci pour votre fidélité.' },
        { k: 'sign', label: 'Signature', def: 'L’équipe Lucifer Ink' },
      ],
    },
    flash: {
      name: 'Promo / Flash day',
      desc: 'Date, offre et conditions',
      dim: 30,
      fields: [
        { k: 'title', label: 'Titre', def: 'Flash day' },
        { k: 'date', label: 'Date', def: 'Samedi 14 décembre' },
        { k: 'offer', label: 'Offre', def: 'Flashs dès 60 €' },
        { k: 'details', label: 'Détails', type: 'textarea', def: 'Sans rendez-vous\nPremier arrivé, premier servi' },
      ],
    },
  };

  /* ---------------- état ---------------- */
  const KEY = 'lucifer-studio-v1';
  const defaults = () => {
    const data = {};
    for (const [id, t] of Object.entries(TEMPLATES)) {
      data[id] = {};
      for (const f of t.fields) data[id][f.k] = JSON.parse(JSON.stringify(f.def));
    }
    return {
      format: 'post', template: 'annonce', bg: 0, dim: TEMPLATES.annonce.dim, shift: 0,
      font: 'Cinzel', corner: 'Ciney\nBelgium', footer: 'luciferandink.be', safe: false, data,
    };
  };
  let S = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) S = { ...S, ...saved, data: { ...S.data, ...saved.data } };
  } catch (e) {}
  if (S.bg >= A.bgs.length) S.bg = 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* ---------------- images ---------------- */
  const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
  let logo, bgImgs = [], uploaded = null;

  /* ---------------- dessin ---------------- */
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');

  function setFont(family, size, weight = 400) {
    ctx.font = `${weight} ${size}px "${family}"`;
  }
  // Texte avec interlettrage manuel (fiable sur tous les navigateurs)
  function spacedWidth(str, track) {
    let w = 0;
    for (const ch of str) w += ctx.measureText(ch).width;
    return w + track * Math.max(0, [...str].length - 1);
  }
  function drawSpaced(str, x, y, track, align = 'center') {
    const w = spacedWidth(str, track);
    let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.textAlign = 'left';
    for (const ch of str) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + track; }
    return w;
  }
  // Ligne de titre : capitales, interlettrage en em, réduite si trop large
  function title(str, x, y, { size, family = S.font, weight = 400, track = 0.2, maxW = 900, align = 'center', alpha = 1, upper = true } = {}) {
    const s = upper ? str.toUpperCase() : str;
    let sz = size;
    setFont(family, sz, weight);
    while (spacedWidth(s, sz * track) > maxW && sz > 10) { sz -= 1; setFont(family, sz, weight); }
    ctx.globalAlpha = alpha;
    drawSpaced(s, x, y, sz * track, align);
    ctx.globalAlpha = 1;
    return sz;
  }
  function wrap(text, maxW) {
    const out = [];
    for (const para of text.split('\n')) {
      const words = para.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(''); continue; }
      let line = words[0];
      for (const w of words.slice(1)) {
        if (ctx.measureText(line + ' ' + w).width > maxW) { out.push(line); line = w; } else line += ' ' + w;
      }
      out.push(line);
    }
    return out;
  }
  const lines = (t) => String(t || '').split('\n').map((l) => l.trim()).filter(Boolean);

  // L'étoile à quatre branches du logo, reprise comme ornement
  function star(x, y, r) {
    const k = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + k, y - k, x + r, y);
    ctx.quadraticCurveTo(x + k, y + k, x, y + r);
    ctx.quadraticCurveTo(x - k, y + k, x - r, y);
    ctx.quadraticCurveTo(x - k, y - k, x, y - r);
    ctx.fill();
  }
  function rule(x, y, half) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x - half, y - 0.75, half - 22, 1.5);
    ctx.fillRect(x + 22, y - 0.75, half - 22, 1.5);
    ctx.globalAlpha = 0.9;
    star(x, y, 11);
    ctx.restore();
  }
  function drawLogo(cx, top, h) {
    const w = h * (logo.width / logo.height);
    ctx.drawImage(logo, cx - w / 2, top, w, h);
  }

  function drawBackground(W, H) {
    const img = uploaded && S.bg === -1 ? uploaded : bgImgs[S.bg] || bgImgs[0];
    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    const spare = dw - W;
    const dx = -spare / 2 - (S.shift / 100) * (spare / 2);
    ctx.drawImage(img, dx, (H - dh) / 2, dw, dh);
    // assombrissement global + dégradé bas pour la lisibilité
    ctx.fillStyle = `rgba(10, 8, 6, ${S.dim / 100})`;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
    g.addColorStop(0, 'rgba(10,8,6,0)');
    g.addColorStop(1, 'rgba(10,8,6,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function frame(W, H) {
    const story = S.format === 'story';
    const top = story ? STORY_SAFE.top : 0;
    const bottom = story ? H - STORY_SAFE.bottom : H;
    return { top, bottom, h: bottom - top, y: (f) => top + (bottom - top) * f, story };
  }

  function drawChrome(W, H, F) {
    ctx.fillStyle = CREAM;
    // coin haut droit
    const cl = lines(S.corner);
    if (cl.length) {
      const y0 = F.story ? F.top + 40 : 108;
      cl.forEach((l, i) => title(l, W - 100, y0 + i * 40, { size: 26, track: 0.12, align: 'right', alpha: 0.85, maxW: 420 }));
    }
    // pied de page
    if (S.footer.trim()) {
      const fy = F.story ? F.bottom - 20 : H - 116;
      title(S.footer, W / 2, fy, { size: 24, track: 0.32, alpha: 0.7, maxW: 860 });
    }
  }

  const LAYOUTS = {
    annonce(W, H, F, d) {
      const logoH = F.h * (F.story ? 0.34 : 0.36);
      const logoTop = F.y(F.story ? 0.16 : 0.13);
      drawLogo(W / 2, logoTop, logoH);
      const tl = lines(d.title);
      let y = logoTop + logoH + (F.story ? 150 : 120);
      const size = tl.length > 2 ? 54 : 66;
      tl.forEach((l, i) => title(l, W / 2, y + i * size * 1.3, { size, track: 0.2, maxW: 900 }));
      y += (tl.length - 1) * size * 1.3 + 62;
      if (d.services) title(d.services, W / 2, y, { size: 24, track: 0.3, alpha: 0.8, maxW: 860 });
    },

    horaires(W, H, F, d) {
      const logoH = F.story ? 230 : 170;
      let y = F.y(F.story ? 0.04 : 0.1);
      drawLogo(W / 2, y, logoH);
      y += logoH + 104;
      title(d.title || '', W / 2, y, { size: 72, track: 0.24 });
      y += 52;
      if (d.sub) { title(d.sub, W / 2, y, { size: 24, track: 0.3, alpha: 0.75 }); }
      y += 60;
      rule(W / 2, y, 260);
      const rows = (d.rows || []).filter((r) => r[0] || r[1]);
      const avail = (F.story ? F.bottom - 150 : H - 260) - y;
      const step = Math.min(F.story ? 92 : 74, avail / Math.max(rows.length, 1));
      const left = 220, right = W - 220;
      y += step * 0.95;
      rows.forEach((r, i) => {
        const closed = /ferm/i.test(r[1]);
        title(r[0], left, y, { size: 30, track: 0.16, align: 'left', maxW: 320 });
        title(r[1], right, y, { size: 30, track: 0.1, align: 'right', maxW: 320, alpha: closed ? 0.5 : 1 });
        if (i < rows.length - 1) {
          ctx.globalAlpha = 0.14;
          ctx.fillRect(left, y + step / 2 - 12, right - left, 1.5);
          ctx.globalAlpha = 1;
        }
        y += step;
      });
      if (d.note) {
        setFont('Cormorant Garamond', 34, 400);
        ctx.globalAlpha = 0.85;
        ctx.textAlign = 'center';
        ctx.fillText(d.note, W / 2, y + 14, 860);
        ctx.globalAlpha = 1;
      }
    },

    communique(W, H, F, d) {
      const logoH = F.story ? 210 : 160;
      const bodySize = F.story ? 42 : 38;
      // hauteur totale du bloc, pour le centrer verticalement
      setFont('Cormorant Garamond', bodySize, 400);
      const nBody = wrap(d.body || '', 800).length;
      const nTitle = Math.max(1, lines(d.title).length);
      const total = logoH + 100 + (d.kicker ? 92 : 40) + (nTitle - 1) * 84 + 72 + 92
        + (nBody - 1) * bodySize * 1.4 + (d.sign ? 88 : 0);
      const areaTop = F.story ? F.top : 60, areaBottom = F.story ? F.bottom - 80 : H - 170;
      let y = Math.max(areaTop, areaTop + (areaBottom - areaTop - total) / 2);
      drawLogo(W / 2, y, logoH);
      y += logoH + 100;
      if (d.kicker) { title(d.kicker, W / 2, y, { size: 24, track: 0.34, alpha: 0.75 }); y += 92; }
      else y += 40;
      const tl = lines(d.title);
      tl.forEach((l, i) => title(l, W / 2, y + i * 84, { size: 64, track: 0.14, maxW: 900 }));
      y += (tl.length - 1) * 84 + 72;
      rule(W / 2, y, 200);
      y += 92;
      setFont('Cormorant Garamond', bodySize, 400);
      ctx.textAlign = 'center';
      const bl = wrap(d.body || '', 800);
      ctx.globalAlpha = 0.92;
      bl.forEach((l, i) => ctx.fillText(l, W / 2, y + i * bodySize * 1.4));
      ctx.globalAlpha = 1;
      y += (bl.length - 1) * bodySize * 1.4 + 88;
      if (d.sign) title(d.sign, W / 2, y, { size: 22, track: 0.3, alpha: 0.7 });
    },

    flash(W, H, F, d) {
      let y = F.y(F.story ? 0.12 : 0.2);
      if (d.date) { title(d.date, W / 2, y, { size: 28, track: 0.3, alpha: 0.85 }); }
      y += F.story ? 180 : 160;
      // titre sur une ou deux lignes selon la place
      const words = (d.title || '').toUpperCase();
      setFont(S.font, 140, 500);
      const fits = spacedWidth(words, 140 * 0.1) <= 940;
      const tl = fits ? [words] : wrap(words, 900);
      tl.forEach((l, i) => title(l, W / 2, y + i * 150, { size: 140, weight: 500, track: 0.1, maxW: 960, upper: false }));
      y += (tl.length - 1) * 150 + 90;
      rule(W / 2, y, 300);
      y += 130;
      if (d.offer) {
        setFont('Cormorant Garamond', 84, 500);
        ctx.textAlign = 'center';
        ctx.fillText(d.offer, W / 2, y, 940);
      }
      y += 92;
      lines(d.details).forEach((l, i) => title(l, W / 2, y + i * 50, { size: 26, track: 0.22, alpha: 0.8, maxW: 860 }));
      const logoH = F.story ? 200 : 150;
      const logoTop = (F.story ? F.bottom - 90 : H - 190) - logoH - 24;
      if (logoTop > y + lines(d.details).length * 50) drawLogo(W / 2, logoTop, logoH);
    },
  };

  function render() {
    const [W, H] = SIZES[S.format];
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    ctx.clearRect(0, 0, W, H);
    drawBackground(W, H);
    const F = frame(W, H);
    ctx.fillStyle = CREAM;
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
    LAYOUTS[S.template](W, H, F, S.data[S.template]);
    drawChrome(W, H, F);
    ctx.shadowBlur = 0;
    fit();
    document.getElementById('meta').textContent =
      `${W} × ${H} px · ${S.format === 'post' ? 'publication' : 'story'} · ${TEMPLATES[S.template].name.toLowerCase()}`;
    save();
  }

  function fit() {
    const stage = document.querySelector('.stage');
    const maxW = stage.clientWidth - 64, maxH = stage.clientHeight - 64 - 64;
    const s = Math.min(maxW / cv.width, maxH / cv.height, 1);
    cv.style.width = Math.round(cv.width * s) + 'px';
    cv.style.height = Math.round(cv.height * s) + 'px';
    const story = S.format === 'story';
    document.getElementById('safeTop').style.height = story ? STORY_SAFE.top * s + 'px' : '0';
    document.getElementById('safeBottom').style.height = story ? STORY_SAFE.bottom * s + 'px' : '0';
    document.getElementById('wrap').classList.toggle('show-safe', S.safe && story);
  }

  /* ---------------- interface ---------------- */
  const $ = (id) => document.getElementById(id);
  const STAR_SVG = '<svg class="star" viewBox="-12 -12 24 24" fill="currentColor"><path d="M0-12Q1.9-1.9 12 0Q1.9 1.9 0 12Q-1.9 1.9-12 0Q-1.9-1.9 0-12Z"/></svg>';
  const X_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function buildFormat() {
    for (const b of $('format').children) {
      b.classList.toggle('on', b.dataset.v === S.format);
      b.onclick = () => { S.format = b.dataset.v; buildFormat(); render(); };
    }
  }

  function buildTemplates() {
    $('templates').innerHTML = Object.entries(TEMPLATES).map(([id, t]) =>
      `<li><button data-id="${id}" class="${id === S.template ? 'on' : ''}">${STAR_SVG}<span><span class="t-name">${t.name}</span><span class="t-desc">${t.desc}</span></span></button></li>`).join('');
    for (const b of $('templates').querySelectorAll('button')) {
      b.onclick = () => {
        if (S.template === b.dataset.id) return;
        S.template = b.dataset.id;
        S.dim = TEMPLATES[S.template].dim;
        $('dim').value = S.dim;
        buildTemplates(); buildFields(); render();
      };
    }
  }

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  function buildFields() {
    const t = TEMPLATES[S.template], d = S.data[S.template];
    const box = $('fields');
    box.innerHTML = '';
    for (const f of t.fields) {
      const wrap = document.createElement('div');
      wrap.className = 'field';
      const id = 'f-' + f.k;
      if (f.type === 'rows') {
        wrap.innerHTML = `<label>${f.label}</label><div class="rows"></div><button class="add-row" type="button">Ajouter une ligne</button>`;
        const rowsBox = wrap.querySelector('.rows');
        const draw = () => {
          rowsBox.innerHTML = d[f.k].map((r, i) =>
            `<div class="row"><input type="text" data-i="${i}" data-j="0" value="${esc(r[0])}" aria-label="Jour"><input type="text" data-i="${i}" data-j="1" value="${esc(r[1])}" aria-label="Heures"><button class="icon-btn" data-del="${i}" type="button" aria-label="Supprimer">${X_SVG}</button></div>`).join('');
          rowsBox.querySelectorAll('input').forEach((inp) => inp.oninput = () => { d[f.k][inp.dataset.i][inp.dataset.j] = inp.value; render(); });
          rowsBox.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { d[f.k].splice(+b.dataset.del, 1); draw(); render(); });
        };
        draw();
        wrap.querySelector('.add-row').onclick = () => { d[f.k].push(['', '']); draw(); render(); };
      } else {
        const tag = f.type === 'textarea'
          ? `<textarea id="${id}" rows="${f.rows || 2}">${esc(d[f.k])}</textarea>`
          : `<input type="text" id="${id}" value="${esc(d[f.k])}">`;
        wrap.innerHTML = `<label for="${id}">${f.label}</label>${tag}`;
        wrap.querySelector('input,textarea').oninput = (e) => { d[f.k] = e.target.value; render(); };
      }
      box.appendChild(wrap);
    }
  }

  function buildBgs() {
    const list = A.bgs.map((src, i) => ({ i, src }));
    if (uploaded) list.push({ i: -1, src: uploaded.src });
    $('bgs').innerHTML = list.map(({ i, src }) =>
      `<button data-i="${i}" class="${i === S.bg ? 'on' : ''}" style="background-image:url('${src}')" aria-label="Fond ${i === -1 ? 'importé' : i + 1}"></button>`).join('');
    for (const b of $('bgs').children) b.onclick = () => { S.bg = +b.dataset.i; buildBgs(); render(); };
  }

  function bindGlobals() {
    const bind = (id, key, prop = 'value', cast = (v) => v) => {
      const el = $(id);
      el[prop] = S[key];
      el.addEventListener('input', () => { S[key] = cast(el[prop]); render(); });
    };
    bind('dim', 'dim', 'value', Number);
    bind('shift', 'shift', 'value', Number);
    bind('font', 'font');
    bind('corner', 'corner');
    bind('footer', 'footer');
    bind('safe', 'safe', 'checked');

    $('upload').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = async () => { uploaded = await load(r.result); S.bg = -1; buildBgs(); render(); };
      r.readAsDataURL(file);
      e.target.value = '';
    };

    $('reset').onclick = () => {
      const fresh = defaults().data[S.template];
      S.data[S.template] = fresh;
      buildFields(); render();
    };

    $('export').onclick = () => {
      cv.toBlob((blob) => {
        const a = document.createElement('a');
        const date = new Date().toISOString().slice(0, 10);
        a.download = `lucifer-${S.template}-${S.format}-${date}.png`;
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    };

    window.addEventListener('resize', fit);
  }

  (async () => {
    const fams = ['400 40px Cinzel', '500 40px Cinzel', '400 40px "Cormorant Garamond"', '500 40px "Cormorant Garamond"'];
    await Promise.all(fams.map((f) => document.fonts.load(f, 'AÉÇ')));
    [logo, ...bgImgs] = await Promise.all([load(A.logo), ...A.bgs.map(load)]);
    if (S.bg === -1) S.bg = 0; // les photos importées ne sont pas conservées
    buildFormat(); buildTemplates(); buildFields(); buildBgs(); bindGlobals();
    render();
  })();
})();
