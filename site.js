// VipSoat: форма заявки и галерея
{
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyqtSHsKBJHsiu1STWk5L7wIPznN38LWU-e9eWZeMnDxTBin3qIugT3JlYgHsW4pxkrNw/exec'; // Google Apps Script: пересылает заявку в Telegram
const L = window.L || {}, LANG = window.LANG || 'ru';
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// фото выбранной модели для заявки: карточка в сетке или текущий слайд галереи
let leadPhoto = '';
function pickPhoto(el) {
  if (!el.dataset.lead) return '';
  let img = null;
  const card = el.closest('.item');
  if (card) img = card.querySelector('.ph img');
  else if (document.getElementById('gal')) { const g = document.getElementById('gal'); const k = Math.round(g.scrollLeft / (g.clientWidth || 1)); const p = g.children[k] || g.children[0]; img = p && (p.tagName === 'IMG' ? p : p.querySelector('img')); }
  const src = img && (img.getAttribute('src') || '');
  const m = src.match(/([^\/]+?)-(?:600|1400|160)\.webp/);
  return m ? m[1] : '';
}
const [refLabel, choiceLabel, help, replica, restored, terms] = ({"ru": ["Модель для сравнения", "Какой вариант интересует?", "Нужна консультация", "Реплика", "Восстановленный оригинал", "Цена и наличие по запросу. Предоплата при заказе, остаток при получении."], "uz": ["Taqqoslash uchun model", "Qaysi variant sizni qiziqtiradi?", "Maslahat kerak", "Replika", "Qayta tiklangan original", "Narx va mavjudlik so‘rov bo‘yicha. Buyurtmada avans, qoldiq soatni olganda."], "en": ["Reference model", "Which version interests you?", "Help me choose", "Replica", "Restored original", "Price and availability on request. Deposit on order, balance on receipt."]})[LANG.slice(0,2)];
function openLead(model) {
  $('#fBox').innerHTML = `<button class="x" data-close aria-label="${esc(L.close)}">×</button>
  <form id="lf" novalidate><h2>${esc(L.fT)}</h2><p>${esc(L.fP)}</p>
  <label for="fmodel">${esc(L.fModel)}</label><input id="fmodel" value="${esc(model)}" placeholder="${esc(L.fModelPh)}">
  <label for="fvariant">${esc(choiceLabel)}</label>
  <select id="fvariant">${[help,replica,restored].map(v => `<option>${esc(v)}</option>`).join('')}</select>
  <p class="vs-small">${esc(terms)}</p>
  <label for="fname">${esc(L.fName)}</label><input id="fname" autocomplete="name" required>
  <label for="fphone">${esc(L.fPhone)}</label><input id="fphone" type="tel" inputmode="tel" autocomplete="tel" value="+998 " required>
  <button class="btn" type="submit" id="fsend">${esc(L.send)}</button><div class="err" id="ferr" role="alert"></div></form>`;
  $('#fModal').classList.add('on');
  setTimeout(() => $(model ? '#fvariant' : '#fmodel').focus(), 50);
  $('#lf').addEventListener('submit', submitLead);
}
async function submitLead(ev) {
  ev.preventDefault();
  const name = $('#fname').value.trim(), phone = $('#fphone').value.trim(), variant = $('#fvariant').value, model = [$('#fmodel').value.trim(), variant].filter(Boolean).join(' · ');
  if (!name) { $('#ferr').textContent = L.eName; return; }
  if (phone.replace(/\D/g, '').length < 9) { $('#ferr').textContent = L.ePhone; return; }
  const b = $('#fsend'); b.disabled = true; b.textContent = L.sending; $('#ferr').textContent = '';
  let geo = {};
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 2500);
    const g = await (await fetch('https://ipwho.is/?lang=ru&fields=city,region,country', { signal: ctl.signal })).json();
    clearTimeout(tm); geo = { city: g.city || '', region: g.region || '', country: g.country || '' };
  } catch (_) {}
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name, phone, model, lang: LANG, page: location.href, photo: leadPhoto && model ? 'https://vipsoat.uz/' + leadPhoto + '.jpg' : '', photo2: leadPhoto && model ? 'https://vipsoat.uz/' + leadPhoto + '-1400.webp' : '', ...geo }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error('send');
    $('#fBox').innerHTML = `<button class="x" data-close aria-label="${esc(L.close)}">×</button><div class="done"><div class="ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5 9-10"/></svg></div><h2>${esc(L.okT)}</h2><p>${esc(L.okP)}</p><p>${esc(model)}</p><button class="btn ghost" data-close>${esc(L.close)}</button></div>`;
    try { if (window.ym) ym(window.YM_ID, 'reachGoal', 'lead'); if (window.gtag) gtag('event', 'generate_lead'); } catch (_) {}
  } catch (err) {
    b.disabled = false; b.textContent = L.send;
    $('#ferr').innerHTML = esc(L.eSend) + ' · <a href="https://t.me/VIPSOAT_BOT" target="_blank" rel="noopener">Telegram</a>';
  }
}
const gal = $('#gal');
function goSlide(n) { if (!gal) return; const c = gal.children.length; n = (n + c) % c; gal.scrollTo({ left: n * gal.clientWidth, behavior: 'smooth' }); }
const cur = () => gal ? Math.round(gal.scrollLeft / gal.clientWidth) : 0;
if (gal) gal.addEventListener('scroll', () => { const n = cur(); document.querySelectorAll('#thumbs button').forEach((b, k) => b.classList.toggle('on', k === n)); }, { passive: true });

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-lead],[data-close],[data-g],[data-t]');
  if (!el) return;
  if (el.hasAttribute('data-lead')) { leadPhoto = pickPhoto(el); openLead(el.dataset.lead); }
  else if (el.hasAttribute('data-close')) $('#fModal').classList.remove('on');
  else if (el.dataset.g) goSlide(cur() + Number(el.dataset.g));
  else if (el.dataset.t) goSlide(Number(el.dataset.t));
});
$('#fModal').addEventListener('click', ev => { if (ev.target.id === 'fModal') $('#fModal').classList.remove('on'); });
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') $('#fModal').classList.remove('on');
  if (gal && (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') && !$('#fModal').classList.contains('on')) goSlide(cur() + (ev.key === 'ArrowRight' ? 1 : -1));
});
}

