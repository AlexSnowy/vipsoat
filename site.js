// VipSoat: форма заявки и галерея
{
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbyqtSHsKBJHsiu1STWk5L7wIPznN38LWU-e9eWZeMnDxTBin3qIugT3JlYgHsW4pxkrNw/exec'; // Google Apps Script: пересылает заявку в Telegram
const L = window.L || {}, LANG = window.LANG || 'ru';
const $ = s => document.querySelector(s);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function openLead(model) {
  $('#fBox').innerHTML = `<button class="x" data-close aria-label="${esc(L.close)}">×</button>
  <form id="lf" novalidate><h2>${esc(L.fT)}</h2><p>${esc(L.fP)}</p>
  <label for="fmodel">${esc(L.fModel)}</label><input id="fmodel" value="${esc(model)}" placeholder="${esc(L.fModelPh)}">
  <label for="fname">${esc(L.fName)}</label><input id="fname" autocomplete="name" required>
  <label for="fphone">${esc(L.fPhone)}</label><input id="fphone" type="tel" inputmode="tel" autocomplete="tel" value="+998 " required>
  <button class="btn" type="submit" id="fsend">${esc(L.send)}</button><div class="err" id="ferr" role="alert"></div></form>`;
  $('#fModal').classList.add('on');
  setTimeout(() => $(model ? '#fname' : '#fmodel').focus(), 50);
  $('#lf').addEventListener('submit', submitLead);
}
async function submitLead(ev) {
  ev.preventDefault();
  const name = $('#fname').value.trim(), phone = $('#fphone').value.trim(), model = $('#fmodel').value.trim();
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
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name, phone, model, lang: LANG, page: location.href, ...geo }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error('send');
    $('#fBox').innerHTML = `<button class="x" data-close aria-label="${esc(L.close)}">×</button><div class="done"><div class="ico"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5 9-10"/></svg></div><h2>${esc(L.okT)}</h2><p>${esc(L.okP)}</p><button class="btn ghost" data-close>${esc(L.close)}</button></div>`;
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
  if (el.hasAttribute('data-lead')) openLead(el.dataset.lead);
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