// VipSoat: поиск с подсказками
{
const L = window.L || {}, LANG = window.LANG || 'ru';
const header = document.querySelector('header'), btn = document.querySelector('[data-search]');
if (header && btn) {
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path = slug => LANG === 'ru' ? slug : (slug ? LANG + '-' + slug : LANG);
const TR = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',ў:'o',қ:'q',ғ:'g',ҳ:'h'};
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е').replace(/[^a-zа-я0-9ўқғҳ]+/g, ' ').trim();
const tr = s => s.replace(/[а-яёўқғҳ]/g, c => TR[c] ?? c);
const box = document.createElement('div');
box.className = 'sbox'; box.setAttribute('role', 'search');
box.innerHTML = `<div class="sin"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
<input type="search" id="sq" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="${esc(L.sPh)}" aria-label="${esc(L.btn)}" role="combobox" aria-expanded="true" aria-controls="sres" aria-autocomplete="list">
<button class="sx" type="button" aria-label="${esc(L.close)}">×</button></div><div class="sres" id="sres" role="listbox"></div>`;
header.appendChild(box);
const inp = box.querySelector('#sq'), res = box.querySelector('#sres');
let IDX = null, loading = null, sel = -1, showAll = false;
const load = () => loading || (loading = fetch('search.json?v=5').then(r => r.json()).then(d => {
  const prep = (o, txt) => { const h = norm(txt); o._h = h; o._w = h.split(' '); o._c = h.replace(/ /g, ''); o._t = tr(h); return o; };
  d.b.forEach(o => prep(o, o.n + ' ' + o.a));
  d.c.forEach(o => prep(o, o.b + ' ' + o.n + ' ' + o.a));
  d.i.forEach(o => prep(o, o.b + ' ' + o.c + ' ' + o.n + ' ' + o.r + ' ' + o.a));
  IDX = d; return d;
}).catch(() => { loading = null; }));
function score(o, toks) {
  let sc = 0;
  for (const q of toks) {
    const qt = tr(q); let best = 0;
    for (const w of o._w) {
      if (w === q || w === qt) { best = Math.max(best, 6); break; }
      if (w.startsWith(q) || (qt !== q && w.startsWith(qt))) best = Math.max(best, 4);
    }
    if (!best && q.length >= 2 && (o._c.includes(q) || o._t.replace(/ /g, '').includes(qt))) best = 2;
    if (!best) return 0;
    sc += best;
  }
  if (norm(o.n).startsWith(toks.join(' '))) sc += 5;
  if (o.r && norm(o.r).replace(/ /g, '').startsWith(toks.join(''))) sc += 6;
  return sc;
}
function hl(text, toks) {
  let out = esc(text);
  for (const q of toks) if (/^[a-z0-9]{2,}$/.test(q)) out = out.replace(new RegExp('(^|[^a-z0-9])(' + q + ')', 'ig'), '$1<mark>$2</mark>');
  return out;
}
const ICO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>';
function render() {
  sel = -1;
  const q = norm(inp.value);
  if (!IDX) { res.innerHTML = ''; return; }
  if (!q) {
    const pop = ['Submariner', 'Datejust', 'GMT-Master II', 'Day-Date', 'Nautilus', 'Royal Oak', 'Royal Oak Offshore', 'Code 11.59'];
    const cs = pop.map(n => IDX.c.find(c => c.n === n)).filter(Boolean);
    res.innerHTML = `<h5>${esc(L.sCols)}</h5><div class="chips">` + IDX.b.map(b => `<a href="${path(b.s)}">${esc(b.n)}</a>`).join('') + cs.map(c => `<a href="${path(c.s)}">${esc(c.n)}</a>`).join('') + '</div>';
    return;
  }
  const toks = q.split(' ');
  const rank = arr => arr.map(o => [score(o, toks), o]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const cols = [...rank(IDX.b).map(b => ({ s: b.s, n: b.n, sub: '' })), ...rank(IDX.c).map(c => ({ s: c.s, n: c.n, sub: c.b + (c.k ? ' · ' + c.k : '') }))].slice(0, 4);
  const items = rank(IDX.i), shown = showAll ? items : items.slice(0, 8);
  let h = '';
  if (cols.length) h += `<h5>${esc(L.sCols)}</h5>` + cols.map(c => `<a class="r" role="option" href="${path(c.s)}"><span class="ci">${ICO}</span><span class="t"><b>${hl(c.n, toks)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</span></a>`).join('');
  if (items.length) h += `<h5>${esc(L.sModels)} · ${items.length}</h5>` + shown.map(i => `<a class="r" role="option" href="${path(i.s)}"><img src="${i.m}" alt="" loading="lazy" width="54" height="41"><span class="t"><b>${hl(i.n, toks)}</b><small>${esc(i.b)} · ${hl(i.r, toks)} · ${esc(refLabel)}</small></span></a>`).join('');
  if (items.length > shown.length) h += `<button class="more" type="button" data-more>${esc(L.sAll)} (${items.length})</button>`;
  if (!h) h = `<div class="no">${esc(L.sNo).replace('{q}', esc(inp.value.trim()))}<br><button class="btn" type="button" data-lead="${esc(inp.value.trim())}">${esc(L.ask)}</button></div>`;
  res.innerHTML = h;
}
function open() {
  box.classList.add('on'); btn.setAttribute('aria-expanded', 'true');
  inp.focus(); load().then(render); render();
  try { if (window.ym) ym(window.YM_ID, 'reachGoal', 'search_open'); } catch (_) {}
}
function close() { box.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); }
btn.setAttribute('aria-expanded', 'false');
btn.addEventListener('click', () => box.classList.contains('on') ? close() : open());
box.querySelector('.sx').addEventListener('click', () => { if (inp.value) { inp.value = ''; showAll = false; render(); inp.focus(); } else close(); });
let tm; inp.addEventListener('input', () => { showAll = false; clearTimeout(tm); tm = setTimeout(render, 60); });
res.addEventListener('click', ev => { if (ev.target.closest('[data-more]')) { showAll = true; render(); inp.focus(); } else if (ev.target.closest('[data-lead]')) close(); });
const opts = () => [...res.querySelectorAll('a.r')];
inp.addEventListener('keydown', ev => {
  const o = opts();
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault(); if (!o.length) return;
    sel = ev.key === 'ArrowDown' ? (sel + 1) % o.length : (sel - 1 + o.length) % o.length;
    o.forEach((a, k) => a.classList.toggle('on', k === sel)); o[sel].scrollIntoView({ block: 'nearest' });
  } else if (ev.key === 'Enter') {
    const a = o[sel] || o[0]; if (a) { ev.preventDefault(); location.href = a.href; }
  } else if (ev.key === 'Escape') { close(); btn.focus(); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { ev.preventDefault(); open(); }
});
document.addEventListener('click', ev => { if (box.classList.contains('on') && !box.contains(ev.target) && !btn.contains(ev.target)) close(); });
}
}

/* фильтр и сортировка каталога */
(function () {
  document.querySelectorAll('.flt').forEach(function (bar) {
    var grid = bar.nextElementSibling; if (!grid || !grid.classList.contains('grid')) return;
    var none = grid.nextElementSibling && grid.nextElementSibling.classList.contains('fnone') ? grid.nextElementSibling : null;
    var items = [].slice.call(grid.querySelectorAll('.item'));
    var sortSel = bar.querySelector('[data-sort]');
    var fs = [].slice.call(bar.querySelectorAll('[data-f]'));
    var cnt = bar.querySelector('.fcount b'), reset = bar.querySelector('.freset');
// Count matching watches for each choice while keeping the other filters.
    var groups = fs.map(function (s) {
      var key = s.dataset.f;
      var options = Array.from(s.options).map(function (opt) {
        return { el: opt, value: opt.value, label: opt.textContent.replace(/\s*\(\d+\)$/, '') };
      });
      return { key: key, select: s, options: options };
    });
    var rows = items.map(function (el) {
      return { el: el, attrs: groups.map(function (g) { return el.dataset[g.key] || 'unknown'; }) };
    });
    var lastSort = '';
    function apply() {
      var key = sortSel.value || 'h', n = 0, active = key !== 'h';
      var choices = groups.map(function (g) {
        g.counts = Object.create(null);
        var value = g.select.value;
        g.select.classList.toggle('on', !!value);
        if (value) active = true;
        return value;
      });
      sortSel.classList.toggle('on', key !== 'h');
      rows.forEach(function (row) {
        var miss = -1;
        for (var i=0; i<choices.length; i++) {
          if (choices[i] && choices[i] !== row.attrs[i]) {
            if (miss !== -1) { miss = -2; break; }
            miss = i;
          }
        }
        row.el.hidden = miss !== -1;
        if (miss === -1) n++;
        if (miss === -2) return;
        groups.forEach(function (g, i) {
          if (miss !== -1 && i !== miss) return;
          var val = row.attrs[i];
          g.counts[val] = (g.counts[val] || 0) + 1;
          g.counts[''] = (g.counts[''] || 0) + 1;
        });
      });
      groups.forEach(function (g) {
        g.options.forEach(function (o) {
          var count = g.counts[o.value] || 0;
          o.el.textContent = o.label + ' (' + count + ')';
          o.el.disabled = !!o.value && !count && !o.el.selected;
        });
      });
      if (key !== lastSort) {
        var list = items.slice().sort(function (a,b) {
          return parseFloat(b.dataset[key]) - parseFloat(a.dataset[key]) || a.dataset.i - b.dataset.i;
        });
        list.forEach(function (el,i) { if (grid.children[i] !== el) grid.insertBefore(el,grid.children[i] || null); });
        lastSort = key;
      }

      cnt.textContent = n; reset.hidden = !active;
      if (none) none.hidden = n > 0;
      try { var q = {}; if (key !== 'h') q.s = key; fs.forEach(function (s) { if (s.value) q[s.dataset.f] = s.value; });
        var h = Object.keys(q).map(function (k) { return k + '=' + q[k]; }).join('&');
        history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (_) {}
    }
    bar.addEventListener('change', function (ev) {
      apply();
      try { if (window.ym) ym(window.YM_ID, 'reachGoal', 'filter_use'); } catch (_) {}
    });
    reset.addEventListener('click', function () { sortSel.value = 'h'; fs.forEach(function (s) { s.value = ''; }); apply(); });
    // восстановить фильтр из адреса (#s=p&mt=steel)
    if (location.hash.length > 2) {
      var q = {}; location.hash.slice(1).split('&').forEach(function (kv) { var a = kv.split('='); try { q[a[0]] = decodeURIComponent(a[1] || ''); } catch (_) {} });
      if (q.s && Array.from(sortSel.options).some(function (o) { return o.value === q.s; })) sortSel.value = q.s;
      fs.forEach(function (s) { var v = q[s.dataset.f]; if (v && Array.from(s.options).some(function (o) { return o.value === v; })) s.value = v; });
      apply();
    }
  });
})();

/* карусель «Самые продаваемые» в арке */
(function () {
  var box = document.querySelector('.hc'); if (!box) return;
  var sl = [].slice.call(box.querySelectorAll('.hs')); if (sl.length < 2) return;
  var bar = box.querySelector('.hd'), i = 0, timer = null, resume = null, STEP = 3000, PAUSE = 10000;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(n) {
    sl[i].classList.remove('on'); sl[i].setAttribute('aria-hidden', 'true'); sl[i].tabIndex = -1;
    i = (n + sl.length) % sl.length;
    var a = sl[i], img = a.querySelector('img'); if (img && img.loading === 'lazy') img.loading = 'eager';
    var nx = sl[(i + 1) % sl.length].querySelector('img'); if (nx && nx.loading === 'lazy') nx.loading = 'eager';
    a.classList.add('on'); a.removeAttribute('aria-hidden'); a.removeAttribute('tabindex');
  }
  function runBar(ms) { if (!bar) return; bar.classList.remove('run'); void bar.offsetWidth; bar.style.setProperty('--hcT', ms + 'ms'); bar.classList.add('run'); }
  function start() { stop(); if (reduce) return; runBar(STEP); timer = setInterval(function () { show(i + 1); runBar(STEP); }, STEP); }
  function stop() { clearInterval(timer); timer = null; clearTimeout(resume); resume = null; if (bar) bar.classList.remove('run'); }
  function manual(d) { show(i + d); stop(); if (!reduce) { runBar(PAUSE); resume = setTimeout(function () { resume = null; show(i + 1); start(); }, PAUSE); } }
  box.querySelector('.hp').addEventListener('click', function (e) { e.preventDefault(); manual(-1); });
  box.querySelector('.hx').addEventListener('click', function (e) { e.preventDefault(); manual(1); });
  // свайп на телефоне
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) manual(dx < 0 ? 1 : -1); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  start();
})();

// мобильное меню
(function () {
  var b = document.querySelector('[data-menu]'), m = document.getElementById('mbox');
  if (!b || !m) return;
  var here = location.pathname.split('/').pop() || '';
  m.querySelectorAll('a').forEach(function (a) { if (a.getAttribute('href') === here) a.classList.add('on'); });
  function set(on) { m.classList.toggle('on', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  b.addEventListener('click', function (e) {
    e.stopPropagation();
    var on = !m.classList.contains('on');
    if (on) { var sb = document.querySelector('.sbox.on .sx'); if (sb) sb.click(); }
    set(on);
  });
  document.addEventListener('click', function (e) { if (m.classList.contains('on') && !m.contains(e.target) && !b.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('on')) { set(false); b.focus(); } });
  var s = document.querySelector('[data-search]'); if (s) s.addEventListener('click', function () { set(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1140) set(false); });
})();

// IWC в меню на страницах, собранных до появления бренда
(() => {
  document.querySelectorAll('header .links, #mbox nav, footer .fl').forEach(box => {
    if (box.querySelector('a[href$="iwc"]')) return;
    const ap = box.querySelector('a[href$="audemars-piguet"]');
    if (!ap) return;
    const a = ap.cloneNode(false);
    a.href = ap.getAttribute('href').replace(/audemars-piguet$/, 'iwc');
    a.textContent = 'IWC';
    ap.after(a);
  });
})();

/* Brand directory */
(() => {
  const lang = window.LANG || 'ru';
  const prefix = lang === 'ru' ? '' : lang + '-';
  const extra = [['omega','OMEGA'],['hublot','Hublot'],['jaeger-lecoultre','Jaeger-LeCoultre'],['cartier','Cartier']];
  for (const nav of document.querySelectorAll('header .links, #mbox nav, footer .fl')) {
    const last = nav.querySelector('a[href="' + prefix + 'iwc"]');
    if (!last || nav.querySelector('a[href="' + prefix + 'omega"]')) continue;
    const group = document.createElement('div');
    group.className = 'house-list';
    for (const [slug, title] of extra) {
      const a = document.createElement('a');
      a.href = prefix + slug;
      a.textContent = title;
      group.append(a);
    }
    if (!nav.classList.contains('links')) {
      last.after(...group.children);
      continue;
    }
    const menu = document.createElement('details');
    menu.className = 'house-menu';
    const toggle = document.createElement('summary');
    toggle.textContent = {ru:'Ещё',en:'More',uz:'Yana'}[lang];
    menu.append(toggle,group);
    last.after(menu);
    document.addEventListener('click',e=>{ if (!menu.contains(e.target)) menu.open=false; });
    document.addEventListener('keydown',e=>{ if (menu.open && e.key==='Escape') { menu.open=false; toggle.focus(); } });
    menu.addEventListener('focusout',e=>{ if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open=false; });
  }
})();
