/* MAJESTOSO · Dino Storm — central da aliança
   Acesso: uma tela de login só. Conta de membro vê só o próprio clã;
   conta de admin vê e edita tudo. Contas são criadas pelos admins.
   Dados e contas no Supabase (config.js); o navegador guarda só uma cópia. */
(() => {
'use strict';

const KEY = 'majestoso:data:v1';
const SESS = 'majestoso:sess:v2';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => (Math.round(Number(n) || 0)).toLocaleString('pt-BR');
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const num = v => Math.min(Number.MAX_SAFE_INTEGER, parseInt(String(v ?? '').replace(/[^0-9]/g, ''), 10) || 0); // só dígitos: aceita 1.250.000, 1,250,000, 1 250 000

/* ---------- dados iniciais (da planilha) ---------- */
function seed() {
  const cores = ['#d4a640', '#e0262f', '#3fa7ff'];
  const tags = ['I', 'II', 'III'];
  const cargos = [
    { id: 'lider', nome: 'Líder', icone: '👑', fama: 0, lideranca: true, ordem: 1 },
    { id: 'vice', nome: 'Vice-Líder', icone: '⚔️', fama: 0, lideranca: true, ordem: 2 },
    { id: 'cons', nome: 'Conselheiro', icone: '📜', fama: 0, lideranca: true, ordem: 3 },
    { id: 'ofic', nome: 'Oficial', icone: '🛡️', fama: 0, lideranca: true, ordem: 4 },
    { id: 'recr', nome: 'Recruta', icone: '🥚', fama: 0, lideranca: false, ordem: 10 },
    { id: 'memb', nome: 'Membro', icone: '🦖', fama: 10000, lideranca: false, ordem: 11 },
    { id: 'vete', nome: 'Veterano', icone: '🦴', fama: 30000, lideranca: false, ordem: 12 },
    { id: 'elit', nome: 'Elite', icone: '🔥', fama: 75000, lideranca: false, ordem: 13 },
  ];
  const clans = [], membros = [];
  (window.ROSTER || []).forEach((c, i) => {
    const id = 'c' + (i + 1);
    clans.push({ id, nome: c.nome, tag: tags[i] || String(i + 1), cor: cores[i] || '#d4a640', fama: 0, ajuda: 50 });
    c.membros.forEach(m => membros.push({
      id: uid(), nome: m.nome, clanId: id, level: m.level,
      cargoId: norm(m.nome) === norm(c.lider) ? 'lider' : 'memb',
      gabinete: (window.GABINETES || {})[norm(m.nome)] || '',
      ataque: 0, defesa: 0, conflito: 0, fama: 0,
    }));
  });
  return { v: 2, clans, cargos, membros, envios: [], admins: [], atualizado: Date.now() };
}

let DB;
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
  return seed();
}
function guardarLocal() { try { localStorage.setItem(KEY, JSON.stringify(semContas())); } catch (e) {} }
function save(msg) {
  DB.atualizado = Date.now();
  guardarLocal(); subir();
  if (msg !== false) toast(msg || 'Salvo');
}
DB = load();
DB.admins = []; // contas vêm do banco (tabela contas), nunca do navegador
/* ---------- gabinete da prefeitura (Town Hall) ---------- */
// rua → distrito → cidade; 4 níveis em cada faixa
const GAB = [
  ['Ranger', 'rua'], ['Chief Ranger', 'rua'], ['Orador', 'rua'], ['Diretor', 'rua'],
  ['Membro do conselho', 'distrito'], ['Policial', 'distrito'], ['Conselheiro', 'distrito'], ['Governador', 'distrito'],
  ['Assistente de delegado', 'cidade'], ['Delegado', 'cidade'], ['Marechal', 'cidade'], ['Xerife', 'cidade'],
].map(([nome, faixa], i) => ({ nome, faixa, nivel: i % 4 + 1, ordem: i + 1 }));
const FAIXA = { rua: { nome: 'Rua', cor: '#c98a4b' }, distrito: { nome: 'Distrito', cor: '#c9d3e0' }, cidade: { nome: 'Cidade', cor: '#f2c14e' } };
const gabOf = nome => GAB.find(g => g.nome === nome);
const gabIcon = g => {
  const c = FAIXA[g.faixa].cor;
  const marca = g.faixa === 'rua'
    ? '<path d="M6 8.5 L10 11.5 L14 8.5 M6 11.5 L10 14.5 L14 11.5" fill="none" stroke="#1a120c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<path d="M10 6.2 L11.2 9.4 L14.6 9.5 L11.9 11.6 L12.9 14.9 L10 13 L7.1 14.9 L8.1 11.6 L5.4 9.5 L8.8 9.4 Z" fill="#1a120c"/>';
  const pips = Array.from({ length: g.nivel }, (_, i) => `<circle cx="${10 + (i - (g.nivel - 1) / 2) * 3.6}" cy="21.5" r="1.3" fill="${c}"/>`).join('');
  return `<svg class="gab-ico" viewBox="0 0 20 24" width="18" height="22" aria-hidden="true"><path d="M5 0 H8 L10 3 L12 0 H15 L13 4 H7 Z" fill="${c}" opacity=".7"/><circle cx="10" cy="11" r="6.6" fill="${c}"/><circle cx="10" cy="11" r="6.6" fill="none" stroke="#000" stroke-opacity=".35"/>${marca}${pips}</svg>`;
};
const gabPill = nome => { const g = gabOf(nome); return g ? `<span class="gab gab-${g.faixa}" title="Gabinete: ${esc(g.nome)} · ${FAIXA[g.faixa].nome} nível ${g.nivel}">${gabIcon(g)}${esc(g.nome)}</span>` : '<span class="muted">—</span>'; };
const gabOpts = sel => `<option value="">— sem gabinete —</option>` + ['rua', 'distrito', 'cidade'].map(f => `<optgroup label="${FAIXA[f].nome}">${GAB.filter(g => g.faixa === f).map(g => `<option ${g.nome === sel ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}</optgroup>`).join('');


/* ---------- nuvem (Supabase): dados e contas compartilhados ---------- */
const CFG = window.MAJ_NUVEM || {};
const sb = window.supabase && CFG.url && CFG.chave ? window.supabase.createClient(CFG.url, CFG.chave) : null;
// cliente avulso (não mexe no login de quem está usando): criar conta de outra pessoa, conferir senha
const sbAvulso = () => window.supabase.createClient(CFG.url, CFG.chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'majestoso-avulso' } });
let UID = null, VERSAO = 0, PRONTO = false, PRIMEIRO = false;
async function emailDe(u) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(u.trim().toLowerCase()));
  return 'u' + [...new Uint8Array(b)].slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('') + '@majestoso.app';
}
const contaDe = r => ({ id: r.id, user: r.usuario, papel: r.papel, clanId: r.clan_id || undefined, membroId: r.membro_id || undefined, senhaOk: r.senha_ok !== false, master: r.master === true,
  // sem a coluna no banco (SQL antigo): não trava ninguém na tela de aceite
  aceite: 'aceite_versao' in r ? (r.aceite_versao || 0) : TERMOS_V, aceiteEm: r.aceite_em || null });
// versão da política de privacidade + termos; subir o número faz todo mundo aceitar de novo
const TERMOS_V = 1, TERMOS_DATA = '3 de dezembro de 2026';
// senha para entregar a um membro: 8 letras/números fáceis de ler (sem 0/O, 1/l/I)
function senhaNova() {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(8));
  return [...r].map(x => abc[x % abc.length]).join('');
}
// mostra a senha gerada para o admin copiar e mandar ao membro
function mostrarSenha(user, pw) {
  const bg = document.createElement('div'); bg.className = 'cf-bg';
  bg.innerHTML = `<div class="cf card" role="alertdialog" aria-modal="true" aria-labelledby="pwT"><p id="pwT">Senha de <b>${esc(user)}</b>:</p>
    <p class="pw-show">${esc(pw)}</p><p class="muted">Mande para ele junto com o usuário. Ele pode trocar depois em "Minha conta".</p>
    <div class="cf-btns"><button class="btn" data-pw="copiar">Copiar</button><button class="btn gold" data-pw="ok">Pronto</button></div></div>`;
  const fim = () => { bg.remove(); document.removeEventListener('keydown', tecla, true); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); fim(); } };
  bg.addEventListener('click', async ev => {
    ev.stopPropagation(); const b = ev.target.closest('[data-pw]');
    if (b?.dataset.pw === 'copiar') { try { await navigator.clipboard.writeText(`Usuário: ${user}\nSenha: ${pw}\n${location.href.split('#')[0]}`); toast('Copiado'); } catch (e) { toast('Não deu para copiar; anote a senha'); } }
    else if (b?.dataset.pw === 'ok') fim();
  });
  document.addEventListener('keydown', tecla, true);
  document.body.appendChild(bg); bg.querySelector('[data-pw="copiar"]').focus();
}
const EU = 'majestoso:eu'; // a própria conta guardada no aparelho: sem internet a pessoa continua logada
async function baixarContas() {
  const { data, error } = await sb.from('contas').select('*');
  if (error) throw error;
  DB.admins = data.map(contaDe);
  const eu = UID && DB.admins.find(x => x.id === UID);
  try { if (eu) localStorage.setItem(EU, JSON.stringify(eu)); } catch (e) {}
}
function euGuardado() { try { const a = JSON.parse(localStorage.getItem(EU) || 'null'); return a && a.id === UID ? a : null; } catch (e) { return null; } }
async function baixarEstado() {
  const { data, error } = await sb.from('estado').select('dados,versao').eq('id', 1).single();
  if (error) throw error;
  return data;
}
function normalizar() { for (const k of ['avisos', 'pedidos', 'eventos', 'envios', 'producao', 'youtubers']) if (!Array.isArray(DB[k])) DB[k] = []; }
function aplicarRemoto(r) {
  if (!r?.dados?.clans) return false;
  const contas = DB.admins;
  DB = r.dados; DB.admins = contas; VERSAO = r.versao; normalizar(); guardarLocal();
  return true;
}
function semContas() { const { admins, ...resto } = DB; return resto; }
let fila = Promise.resolve();
function subir() {
  if (!sb || !UID) return;
  fila = fila.then(async () => {
    const { data, error } = await sb.rpc('salvar_estado', { d: semContas(), v: VERSAO });
    if (error) { toast('⚠️ Sem conexão: a última mudança não foi salva no banco'); return; }
    if (data == null) {
      aplicarRemoto(await baixarEstado()); render();
      toast('Outra pessoa salvou ao mesmo tempo. Atualizei a tela: refaça a última ação.'); return;
    }
    VERSAO = data;
  }).catch(() => toast('⚠️ Sem conexão com o banco'));
}
// depois do login: contas + dados + tempo real
async function entrarNaNuvem() {
  await baixarContas();
  const r = await baixarEstado();
  if (!aplicarRemoto(r)) { VERSAO = r.versao; if (isAdmin()) subir(); } // banco vazio: um admin sobe os dados deste navegador
  ouvir();
  checarPush();
  conectado = true;
}
let canal = null, atrasado = false;
function renderRemoto() {
  // não apaga o que a pessoa está digitando: atualiza só a faixa da guerra e redesenha depois
  if (document.activeElement?.closest('#view form, #view input, #view textarea')) { atrasado = true; aplicarGuerra(sess()); return; }
  render(true);
}
document.addEventListener('focusout', () => setTimeout(() => {
  if (atrasado && !document.activeElement?.closest('#view form, #view input, #view textarea')) { atrasado = false; render(); }
}, 80));
let tContas = null;
function ouvir() {
  if (canal) return;
  canal = sb.channel('majestoso')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'estado' }, async p => {
      if ((p.new?.versao || 0) > VERSAO) { try { aplicarRemoto(await baixarEstado()); renderRemoto(); } catch (e) {} }
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'contas' }, () => {
      // várias contas mudam de uma vez (ex.: criar contas para todos): baixa uma vez só
      clearTimeout(tContas);
      tContas = setTimeout(async () => { try { await baixarContas(); renderRemoto(); } catch (e) {} }, 600);
    })
    .subscribe();
}

/* Uma tela de login só. A conta define o papel:
   papel 'admin' vê e edita tudo; papel 'membro' vê só o próprio clã. */
const papel = a => a.papel || 'membro';
const contasAdmin = () => DB.admins.filter(a => papel(a) === 'admin');
function getSess() {
  const a = UID && DB.admins.find(x => x.id === UID);
  if (a && (papel(a) === 'admin' || clanById(a.clanId))) return { tipo: papel(a), user: a.user, clanId: a.clanId, master: papel(a) === 'admin' && !!a.master };
  return null;
}
const sess = () => getSess();
const isAdmin = () => sess()?.tipo === 'admin';
const isMaster = () => !!sess()?.master; // admin master: o único que mexe nas contas
// nível da conta mostrado/escolhido na tela de contas
const NIVEIS = { master: '⭐ Admin master', admin: '👑 Admin', staff: '🛡️ Staff', membro: '👤 Membro' };
const nivel = a => a.master && papel(a) === 'admin' ? 'master' : papel(a);
async function logout() {
  try { await desativarPush(true); } catch (e) {} // este aparelho para de receber avisos de quem saiu
  try { await sb?.auth.signOut(); } catch (e) {}
  try { localStorage.removeItem(EU); } catch (e) {}
  UID = null; conectado = false; DB.admins = []; prefs = null;
  if (canal) { try { sb.removeChannel(canal); } catch (e) {} canal = null; }
  location.hash = '#/inicio'; render();
}
const podeVer = clanId => isAdmin() || sess()?.clanId === clanId;
// filtro de clã das telas ('*' = os 3 clãs): admin começa nos 3; membro, no próprio clã
const podeFiltrar = id => id === '*' || (!!clanById(id) && podeVer(id));
function filtro() {
  const s = sess(); if (!s) return null;
  const quem = s.tipo + ':' + (s.clanId || '') + ':' + (s.user || '');
  if (ui.filtroDe !== quem || !podeFiltrar(ui.filtro)) { ui.filtroDe = quem; ui.filtro = s.tipo === 'admin' || !clanById(s.clanId) ? '*' : s.clanId; }
  return ui.filtro;
}
// "clã" que junta os 3 (usado quando o filtro está em 3 clãs)
const aliancaClan = () => ({ id: '*', nome: 'Aliança MAJESTOSO', tag: 'I · II · III', cor: '#d4a640',
  fama: DB.clans.reduce((a, c) => a + (+c.fama || 0), 0) });
function ctxClan() {
  const f = filtro(); if (f === null) return null;
  return f === '*' ? aliancaClan() : clanById(f);
}
function filtroBar() {
  const f = filtro();
  const ops = [['*', '🌐 3 clãs', 'Os três clãs juntos']].concat(DB.clans.map(c => [c.id, 'Clã ' + c.tag, c.nome]));
  return `<span class="filtro-lbl">Filtrar clã</span><div class="tabs filtro-cla" role="group" aria-label="Filtrar clã">${ops.map(([id, l, t]) => { const ok = podeFiltrar(id), on = id === f;
    return `<button data-filtro="${esc(id)}" class="${on ? 'on' : ''}" aria-pressed="${on}" title="${esc(ok ? t : t + ' · somente membros deste clã')}" ${ok ? '' : 'disabled'}>${ok ? '' : '🔒 '}${esc(l)}</button>`; }).join('')}</div>`;
}

/* ---------- regras ---------- */
const clanById = id => DB.clans.find(c => c.id === id);
const cargoById = id => DB.cargos.find(c => c.id === id);
const total = m => (+m.ataque || 0) + (+m.defesa || 0) + (+m.conflito || 0);
const membrosDe = clanId => clanId === '*' ? [...DB.membros] : DB.membros.filter(m => m.clanId === clanId);
const escada = () => DB.cargos.filter(c => !c.lideranca).sort((a, b) => a.fama - b.fama || a.ordem - b.ordem);
function proximoCargo(m) {
  const c = cargoById(m.cargoId);
  if (!c || c.lideranca) return null;
  return escada().find(x => x.fama > c.fama) || null;
}
const SCORE = { total: 'Total', ataque: 'Ataque', defesa: 'Defesa', conflito: 'Conflito' };
const val = (m, k) => k === 'total' ? total(m) : (+m[k] || 0);
function somaClan(c) {
  const ms = membrosDe(c.id), s = f => ms.reduce((a, m) => a + (+m[f] || 0), 0);
  const r = { c, n: ms.length, ataque: s('ataque'), defesa: s('defesa'), conflito: s('conflito'), famaMembros: s('fama'),
    level: ms.length ? s('level') / ms.length : 0 };
  r.total = r.ataque + r.defesa + r.conflito;
  return r;
}
const clasRank = k => DB.clans.map(somaClan).sort((a, b) => b[k] - a[k]);
const lider = c => { const ms = membrosDe(c.id); return ms.find(m => m.cargoId === 'lider') || ms.find(m => cargoById(m.cargoId)?.lideranca); };

/* Plano de fama: o clã cobre até X% do que falta (limitado ao estoque),
   priorizando quem está mais perto de subir. O resto o membro precisa conseguir. */
function planoFama(clan) {
  if (clan.id === '*') { // 3 clãs: cada clã com o seu estoque e a sua ajuda
    const ps = DB.clans.map(planoFama), soma = k => ps.reduce((a, p) => a + p[k], 0);
    return { linhas: ps.flatMap(p => p.linhas), falta: soma('falta'), envio: soma('envio'), precisa: soma('precisa'), sobra: soma('sobra') };
  }
  const pct = Math.min(100, Math.max(0, +clan.ajuda || 0)) / 100;
  const linhas = membrosDe(clan.id).map(m => {
    const p = proximoCargo(m);
    const falta = p ? Math.max(0, p.fama - (+m.fama || 0)) : 0;
    return { m, p, falta, envio: 0, precisa: falta };
  });
  let estoque = +clan.fama || 0;
  [...linhas].filter(l => l.falta > 0).sort((a, b) => a.falta - b.falta).forEach(l => {
    const e = Math.min(estoque, Math.floor(l.falta * pct));
    l.envio = e; l.precisa = l.falta - e; estoque -= e;
  });
  const soma = k => linhas.reduce((s, l) => s + l[k], 0);
  return { linhas, falta: soma('falta'), envio: soma('envio'), precisa: soma('precisa'), sobra: estoque };
}

/* ---------- UI helpers ---------- */
let toastT;
function toast(t, ms = 2000) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms); }
// caixa de confirmação do próprio site (o confirm() do navegador é bloqueado em alguns navegadores/apps)
function confirmar(msg, ok = 'Confirmar') {
  return new Promise(res => {
    const bg = document.createElement('div'); bg.className = 'cf-bg';
    bg.innerHTML = `<div class="cf card" role="alertdialog" aria-modal="true" aria-labelledby="cfMsg"><p id="cfMsg">${esc(msg)}</p>
      <div class="cf-btns"><button class="btn" data-cf="0">Cancelar</button><button class="btn gold" data-cf="1">${esc(ok)}</button></div></div>`;
    const fim = v => { bg.remove(); document.removeEventListener('keydown', tecla, true); res(v); };
    const tecla = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); fim(false); } };
    bg.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('[data-cf]'); if (b) fim(b.dataset.cf === '1'); else if (ev.target === bg) fim(false); });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(bg); bg.querySelector('[data-cf="1"]').focus();
  });
}
const emblem = (c, cls = 'emblem') => `<svg class="${cls}" viewBox="0 0 100 110" aria-hidden="true" style="--c:${esc(c.cor)}">
  <path d="M50 3 L94 17 V52 C94 79 73 96 50 107 C27 96 6 79 6 52 V17 Z" fill="${esc(c.cor)}"/>
  <path d="M50 10 L87 22 V52 C87 74 70 89 50 99 C30 89 13 74 13 52 V22 Z" fill="#100b08"/>
  <path d="M30 34 L33 20 L42 28 L50 14 L58 28 L67 20 L70 34 Z" fill="${esc(c.cor)}"/>
  <text x="50" y="80" text-anchor="middle" font-family="Cinzel,serif" font-weight="900" font-size="${c.tag.length > 2 ? 26 : 32}" fill="${esc(c.cor)}">${esc(c.tag)}</text></svg>`;
const clanPill = c => c ? `<span style="--c:${esc(c.cor)}"><i class="dot"></i>${esc(c.nome)}</span>` : '—';
const cargoPill = c => c ? `<span class="pill ${c.lideranca ? 'lead' : ''}">${esc(c.icone || '')} ${esc(c.nome)}</span>` : '—';
const medal = i => ['🥇', '🥈', '🥉'][i] || '';
// posição no ranking: a aliança não usa o 13, ele aparece como 12+1 (depois segue 14, 15…)
const posTxt = n => n === 13 ? '12+1' : String(n);
const ui = { filtro: null, filtroDe: null, rkSort: 'total', rkBusca: '', famaBusca: '', admTab: 'membros', admBusca: '', avTipo: '*', contaBusca: '', contaFiltro: '' };

function podium(list, key, label) {
  const top = list.slice(0, 3);
  if (!top.length || val(top[0], key) === 0) return '';
  return `<div class="podium">${[1, 0, 2].map(i => top[i] ? `
    <div class="pod p${i + 1}" style="order:${i}">
      <div class="medal">${medal(i)}</div>
      <div class="nm" title="${esc(top[i].nome)}">${esc(top[i].nome)}</div>
      <div class="cl">${esc(label(top[i]))}</div>
      <div class="sc">${fmt(val(top[i], key))}</div>
    </div>` : '<div></div>').join('')}</div>`;
}

/* ---------- páginas ---------- */
const pages = {};

pages.inicio = () => {
  const c = ctxClan();
  const t = somaClan(c);
  const ms = membrosDe(c.id);
  const pos = clasRank('total').findIndex(r => r.c.id === c.id);
  const todos = c.id === '*', doC = todos ? 'da aliança' : 'do clã';
  const L = lider(c);
  const top = (k) => [...ms].sort((a, b) => val(b, k) - val(a, k))[0];
  const dest = [['ataque', 'Maior atacante', '⚔️', 'atk'], ['defesa', 'Muralha do clã', '🛡️', 'def'], ['conflito', 'Rei do conflito', '🌋', 'cfl']]
    .map(([k, l, ic, cls]) => { const m = top(k); return `<div class="hl ${cls}"><span class="hl-ic">${ic}</span><div class="hl-k">${l}</div>
      <div class="hl-n">${m && val(m, k) ? esc(m.nome) : '—'}</div><div class="hl-v">${m && val(m, k) ? fmt(val(m, k)) + ' pts' : 'sem pontos ainda'}</div></div>`; }).join('');
  const ranking = [...ms].sort((a, b) => total(b) - total(a));
  const lideres = ms.filter(m => cargoById(m.cargoId)?.lideranca).sort((a, b) => cargoById(a.cargoId).ordem - cargoById(b.cargoId).ordem).slice(0, 6);
  const plano = planoFama(c);
  const perto = plano.linhas.filter(l => l.p).sort((a, b) => a.falta - b.falta).slice(0, 5);

  const pend = isAdmin() ? DB.pedidos.filter(p => p.status === 'pendente').length : 0;
  return `
  <div class="bar filtro-bar">${filtroBar()}</div>
  ${pend ? `<button class="novos" data-admtab="pedidos"><span class="novos-ic">✍️</span><span><b>${pend} ${pend > 1 ? 'pedidos' : 'pedido'} de troca de nick</b><small>Aguardando aprovação de um admin</small></span><span class="novos-go">Ver →</span></button>` : ''}
  ${(() => { const nv = naoLidos(); return nv.length ? `<button class="novos" data-sino="1">
    <span class="novos-ic">🔔</span><span><b>${nv.length} ${nv.length > 1 ? 'notificações novas' : 'notificação nova'}</b>
    <small>${nv.slice(0, 3).map(a => `${a.ic} ${esc(a.titulo)}`).join(' · ')}</small></span><span class="novos-go">Ver →</span></button>` : ''; })()}
  <section class="hero hero-clan" style="--c:${esc(c.cor)}">
    ${emblem(c, 'hero-emb')}
    <div class="hero-txt">
      <div class="tag">${todos ? 'Os três clãs · I · II · III' : 'Aliança MAJESTOSO · Clã ' + esc(c.tag)}</div>
      <h1 class="hero-clan-name">${esc(c.nome)}</h1>
      <div class="hero-meta">
        ${todos ? `<span>👑 Líderes: <b>${DB.clans.map(x => esc(lider(x)?.nome || '—')).join(' · ')}</b></span>` : `<span>👑 Líder: <b>${esc(L?.nome || '—')}</b></span>`}
        <span>🦖 <b>${t.n}</b> membros</span>
        <span>⭐ Level médio <b>${t.level.toFixed(1).replace('.', ',')}</b></span>
        ${t.total && !todos ? `<span>🏆 <b>${posTxt(pos + 1)}º</b> entre os clãs</span>` : ''}
      </div>
    </div>
  </section>

  <div class="stats">
    <div class="stat"><div class="k">Ataque ${doC}</div><div class="v atk">${fmt(t.ataque)}</div></div>
    <div class="stat"><div class="k">Defesa ${doC}</div><div class="v def">${fmt(t.defesa)}</div></div>
    <div class="stat"><div class="k">Conflito ${doC}</div><div class="v cfl">${fmt(t.conflito)}</div></div>
    <div class="stat big"><div class="k">Poder total</div><div class="v">${fmt(t.total)}</div></div>
  </div>

  <h2 class="h-sec">Top méritos · 3 clãs</h2>
  ${topMeritos()}

  ${isAdmin() ? (() => { const av = meusAvisos().slice(0, 3), l = lidos(); return `<h2 class="h-sec">Últimos avisos</h2>
  ${av.length ? `<div class="avisos">${av.map(a => avisoCard(a, !l.has(a.id))).join('')}</div>` : '<div class="note">Nenhum aviso por aqui ainda.</div>'}
  <div style="text-align:center;margin-top:10px"><button class="btn" data-admtab="avisos">Gerenciar avisos →</button></div>`; })() : ''}
  ${(() => { const ev = proximosEventos().slice(0, 3); return `<h2 class="h-sec">Próximos eventos</h2>
  <div class="eventos">${ev.map(eventoItem).join('') || '<div class="note">Nenhum evento marcado.</div>'}</div>
  <div style="text-align:center;margin-top:10px"><a class="btn" href="#/calendario">Abrir calendário →</a></div>`; })()}

  <h2 class="h-sec">Destaques ${doC}</h2>
  <div class="hls">${dest}</div>

  <h2 class="h-sec">Top 3 ${doC}</h2>
  ${podium(ranking, 'total', m => todos ? (clanById(m.clanId)?.nome || '') : (cargoById(m.cargoId)?.nome || '')) || '<div class="note">Nenhuma pontuação de batalha registrada ainda.</div>'}
  <div style="text-align:center;margin-top:-6px"><a class="btn" href="#/clas">Ver ranking completo →</a></div>

  <div class="two">
    <section class="card">
      <h3 class="h-card">Liderança</h3>
      ${lideres.length ? `<ul class="lead-list">${lideres.map(m => { const cg = cargoById(m.cargoId); return `<li><span class="rank-ico">${esc(cg.icone || '★')}</span><span class="who"><b>${esc(m.nome)}</b><small>${esc(cg.nome)}</small></span></li>`; }).join('')}</ul>`
        : '<p class="muted">Nenhum cargo de liderança definido.</p>'}
      <a class="lnk" href="#/lideranca">Ver liderança →</a>
    </section>
    ${youtubersCard()}
  </div>
  ${comparativo()}`;
};

// youtubers da aliança: o admin cola o link do canal; a Edge Function "youtube" busca nome, foto e inscritos
const ytOk = u => /^https:\/\/(www\.)?youtube\.com\//.test(String(u || ''));
function youtubersCard() {
  const ys = (DB.youtubers || []).filter(y => ytOk(y.url));
  return `<section class="card yt-card">
      <h3 class="h-card"><span class="yt-logo" aria-hidden="true">▶</span> Nossos youtubers</h3>
      ${ys.length ? `<ul class="yt-lista">${ys.map(y => `<li>
        <a class="yt-it" href="${esc(y.url)}" target="_blank" rel="noopener noreferrer" title="Abrir o canal no YouTube">
          <span class="yt-av" aria-hidden="true">${esc((y.nome || '?').trim().charAt(0).toUpperCase())}${y.foto ? `<img src="${esc(y.foto)}" alt="" width="52" height="52" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
          <span class="yt-tx"><b>${esc(y.nome)}</b><small>${esc(y.handle || '')}${y.inscritos ? ` · ${esc(y.inscritos)}` : ''}</small>${y.descricao ? `<span>${esc(y.descricao)}</span>` : ''}</span>
          <span class="yt-go">Ver canal ↗</span>
        </a>${isAdmin() ? `<button class="btn sm red" data-delyt="${y.id}" title="Tirar este canal" aria-label="Tirar o canal ${esc(y.nome)}">✕</button>` : ''}</li>`).join('')}</ul>`
        : `<p class="muted">${isAdmin() ? 'Nenhum canal ainda. Cole abaixo o link do canal de um youtuber da aliança.' : 'Em breve os canais dos youtubers da aliança aparecem aqui.'}</p>`}
      ${isAdmin() ? `<form class="yt-add" id="ytAdd"><input class="inp" name="url" required autocomplete="off" placeholder="Cole o link do canal (ex.: youtube.com/@nome)" aria-label="Link do canal no YouTube"><button class="btn gold sm">Adicionar</button></form>` : ''}
    </section>`;
}

// top 3 de méritos (ataque + defesa + conflito) de cada clã — todo mundo vê
function topMeritos() {
  return `<div class="grid3">${clasRank('total').map(r => {
    const top = membrosDe(r.c.id).filter(m => total(m) > 0).sort((a, b) => total(b) - total(a)).slice(0, 3);
    return `<article class="card clan" style="--c:${esc(r.c.cor)}">
      <div class="clan-head">${emblem(r.c)}<div><div class="clan-tag">${fmt(r.total)} méritos</div><div class="clan-name">${esc(r.c.nome)}</div></div></div>
      ${top.length ? `<ol class="lead-list mer-list">${top.map((m, i) => `<li><span class="mer-md">${medal(i)}</span><span class="who"><b>${esc(m.nome)}</b>${gabOf(m.gabinete) ? gabPill(m.gabinete) : ''}</span><span class="mer-pts">${fmt(total(m))}</span></li>`).join('')}</ol>`
        : '<p class="muted" style="position:relative">Sem pontos registrados ainda.</p>'}
    </article>`;
  }).join('')}</div>`;
}

// comparativo: todos veem; estoque de fama só admin
function comparativo() {
  const rows = clasRank('total'), adm = isAdmin();
  return `<h2 class="h-sec">Comparativo dos clãs</h2>
  <div class="tbl-wrap"><table><thead><tr><th>#</th><th>Clã</th><th class="n">Membros</th><th class="n">Ataque</th><th class="n">Defesa</th><th class="n">Conflito</th><th class="n">Total</th>${adm ? '<th class="n">Estoque fama</th>' : ''}</tr></thead><tbody>
  ${rows.map((r, i) => `<tr><td class="pos">${posTxt(i + 1)}</td><td>${clanPill(r.c)}</td><td class="n">${r.n}</td><td class="n atk">${fmt(r.ataque)}</td><td class="n def">${fmt(r.defesa)}</td><td class="n cfl">${fmt(r.conflito)}</td><td class="n tot">${fmt(r.total)}</td>${adm ? `<td class="n">${fmt(r.c.fama)}</td>` : ''}</tr>`).join('')}
  </tbody></table></div>`;
}

/* Clãs & Ranking: 3 cartões clicáveis; o clã escolhido mostra seu ranking */
pages.clas = () => {
  const k = ui.rkSort;
  const f = filtro(), geral = f === '*';
  const sel = geral ? aliancaClan() : clanById(f);
  const rank = clasRank(k);
  const cards = rank.map((r, i) => {
    const ok = podeVer(r.c.id), on = r.c.id === f;
    return `<button class="ccard ${on ? 'on' : ''} ${ok ? '' : 'locked'}" data-selclan="${r.c.id}" style="--c:${esc(r.c.cor)}" aria-pressed="${on}" ${ok ? '' : 'aria-disabled="true"'}>
      <span class="ccard-pos">${r[k] ? (medal(i) || posTxt(i + 1) + 'º') : posTxt(i + 1) + 'º'}</span>
      ${emblem(r.c)}
      <span class="ccard-name">${esc(r.c.nome)}</span>
      <span class="ccard-score"><b>${fmt(r[k])}</b><small>${SCORE[k]}</small></span>
      <span class="ccard-sub">${r.n} membros · 👑 ${esc(lider(r.c)?.nome || '—')}</span>
      <span class="ccard-cta">${ok ? (on ? 'Ranking aberto ▼' : 'Ver ranking →') : '🔒 Somente membros deste clã'}</span>
    </button>`;
  }).join('');

  const sortTabs = `<div class="tabs">${Object.entries(SCORE).map(([v, l]) => `<button data-sort="${v}" class="${v === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const th = (key, l) => `<th class="n ${k === key ? 's' : ''}">${l}</th>`;
  let list = membrosDe(sel.id);
  list.sort((a, b) => val(b, k) - val(a, k) || a.nome.localeCompare(b.nome));
  const pos = new Map(list.map((m, i) => [m.id, i]));
  const q = norm(ui.rkBusca);
  const shown = q ? list.filter(m => norm(m.nome).includes(q)) : list;
  const titulo = geral ? 'Ranking geral · 3 clãs' : 'Ranking · ' + esc(sel.nome);

  return `<h1 class="h-page">Clãs & Ranking</h1>
    <p class="sub">A disputa entre os três clãs da aliança. Filtre pelos 3 clãs juntos ou por um clã.</p>
    <div class="bar filtro-bar">${filtroBar()}${sortTabs}</div>
    <div class="ccards">${cards}</div>
    <section class="rk-panel" id="rkPanel" style="--c:${esc(geral ? '#d4a640' : sel.cor)}">
      <div class="rk-head"><h2 class="h-sec" style="margin:0">${titulo}</h2>
        <input class="inp search" id="rkBusca" placeholder="Buscar membro…" value="${esc(ui.rkBusca)}"></div>
      ${podium(list, k, m => geral ? (clanById(m.clanId)?.nome || '') : (cargoById(m.cargoId)?.nome || ''))}
      <div class="tbl-wrap"><table><thead><tr><th>#</th><th>Membro</th>${geral ? '<th>Clã</th>' : ''}<th>Cargo</th><th>Gabinete</th><th class="n">Lv</th>${th('ataque', 'Ataque')}${th('defesa', 'Defesa')}${th('conflito', 'Conflito')}${th('total', 'Total')}</tr></thead><tbody>
      ${shown.map(m => { const i = pos.get(m.id); return `<tr class="top${i + 1}"><td class="pos">${val(m, k) ? (medal(i) || posTxt(i + 1)) : posTxt(i + 1)}</td><td><b>${esc(m.nome)}</b></td>${geral ? `<td>${clanPill(clanById(m.clanId))}</td>` : ''}<td>${cargoPill(cargoById(m.cargoId))}</td><td>${gabPill(m.gabinete)}</td><td class="n">${m.level || '—'}</td><td class="n atk">${fmt(m.ataque)}</td><td class="n def">${fmt(m.defesa)}</td><td class="n cfl">${fmt(m.conflito)}</td><td class="n tot">${fmt(total(m))}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">Nenhum membro encontrado.</td></tr>'}
      </tbody></table></div>
    </section>`;
};

pages.lideranca = () => {
  const c = ctxClan();
  if (c.id === '*') return `<h1 class="h-page">Liderança</h1>
    <p class="sub">Quem comanda os três clãs da aliança.</p>
    <div class="bar filtro-bar">${filtroBar()}</div>
    ${DB.clans.map(x => `<h2 class="h-sec" style="color:${esc(x.cor)}">${esc(x.nome)}</h2>${blocoLideranca(x)}`).join('')}`;
  return `<h1 class="h-page">Liderança</h1>
    <p class="sub">Quem comanda o clã <b style="color:${esc(c.cor)}">${esc(c.nome)}</b>.</p>
    <div class="bar filtro-bar">${filtroBar()}</div>
    ${blocoLideranca(c)}`;
};
function blocoLideranca(c) {
  const ls = membrosDe(c.id).filter(m => cargoById(m.cargoId)?.lideranca)
    .sort((a, b) => cargoById(a.cargoId).ordem - cargoById(b.cargoId).ordem || a.nome.localeCompare(b.nome));
  const grupos = DB.cargos.filter(x => x.lideranca).sort((a, b) => a.ordem - b.ordem)
    .map(cg => ({ cg, ms: ls.filter(m => m.cargoId === cg.id) })).filter(g => g.ms.length);
  return `${grupos.length ? `<div class="grid3">${grupos.map(g => `<article class="card clan" style="--c:${esc(c.cor)}">
      <div class="clan-head"><span class="rank-ico big">${esc(g.cg.icone || '★')}</span><div><div class="clan-tag">${g.ms.length} ${g.ms.length > 1 ? 'membros' : 'membro'}</div><div class="clan-name">${esc(g.cg.nome)}</div></div></div>
      <ul class="lead-list">${g.ms.map(m => `<li><span class="who"><b>${esc(m.nome)}</b><small>Poder ${fmt(total(m))}</small></span><span class="muted">Lv ${m.level || '—'}</span></li>`).join('')}</ul>
    </article>`).join('')}</div>` : '<div class="note">Nenhum cargo de liderança definido ainda.</div>'}`;
}

/* Fama: estoque dos clãs + a liderança escolhe os membros e quanto enviar + histórico (tudo numa tela) */
const famaSel = () => (ui.famaSel = ui.famaSel || {}); // { membroId: quantidade }
const enviadoPara = id => DB.envios.filter(e => e.membroId === id).reduce((a, e) => a + (+e.qtd || 0), 0);
const produzidoDoClan = id => DB.producao.filter(e => e.tipo !== 'ajuste' && (id === '*' || e.clanId === id)).reduce((a, e) => a + (+e.qtd || 0), 0);
const enviadoDoClan = id => DB.envios.filter(e => id === '*' || e.clanId === id).reduce((a, e) => a + (+e.qtd || 0), 0);
function famaPedido() {
  const sel = Object.entries(famaSel()).map(([id, q]) => ({ m: DB.membros.find(x => x.id === id), q: +q || 0 })).filter(x => x.m);
  const porCla = {}; sel.forEach(x => { porCla[x.m.clanId] = (porCla[x.m.clanId] || 0) + x.q; });
  const semEstoque = DB.clans.filter(c => (porCla[c.id] || 0) > (+c.fama || 0));
  return { sel, porCla, semEstoque, total: sel.reduce((a, x) => a + x.q, 0), semValor: sel.filter(x => !x.q).length };
}
function famaResumoHtml() {
  const p = famaPedido();
  if (!p.sel.length) return `<div class="fama-resumo" id="famaResumo"><span class="muted">Marque na lista quem vai receber (pode ser você mesmo) e escreva quanto enviar para cada um.</span></div>`;
  const avisos = [
    ...p.semEstoque.map(c => `<span class="fr-err">⚠️ ${esc(c.nome)}: estoque ${fmt(c.fama)}, selecionado ${fmt(p.porCla[c.id])}</span>`),
    ...(p.semValor ? [`<span class="fr-warn">${p.semValor} ${p.semValor > 1 ? 'membros marcados' : 'membro marcado'} sem valor</span>`] : [])];
  const ok = p.total > 0 && !p.semEstoque.length && !p.semValor;
  return `<div class="fama-resumo on" id="famaResumo">
    <span><b>${p.sel.length}</b> ${p.sel.length > 1 ? 'membros' : 'membro'} · total <b class="send">${fmt(p.total)}</b> de fama</span>
    ${avisos.join('')}
    <span class="fr-btns"><button class="btn sm" id="famaLimpar">Limpar</button><button class="btn sm gold" id="famaEnviar" ${ok ? '' : 'disabled'}>Registrar envio</button></span></div>`;
}
// tela de Fama: fica dentro do Admin (membro não vê)
function famaTela() {
  const c = ctxClan(), todos = c.id === '*';
  const clas = todos ? DB.clans : [c];
  const q = norm(ui.famaBusca), S = famaSel(), mst = isMaster();
  const linhas = planoFama(c).linhas
    .filter(l => !q || norm(l.m.nome).includes(q))
    .sort((a, b) => (b.m.id in S) - (a.m.id in S) || (b.falta > 0) - (a.falta > 0) || a.falta - b.falta || a.m.nome.localeCompare(b.m.nome));
  const todosMarcados = linhas.length && linhas.every(l => l.m.id in S);
  const aba = ui.famaHistAba === 'prod' ? 'prod' : 'envios';
  // filtro do histórico: período + busca (membro ou quem lançou)
  const per = ui.famaPer || 'tudo', hb = norm(ui.famaHistBusca || '');
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const DIA = 864e5, hoje = d0.getTime();
  const diaSel = ui.famaDia ? new Date(ui.famaDia + 'T00:00:00').getTime() : hoje;
  const faixa = { hoje: [hoje, hoje + DIA], ontem: [hoje - DIA, hoje], '7': [hoje - 6 * DIA, hoje + DIA], mes: [new Date(d0.getFullYear(), d0.getMonth(), 1).getTime(), hoje + DIA], dia: [diaSel, diaSel + DIA] }[per];
  const hist = (aba === 'prod' ? DB.producao : DB.envios).filter(e => (todos || e.clanId === c.id)
    && (!faixa || (e.data >= faixa[0] && e.data < faixa[1]))
    && (!hb || norm((DB.membros.find(m => m.id === e.membroId)?.nome || e.nome || '') + ' ' + (e.por || '')).includes(hb))).slice().reverse();
  const somaHist = hist.reduce((a, e) => a + (aba === 'prod' && e.tipo === 'ajuste' ? 0 : +e.qtd || 0), 0);
  const nAj = aba === 'prod' ? hist.filter(e => e.tipo === 'ajuste').length : 0;
  const pers = [['hoje', 'Hoje'], ['ontem', 'Ontem'], ['7', '7 dias'], ['mes', 'Este mês'], ['tudo', 'Tudo'], ['dia', 'Escolher dia']];
  const histShow = ui.famaHistTudo ? hist : hist.slice(0, 15);
  const nE = DB.envios.filter(e => todos || e.clanId === c.id).length, nP = DB.producao.filter(e => todos || e.clanId === c.id).length;
  const dt = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  const del = (tipo, id) => mst ? `<td class="n"><button class="btn sm red" data-${tipo}="${id}" title="Apagar e desfazer" aria-label="Apagar este registro">✕</button></td>` : '';
  const histRows = aba === 'prod'
    ? histShow.map(e => `<tr><td>${dt(e.data)}</td>${todos ? `<td>${clanPill(clanById(e.clanId))}</td>` : ''}<td>${e.tipo === 'ajuste' ? `<span class="muted">Total corrigido: ${fmt(e.antes)} → ${fmt(e.depois)}</span>` : 'Fama produzida'}</td><td class="n ${e.qtd < 0 ? 'neg' : 'send'}">${e.qtd > 0 ? '+' : ''}${fmt(e.qtd)}</td><td class="muted">${esc(e.por || '')}</td>${del('delprod', e.id)}</tr>`).join('')
    : histShow.map(e => `<tr><td>${dt(e.data)}</td>${todos ? `<td>${clanPill(clanById(e.clanId))}</td>` : ''}<td>${esc(DB.membros.find(m => m.id === e.membroId)?.nome || e.nome || '—')}</td><td class="n send">${fmt(e.qtd)}</td><td class="muted">${esc(e.por || '')}</td>${del('delenvio', e.id)}</tr>`).join('');
  const cols = 4 + (todos ? 1 : 0) + (mst ? 1 : 0);
  return `<div class="bar filtro-bar">${filtroBar()}</div>
    <p class="sub">O clã produz fama aos poucos: lance cada produção e ela soma no estoque. Depois escolha quem recebe e quanto. Cada membro informa a própria fama em <b>Minha conta</b>.</p>

    <h2 class="h-sec">1 · Estoque e produção</h2>
    <div class="fama-cards">${clas.map(x => `<article class="card fama-card" style="--c:${esc(x.cor)}">
      <div class="clan-head">${emblem(x)}<div><div class="clan-tag">Clã ${esc(x.tag)}</div><div class="clan-name">${esc(x.nome)}</div></div></div>
      <div class="fc-est"><span>Estoque disponível</span><b>${fmt(x.fama)}</b></div>
      <form class="fc-add" data-prod="${x.id}"><input class="inp" name="qtd" type="text" inputmode="numeric" autocomplete="off" placeholder="Fama produzida" aria-label="Fama produzida pelo ${esc(x.nome)}"><button class="btn sm gold">+ Somar</button></form>
      <div class="fc-row"><span>Produzido (lançado)</span><b>${fmt(produzidoDoClan(x.id))}</b></div>
      <div class="fc-row"><span>Já enviado</span><b class="send">${fmt(enviadoDoClan(x.id))}</b></div>
      <div class="fc-row"><span>Membros</span><b>${membrosDe(x.id).length}</b></div>
      <details class="fc-fix"><summary>Corrigir o total</summary>
        <form class="fc-add" data-total="${x.id}"><input class="inp" name="qtd" type="text" inputmode="numeric" autocomplete="off" value="${fmt(x.fama)}" aria-label="Novo total do estoque"><button class="btn sm">Salvar total</button></form>
      </details>
    </article>`).join('')}</div>
    <details class="fama-edit"><summary>Editar nome, sigla e cor dos clãs</summary>
      <div class="tbl-wrap"><table><thead><tr><th>Cor</th><th>Nome do clã</th><th>Sigla</th></tr></thead><tbody>
      ${DB.clans.map(x => `<tr><td><input type="color" data-ent="clans" data-id="${x.id}" data-f="cor" value="${esc(x.cor)}" aria-label="Cor"></td>
        <td style="min-width:220px">${fIn('clans', x.id, 'nome', x.nome)}</td><td>${fIn('clans', x.id, 'tag', x.tag, 'text', 'maxlength="4" style="width:70px"')}</td></tr>`).join('')}
      </tbody></table></div></details>

    <h2 class="h-sec">2 · Enviar fama para membro</h2>
    <div class="bar"><input class="inp search" id="famaBusca" placeholder="Buscar membro pelo nome…" value="${esc(ui.famaBusca)}">
      <label class="fama-mesmo">Enviar o mesmo valor a todos os marcados <input class="inp" id="famaValor" type="text" inputmode="numeric" autocomplete="off" placeholder="ex.: 5.000"></label>
      <button class="btn sm" id="famaAplicar">Usar este valor</button></div>
    ${famaResumoHtml()}
    <div class="tbl-wrap fama-lista"><table class="fama-tbl"><thead><tr><th><input type="checkbox" id="famaAll" ${todosMarcados ? 'checked' : ''} aria-label="Marcar todos da lista"></th>
      <th>Membro</th><th class="n">Fama informada</th><th>Próximo cargo</th><th class="n">Já recebeu</th><th class="n">Enviar agora</th></tr></thead><tbody>
    ${linhas.map(l => {
      const m = l.m, cg = cargoById(m.cargoId), on = m.id in S, rec = enviadoPara(m.id);
      return `<tr class="${on ? 'sel' : ''}"><td><input type="checkbox" data-famasel="${m.id}" ${on ? 'checked' : ''} aria-label="Marcar ${esc(m.nome)}"></td>
        <td><b>${esc(m.nome)}</b><div class="fm-sub">${cargoPill(cg)}${todos ? ` <small class="cla-mini">${clanPill(clanById(m.clanId))}</small>` : ''}</div></td>
        <td class="n"><b>${fmt(m.fama)}</b><div class="fm-sub">${m.famaEm ? 'em ' + new Date(m.famaEm).toLocaleDateString('pt-BR') : 'não informou'}</div></td>
        <td>${l.p ? `${cargoPill(l.p)}<div class="fm-sub">${l.falta ? 'faltam <b>' + fmt(l.falta) + '</b>' : '<span style="color:var(--ok)">pronto ✓</span>'}</div>` : `<span class="muted">${cg?.lideranca ? 'Liderança' : 'Cargo máximo'}</span>`}</td>
        <td class="n">${rec ? fmt(rec) : '<span class="muted">—</span>'}</td>
        <td class="n"><input class="inp fama-qtd" data-famaqtd="${m.id}" type="text" inputmode="numeric" autocomplete="off" value="${on && S[m.id] ? fmt(S[m.id]) : ''}" placeholder="0" aria-label="Quanto enviar para ${esc(m.nome)}"></td></tr>`;
    }).join('') || '<tr><td colspan="6" class="empty">Nenhum membro.</td></tr>'}
    </tbody></table></div>

    <h2 class="h-sec">3 · Histórico</h2>
    <div class="tabs fama-abas"><button class="${aba === 'envios' ? 'on' : ''}" data-famaaba="envios">Envios para membros (${nE})</button><button class="${aba === 'prod' ? 'on' : ''}" data-famaaba="prod">Produção do clã (${nP})</button></div>
    <div class="bar fama-hfiltro"><div class="tabs">${pers.map(([v, l]) => `<button class="${per === v ? 'on' : ''}" data-famaper="${v}">${l}</button>`).join('')}</div>
      ${per === 'dia' ? `<input class="inp" type="date" id="famaDia" value="${esc(ui.famaDia || new Date(hoje - d0.getTimezoneOffset() * 6e4).toISOString().slice(0, 10))}" aria-label="Dia">` : ''}
      <input class="inp search" id="famaHistBusca" placeholder="${aba === 'prod' ? 'Buscar quem lançou…' : 'Buscar nome…'}" value="${esc(ui.famaHistBusca || '')}"></div>
    <div class="fama-soma"><b>${hist.length}</b> ${aba === 'prod' ? (hist.length === 1 ? 'lançamento' : 'lançamentos') : (hist.length === 1 ? 'envio' : 'envios')} no período · ${aba === 'prod' ? 'fama produzida' : 'fama enviada'}: <b class="send">${aba === 'prod' ? '+' : ''}${fmt(somaHist)}</b>${nAj ? ` <span class="muted">(${nAj} ${nAj > 1 ? 'correções' : 'correção'} do total fora da soma)</span>` : ''}</div>
    ${mst ? '<p class="me-hint">✕ apaga o registro e desfaz o que ele fez no estoque e na fama do membro. Só o admin master vê.</p>' : ''}
    <div class="tbl-wrap"><table><thead><tr><th>Data</th>${todos ? '<th>Clã</th>' : ''}<th>${aba === 'prod' ? 'O quê' : 'Membro'}</th><th class="n">Fama</th><th>${aba === 'prod' ? 'Lançado por' : 'Enviado por'}</th>${mst ? '<th></th>' : ''}</tr></thead><tbody>
    ${histRows || `<tr><td colspan="${cols}" class="empty">${aba === 'prod' ? 'Nenhuma produção lançada' : 'Nenhum envio registrado'} ${per === 'tudo' && !hb ? 'ainda' : 'nesse filtro'}.</td></tr>`}
    </tbody></table></div>
    ${hist.length > 15 ? `<div style="text-align:center;margin-top:10px"><button class="btn" id="famaHist">${ui.famaHistTudo ? 'Mostrar só os últimos' : `Ver todos os ${hist.length}`}</button></div>` : ''}`;
};

// link antigo #/fama abre a aba Fama do Admin
pages.fama = () => { if (isAdmin()) { ui.admTab = 'fama'; location.hash = '#/admin'; return pages.admin(); } location.hash = '#/inicio'; return pages.inicio(); };

// mostra o link de convite para o master copiar e mandar ao membro
function mostrarLink(user, url) {
  const msg = `Fala ${user}! Crie sua senha do site da MAJESTOSO por este link (vale 7 dias e só funciona uma vez):\n${url}`;
  const bg = document.createElement('div'); bg.className = 'cf-bg';
  bg.innerHTML = `<div class="cf card" role="alertdialog" aria-modal="true" aria-labelledby="lkT"><p id="lkT">Link de <b>${esc(user)}</b>:</p>
    <input class="inp link-show" readonly value="${esc(url)}" aria-label="Link de convite">
    <p class="muted">Mande para ele. Ao abrir, o usuário já vem preenchido: ele cria a senha e já entra. Serve para o primeiro acesso e para trocar a senha.
    Vale <b>uma vez</b> e expira em <b>7 dias</b>; gerar outro link cancela este.</p>
    <div class="cf-btns"><button class="btn" data-pw="copiar">Copiar mensagem</button><button class="btn gold" data-pw="ok">Pronto</button></div></div>`;
  const fim = () => { bg.remove(); document.removeEventListener('keydown', tecla, true); };
  const tecla = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); fim(); } };
  bg.addEventListener('click', async ev => {
    ev.stopPropagation(); const b = ev.target.closest('[data-pw]');
    if (b?.dataset.pw === 'copiar') { try { await navigator.clipboard.writeText(msg); toast('Mensagem com o link copiada'); } catch (e) { bg.querySelector('.link-show').select(); toast('Não deu para copiar; selecione o link'); } }
    else if (b?.dataset.pw === 'ok') fim();
  });
  bg.querySelector('.link-show').addEventListener('focus', ev => ev.target.select());
  document.addEventListener('keydown', tecla, true);
  document.body.appendChild(bg); bg.querySelector('[data-pw="copiar"]').focus();
}
// página aberta pelo link de convite: #/convite/<token>
pages.convite = () => {
  const tok = route().slice('convite/'.length);
  if (!PRONTO) return '<div class="login-wrap"><div class="login"><img src="logo.svg" alt=""><h2>MAJESTOSO</h2><p class="muted">Carregando…</p></div></div>';
  if (ui.convite?.tok !== tok) {
    ui.convite = { tok, carregando: true };
    sb.rpc('ver_convite', { tok }).then(({ data }) => { ui.convite = { tok, user: data || null }; render(); }, () => { ui.convite = { tok, user: null }; render(); });
  }
  const c = ui.convite;
  if (c.carregando) return '<div class="login-wrap"><div class="login"><img src="logo.svg" alt=""><h2>MAJESTOSO</h2><p class="muted">Abrindo o link…</p></div></div>';
  if (!c.user) return `<div class="login-wrap"><div class="login"><img src="logo.svg" alt=""><h2>MAJESTOSO</h2>
    <p class="err">Esse link não vale mais: já foi usado ou passou de 7 dias.</p><p class="muted hint">Peça um link novo para a liderança.</p>
    <a class="btn gold" href="#/inicio">Ir para o login</a></div></div>`;
  return `<div class="login-wrap"><form class="login" id="conviteForm">
    <img src="logo.svg" alt=""><h2>MAJESTOSO</h2><div class="lk">Crie sua senha</div>
    <label for="cvUser">Usuário</label><input class="inp" id="cvUser" value="${esc(c.user)}" readonly autocomplete="username">
    <label for="cvPass">Nova senha</label><input class="inp" id="cvPass" name="nova" type="password" required minlength="6" autocomplete="new-password">
    <label for="cvPass2">Confirmar senha</label><input class="inp" id="cvPass2" name="nova2" type="password" required minlength="6" autocomplete="new-password">
    <button class="btn gold" type="submit">Criar senha e entrar</button>
    <p class="muted hint">Mínimo 6 caracteres. Guarde bem: para entrar depois é só usar o usuário <b>${esc(c.user)}</b> e essa senha.</p>
    <div class="err" id="cvErr" role="alert"></div></form></div>`;
};
pages.login = () => {
  if (!PRONTO) return '<div class="login-wrap"><div class="login"><img src="logo.svg" alt=""><h2>MAJESTOSO</h2><p class="muted">Carregando…</p></div></div>';
  const primeiro = PRIMEIRO;
  return `<div class="login-wrap"><form class="login" id="loginForm">
    ${sb ? '' : '<p class="err">Banco de dados não configurado (config.js).</p>'}
    <img src="logo.svg" alt="">
    <h2>MAJESTOSO</h2>
    <div class="lk">Acesso restrito · Dino Storm</div>
    ${primeiro ? '<p class="muted hint" style="margin:0 0 4px">Primeiro acesso: crie a conta do administrador principal.</p>' : ''}
    <label for="lgUser">Usuário</label><input class="inp" id="lgUser" autocomplete="username" required maxlength="40">
    <label for="lgPass">Senha</label><input class="inp" id="lgPass" type="password" autocomplete="${primeiro ? 'new-password' : 'current-password'}" required minlength="${primeiro ? 6 : 1}">
    ${primeiro ? '<label for="lgPass2">Confirmar senha</label><input class="inp" id="lgPass2" type="password" autocomplete="new-password" required minlength="6">' : ''}
    <button class="btn gold" type="submit">${primeiro ? 'Criar e entrar' : 'Entrar'}</button>
    ${primeiro ? '' : '<p class="muted hint">Sem conta? Peça para a liderança do seu clã.</p>'}
    <div class="err" id="lgErr" role="alert"></div>
  </form></div>`;
};

/* ---------- admin ---------- */
pages.admin = () => {
  if (!isAdmin()) { location.hash = '#/inicio'; return pages.inicio(); }
  const np = DB.pedidos.filter(p => p.status === 'pendente').length;
  const tabs = [['membros', 'Membros & pontos'], ['fama', 'Fama'], ['avisos', 'Avisos'], ['pedidos', `Pedidos${np ? ` <span class="tab-n">${np}</span>` : ''}`], ...(isMaster() ? [['contas', 'Contas de acesso']] : []), ['cargos', 'Cargos'], ['dados', 'Backup']];
  return `<div class="adm-head"><div><h1 class="h-page">Área do Admin</h1><p class="sub" style="margin:0">Logado como <b>${esc(sess().user)}</b>. Alterações são salvas automaticamente.</p></div></div>
    <div class="bar"><div class="tabs">${tabs.map(([v, l]) => `<button data-admtab="${v}" class="${ui.admTab === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="adm ${['membros', 'contas', 'fama', 'avisos'].includes(ui.admTab) ? '' : 'compact'}">${(admin[ui.admTab] && (ui.admTab !== 'contas' || isMaster()) ? admin[ui.admTab] : admin.membros)()}</div>`;
};

const cargoOpts = sel => DB.cargos.slice().sort((a, b) => a.ordem - b.ordem).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.icone || '')} ${esc(c.nome)}</option>`).join('');
const clanOpts = sel => DB.clans.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
const fIn = (ent, id, f, v, type = 'text', extra = '') => `<input class="inp" data-ent="${ent}" data-id="${id}" data-f="${f}" type="${type === 'number' ? 'text' : type}" value="${type === 'number' ? fmt(v) : esc(v)}" ${type === 'number' ? 'data-num="1" inputmode="numeric" autocomplete="off"' : ''} ${extra}>`;

/* gabinetes coletados no jogo (gabinetes.js fica só no computador: o quadro aparece só no localhost) */
function gabColeta() {
  const L = window.GAB_COLETA; if (!Array.isArray(L)) return null;
  const porNick = new Map(DB.membros.map(m => [norm(m.nome), m]));
  const mud = [], fora = [];
  L.forEach(x => {
    const m = porNick.get(norm(x.nome));
    if (!m) fora.push(x);
    else if ((m.gabinete || '') !== x.gab) mud.push({ m, de: m.gabinete || '', para: x.gab });
  });
  return { mud, fora, total: L.length };
}
function gabColetaBox() {
  const g = gabColeta(); if (!g) return '';
  const nome = s => s ? esc(s) : '<i>sem gabinete</i>';
  return `<div class="note"><b>Gabinetes coletados no jogo</b> (${g.total} membros dos 3 clãs): <b>${g.mud.length}</b> mudança(s) no site, <b>${g.fora.length}</b> nick(s) não encontrado(s).
    ${g.mud.length ? `<details><summary>Ver mudanças</summary><ul>${g.mud.map(x => `<li><b>${esc(x.m.nome)}</b> (${esc(clanById(x.m.clanId)?.nome || '?')}): ${nome(x.de)} → ${nome(x.para)}</li>`).join('')}</ul></details>` : ''}
    ${g.fora.length ? `<details><summary>Nicks da coleta que não estão no site</summary><ul>${g.fora.map(x => `<li>${esc(x.nome)} (${esc(x.cla)}): ${nome(x.gab)}</li>`).join('')}</ul></details>` : ''}
    ${g.mud.length ? `<p><button class="btn gold" data-gabcoleta="1">Aplicar ${g.mud.length} gabinete(s)</button></p>` : ''}</div>`;
}

const admin = {
  avisos: () => avisosTela(),
  fama: () => famaTela(),
  membros() {
    const q = norm(ui.admBusca), fc = filtro();
    const ms = DB.membros.filter(m => (fc === '*' || m.clanId === fc) && (!q || norm(m.nome).includes(q)))
      .sort((a, b) => (cargoById(a.cargoId)?.ordem ?? 99) - (cargoById(b.cargoId)?.ordem ?? 99) || a.nome.localeCompare(b.nome));
    return `<form class="form-row" id="addMembro">
      <label>Nick<input class="inp" name="nome" required maxlength="40"></label>
      <label>Clã<select class="sel" name="clanId">${clanOpts(fc === '*' ? DB.clans[0]?.id : fc)}</select></label>
      <label>Cargo<select class="sel" name="cargoId">${cargoOpts('memb')}</select></label>
      <label>Level<input class="inp" name="level" type="number" min="0" max="99" value="1" style="width:80px"></label>
      <button class="btn gold">+ Adicionar membro</button></form>
    ${gabColetaBox()}
    <div class="bar filtro-bar">${filtroBar()}</div>
    <div class="bar"><input class="inp search" id="admBusca" placeholder="Buscar nick…" value="${esc(ui.admBusca)}"><span class="muted">${ms.length} membros</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>Nick</th><th>Clã</th><th>Cargo</th><th>Gabinete</th><th class="n">Level</th><th class="n" style="color:var(--atk)">Ataque</th><th class="n" style="color:var(--def)">Defesa</th><th class="n" style="color:var(--cfl)">Conflito</th><th class="n">Fama</th><th></th></tr></thead><tbody>
    ${ms.map(m => `<tr>
      <td style="min-width:170px">${fIn('membros', m.id, 'nome', m.nome)}</td>
      <td><select class="sel" data-ent="membros" data-id="${m.id}" data-f="clanId">${clanOpts(m.clanId)}</select></td>
      <td><select class="sel" data-ent="membros" data-id="${m.id}" data-f="cargoId">${cargoOpts(m.cargoId)}</select></td>
      <td><span class="gab-edit">${gabOf(m.gabinete) ? gabIcon(gabOf(m.gabinete)) : ''}<select class="sel" data-ent="membros" data-id="${m.id}" data-f="gabinete">${gabOpts(m.gabinete)}</select></span></td>
      <td>${fIn('membros', m.id, 'level', m.level, 'number', 'style="width:70px"')}</td>
      <td>${fIn('membros', m.id, 'ataque', m.ataque, 'number')}</td>
      <td>${fIn('membros', m.id, 'defesa', m.defesa, 'number')}</td>
      <td>${fIn('membros', m.id, 'conflito', m.conflito, 'number')}</td>
      <td>${fIn('membros', m.id, 'fama', m.fama, 'number')}</td>
      <td><button class="btn sm red" data-del="membros" data-id="${m.id}" title="Remover">✕</button></td></tr>`).join('') || '<tr><td colspan="10" class="empty">Nenhum membro.</td></tr>'}
    </tbody></table></div>`;
  },
  pedidos() {
    const ps = DB.pedidos.slice().sort((a, b) => (a.status === 'pendente' ? 0 : 1) - (b.status === 'pendente' ? 0 : 1) || b.criado - a.criado);
    const sit = p => p.status === 'pendente' ? '<span class="pill">⏳ Pendente</span>'
      : `<span class="pill ${p.status === 'aprovado' ? 'ok' : 'lead'}">${p.status === 'aprovado' ? '✓ Aprovado' : '✕ Recusado'}</span> <small class="muted">por ${esc(p.decididoPor || '—')}</small>`;
    return `<div class="note">Pedidos de <b>troca de nick</b> feitos pelos membros em <b>Minha conta</b>. Ao aprovar, o nick muda no site na hora. Fama e gabinete o membro muda sozinho, sem aprovação.</div>
    <div class="tbl-wrap"><table><thead><tr><th>Data</th><th>Clã</th><th>Nick atual</th><th>Novo nick</th><th>Pedido por</th><th>Situação</th><th></th></tr></thead><tbody>
    ${ps.map(p => `<tr><td>${new Date(p.criado).toLocaleString('pt-BR')}</td><td>${clanPill(clanById(p.clanId))}</td><td>${esc(p.de)}</td><td><b>${esc(p.para)}</b></td><td class="muted">${esc(p.por)}</td><td>${sit(p)}</td>
      <td style="text-align:right;white-space:nowrap">${p.status === 'pendente' ? `<button class="btn sm gold" data-aprovar="${p.id}">Aprovar</button> <button class="btn sm red" data-recusar="${p.id}">Recusar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Nenhum pedido.</td></tr>'}
    </tbody></table></div>`;
  },
  cargos() {
    const cs = DB.cargos.slice().sort((a, b) => a.ordem - b.ordem);
    return `<div class="note"><b>Liderança</b> marca os cargos que aparecem na página de Liderança (não sobem por fama). Os demais formam a escada de promoção, em ordem de <b>fama necessária</b>.</div>
    <form class="form-row" id="addCargo"><label>Nome<input class="inp" name="nome" required maxlength="30"></label>
      <label>Ícone<input class="inp" name="icone" maxlength="4" style="width:70px" value="⭐"></label>
      <label>Fama necessária<input class="inp" name="fama" type="text" inputmode="numeric" autocomplete="off" value="0"></label>
      <label class="chk" style="flex-direction:row;align-self:center"><input type="checkbox" name="lideranca"> Liderança</label>
      <button class="btn gold">+ Adicionar cargo</button></form>
    <div class="tbl-wrap"><table><thead><tr><th class="n">Ordem</th><th>Ícone</th><th>Cargo</th><th class="n">Fama necessária</th><th>Liderança</th><th class="n">Membros</th><th></th></tr></thead><tbody>
    ${cs.map(c => `<tr><td>${fIn('cargos', c.id, 'ordem', c.ordem, 'number', 'style="width:70px"')}</td><td>${fIn('cargos', c.id, 'icone', c.icone || '', 'text', 'maxlength="4" style="width:60px"')}</td>
      <td style="min-width:180px">${fIn('cargos', c.id, 'nome', c.nome)}</td><td>${fIn('cargos', c.id, 'fama', c.fama, 'number', 'style="width:130px"')}</td>
      <td><input type="checkbox" data-ent="cargos" data-id="${c.id}" data-f="lideranca" ${c.lideranca ? 'checked' : ''} aria-label="Liderança"></td>
      <td class="n">${DB.membros.filter(m => m.cargoId === c.id).length}</td>
      <td><button class="btn sm red" data-del="cargos" data-id="${c.id}" title="Remover">✕</button></td></tr>`).join('')}
    </tbody></table></div>`;
  },
  contas() {
    const me = sess().user;
    const ord = Object.keys(NIVEIS);
    const contas = DB.admins.slice().sort((a, b) => ord.indexOf(nivel(a)) - ord.indexOf(nivel(b)) || a.user.localeCompare(b.user));
    const comConta = new Set(DB.admins.map(a => a.membroId).filter(Boolean));
    const faltam = DB.membros.filter(m => !comConta.has(m.id)).length;
    const semSenha = contas.filter(a => !a.senhaOk).length;
    return `<div class="note">Cada membro tem uma conta e o <b>usuário é o nick</b> dele. São <b>dois cargos diferentes</b>: o <b>🔐 Cargo no site</b> define o que a pessoa pode fazer aqui (<b>Admin master</b>: só você, vê esta tela · <b>Admin</b>: vê e edita tudo, inclusive a fama · <b>Staff</b> e <b>Membro</b>: veem só o próprio clã). O <b>🎮 Cargo no jogo</b> é só o cargo do personagem no clã (Líder, Vice…) e aparece no ranking e na liderança.
      Contas marcadas <b>⏳ sem senha</b> ainda não podem entrar: clique em <b>🎲 Gerar senha</b> e mande a senha para o membro.
      Não existe "esqueci a senha": se alguém esquecer, gere outra aqui.</div>
    <div class="busca-contas">
      <input class="inp" id="buscaConta" type="search" value="${esc(ui.contaBusca)}" placeholder="🔍 Buscar membro: nick, personagem ou clã…" aria-label="Buscar membro" autocomplete="off">
      <select class="sel" id="filtroConta" aria-label="Filtrar contas"><option value="">Todas</option>${[['sem', '⏳ Sem senha'], ...Object.entries(NIVEIS)].map(([v, l]) => `<option value="${v}" ${ui.contaFiltro === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="muted" id="contaN"></span></div>
    <div class="bar">${faltam ? `<button class="btn gold" id="criarTodas">+ Criar contas para os ${faltam} membros sem conta</button>` : '<span class="muted">Todos os membros já têm conta.</span>'}
      <span class="muted">${contas.length} contas · ${semSenha} sem senha</span></div>
    <form class="form-row" id="addConta"><label>Usuário (nick)<input class="inp" name="user" required maxlength="40" autocomplete="off"></label>
      <label>Senha (vazio = gerar depois)<input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password"></label>
      <label>Cargo no site<select class="sel" name="papel"><option value="membro">👤 Membro</option><option value="staff">🛡️ Staff</option><option value="admin">👑 Admin</option></select></label>
      <label>Clã (para membro)<select class="sel" name="clanId">${clanOpts(filtro())}</select></label>
      <label>Personagem<select class="sel" name="membroId">${membroOpts('')}</select></label>
      <button class="btn gold">+ Criar conta</button></form>
    <div class="tbl-wrap"><table id="tblContas"><thead><tr><th>Usuário</th><th class="th-site">🔐 Cargo no site</th><th>Clã</th><th>Personagem</th><th>🎮 Cargo no jogo</th><th>Senha</th><th></th></tr></thead><tbody>
    ${contas.map(a => `<tr data-busca="${esc([a.user, DB.membros.find(m => m.id === a.membroId)?.nome, clanById(a.clanId)?.nome].map(norm).join(' '))}" data-filtro="${nivel(a)}${a.senhaOk ? '' : ' sem'}"><td><b>${esc(a.user)}</b> ${a.user === me ? '<span class="pill">você</span>' : ''}${a.senhaOk ? '' : ' <span class="pill warn">⏳ sem senha</span>'}</td>
      <td>${a.id === UID ? `<span class="pill lead">${NIVEIS[nivel(a)]}</span>` : `<select class="sel" data-papel="${a.id}" aria-label="Cargo no site de ${esc(a.user)}">${Object.entries(NIVEIS).map(([v, l]) => `<option value="${v}" ${v === nivel(a) ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</td>
      <td>${papel(a) === 'admin' ? '<span class="muted">todos</span>' : clanPill(clanById(a.clanId))}</td>
      <td><select class="sel" data-ligar="${a.id}" aria-label="Personagem de ${esc(a.user)}">${membroOpts(a.membroId)}</select></td>
      <td>${(m => m ? `<select class="sel" data-cargo="${m.id}" aria-label="Cargo de ${esc(m.nome)} no jogo">${cargoOpts(m.cargoId)}</select>` : '<span class="muted">ligue um personagem</span>')(DB.membros.find(m => m.id === a.membroId))}</td>
      <td><form class="pw-form" data-novasenha="${a.id}">${a.id !== UID ? `<button class="btn sm gold" type="button" data-gerar="${a.id}">🎲 Gerar senha</button>` : ''}<input class="inp" name="pw" type="password" minlength="6" required placeholder="ou digite uma" autocomplete="new-password"><button class="btn sm">Trocar</button></form></td>
      <td style="text-align:right">${a.user !== me ? `<span class="row-acts"><button class="btn sm gold" data-link="${a.id}" title="Link para ${esc(a.user)} criar a senha e entrar">🔗 Criar link</button><button class="btn sm red" data-deladmin="${a.id}">Remover</button></span>` : ''}</td></tr>`).join('')}
    </tbody></table></div>`;
  },
  dados() {
    return `<div class="note warn">Os dados ficam no <b>banco de dados</b> (Supabase) e todo mundo vê a mesma coisa. Mesmo assim, faça um backup de vez em quando.</div>
    <div class="bar"><button class="btn gold" id="exportar">⬇ Exportar backup (.json)</button>
      <label class="btn">⬆ Importar backup<input type="file" id="importar" accept="application/json,.json" hidden></label>
      <button class="btn red" id="zerarPontos">Zerar pontos de batalha</button></div>
    <p class="muted">Última alteração: ${new Date(DB.atualizado).toLocaleString('pt-BR')}</p>`;
  },
};

/* ---------- avisos: Guerra, Eventos, Cybers ---------- */
const TIPOS = {
  guerra: { nome: 'Guerra', ic: '⚔️', cor: '#ff4d3a' },
  evento: { nome: 'Eventos', ic: '🎉', cor: '#d4a640' },
  cyber: { nome: 'Cybers', ic: '🤖', cor: '#36d2ff' },
};
if (!Array.isArray(DB.avisos)) DB.avisos = [];

/* ---------- minha conta / meu personagem ---------- */
if (!Array.isArray(DB.pedidos)) DB.pedidos = [];
// liga cada conta ao personagem de mesmo nick, se ainda não estiver ligada
DB.admins.forEach(a => {
  if (a.membroId && DB.membros.some(m => m.id === a.membroId)) return;
  const m = DB.membros.find(x => norm(x.nome) === norm(a.user) && (papel(a) === 'admin' || x.clanId === a.clanId));
  if (m) a.membroId = m.id;
});
function filtrarContas() {
  const q = norm(ui.contaBusca), f = ui.contaFiltro, rows = [...document.querySelectorAll('#tblContas tbody tr')];
  let n = 0;
  rows.forEach(tr => { tr.hidden = (!!q && !tr.dataset.busca.includes(q)) || (!!f && !tr.dataset.filtro.split(' ').includes(f)); if (!tr.hidden) n++; });
  const el = document.getElementById('contaN'); if (el) el.textContent = q || f ? `${n} de ${rows.length}` : `${rows.length} contas`;
}
const minhaConta = () => DB.admins.find(a => a.id === UID);
const meuPersonagem = () => { const a = minhaConta(); return a && DB.membros.find(m => m.id === a.membroId); };
const membroOpts = sel => '<option value="">— nenhum —</option>' + DB.clans.map(c => `<optgroup label="${esc(c.nome)}">${membrosDe(c.id).slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</optgroup>`).join('');

pages.conta = () => {
  const a = minhaConta(), m = meuPersonagem();
  const c = m && clanById(m.clanId);
  const ped = m && DB.pedidos.find(p => p.membroId === m.id && p.status === 'pendente');
  const ult = m && DB.pedidos.filter(p => p.membroId === m.id && p.status !== 'pendente').sort((x, y) => y.decidido - x.decidido)[0];
  return `<h1 class="h-page">Minha conta</h1>
    <p class="sub">Logado como <b>${esc(a.user)}</b> · ${papel(a) === 'admin' ? '👑 Admin' : '🦖 Membro'}</p>
    <div class="two">
      <section class="card">
        <h3 class="h-card">Meu personagem</h3>
        ${m ? `<div class="clan-head me-head" style="--c:${esc(c.cor)}">${emblem(c)}<div><div class="clan-name">${esc(m.nome)}</div>
            <div class="me-sub">${esc(c.nome)} · Lv ${m.level || '—'} · ${cargoPill(cargoById(m.cargoId))} ${gabPill(m.gabinete)}</div></div></div>
          <form class="me-row" id="meNick"><label>Nick<input class="inp" name="nick" maxlength="40" required value="${esc(ped ? ped.para : m.nome)}"></label><button class="btn gold">Pedir troca</button></form>
          <p class="me-hint">${ped ? `⏳ Aguardando aprovação: <b>${esc(ped.de)}</b> → <b>${esc(ped.para)}</b>`
            : ult ? (ult.status === 'aprovado' ? `✅ Troca para <b>${esc(ult.para)}</b> aprovada por ${esc(ult.decididoPor)}.` : `❌ Troca para <b>${esc(ult.para)}</b> recusada por ${esc(ult.decididoPor)}.`)
            : 'Troca de nick vai para aprovação dos admins.'}</p>
          <form class="me-row" id="meFama"><label>Minha fama atual<input class="inp" name="fama" type="text" inputmode="numeric" autocomplete="off" value="${fmt(m.fama)}"></label><button class="btn gold">Salvar</button></form>
          <p class="me-hint">Muda na hora. Só você e os admins veem sua fama.</p>
          <form class="me-row" id="meGab"><label>Cargo na prefeitura (gabinete)<select class="sel" name="gabinete">${gabOpts(m.gabinete)}</select></label><button class="btn gold">Salvar</button></form>
          <p class="me-hint">Muda na hora.</p>`
        : `<p class="muted">Sua conta ainda não está ligada a um personagem. Peça para um admin ligar em <b>Admin › Contas de acesso</b>.</p>`}
      </section>
      <section class="card">
        <h3 class="h-card">Trocar senha</h3>
        <form id="meSenha" class="me-col">
          <label>Senha atual<input class="inp" name="atual" type="password" required autocomplete="current-password"></label>
          <label>Nova senha (mín. 6)<input class="inp" name="nova" type="password" required minlength="6" autocomplete="new-password"></label>
          <label>Confirmar nova senha<input class="inp" name="nova2" type="password" required minlength="6" autocomplete="new-password"></label>
          <button class="btn gold">Trocar senha</button>
          <div class="err" id="meErr" role="alert"></div>
        </form>
      </section>
      <section class="card" id="appCard">${cardApp()}</section>
      <section class="card">${cardDados(a)}</section>
    </div>`;
};
// admin vê todos; membro vê os gerais (todos os clãs) e os do próprio clã
const meusAvisos = () => (DB.avisos || []).filter(a => a.clanId === '*' || podeVer(a.clanId)).sort((a, b) => b.criado - a.criado);
const lidosKey = () => 'majestoso:lidos:' + (sess()?.user || '').toLowerCase();
function lidos() { try { return new Set(JSON.parse(localStorage.getItem(lidosKey()) || '[]')); } catch (e) { return new Set(); } }
function marcarLidos(ids) { const s = lidos(); ids.forEach(i => s.add(i)); try { localStorage.setItem(lidosKey(), JSON.stringify([...s])); } catch (e) {} }
function minhasNotifs() {
  const me = meuPersonagem(), out = [];
  meusAvisos().forEach(a => { const t = TIPOS[a.tipo] || TIPOS.evento; out.push({ id: a.id, em: a.criado, ic: t.ic, tipo: t.nome, titulo: a.titulo, texto: a.texto, extra: a.quando ? '🕒 ' + quando(a.quando) : '', por: a.por }); });
  (DB.eventos || []).filter(e => e.clanId === '*' || podeVer(e.clanId)).forEach(e => out.push({ id: 'ev:' + e.id, em: e.criado, ic: '📅', tipo: 'Calendário', titulo: 'Novo evento: ' + e.titulo, texto: e.texto, extra: '🕒 ' + (e.diaInteiro ? new Date(e.inicio).toLocaleDateString('pt-BR') + ' (dia todo)' : quando(e.inicio)), por: e.por, href: '#/calendario' }));
  if (me) {
    (DB.envios || []).filter(e => e.membroId === me.id).forEach(e => out.push({ id: 'fm:' + e.id, em: e.data, ic: '⭐', tipo: 'Fama', titulo: 'Você recebeu ' + fmt(e.qtd) + ' de fama', texto: '', extra: '', por: e.por, href: '#/conta' }));
    (DB.pedidos || []).filter(p => p.membroId === me.id && p.status !== 'pendente').forEach(p => out.push({ id: 'pd:' + p.id + ':' + p.status, em: p.decidido, ic: p.status === 'aprovado' ? '✅' : '❌', tipo: 'Nick', titulo: 'Troca de nick ' + (p.status === 'aprovado' ? 'aprovada' : 'recusada'), texto: p.de + ' → ' + p.para, extra: '', por: p.decididoPor, href: '#/conta' }));
  }
  return out.filter(n => n.em).sort((a, b) => b.em - a.em).slice(0, 60);
}
// só conta como nova o que chegou nos últimos 14 dias (evita uma enxurrada de coisas antigas)
const naoLidos = () => { const l = lidos(), lim = Date.now() - 14 * 864e5; return minhasNotifs().filter(n => !l.has(n.id) && n.em > lim); };
function sinoPainel(abrir) {
  const p = $('#sinoPainel'), b = $('#bell');
  if (!abrir) { p.hidden = true; b.setAttribute('aria-expanded', 'false'); return; }
  const novos = new Set(naoLidos().map(n => n.id)), lista = minhasNotifs();
  p.innerHTML = `<div class="sino-top"><b>Notificações</b>${novos.size ? `<span class="sino-qt">${novos.size} ${novos.size > 1 ? 'novas' : 'nova'}</span>` : ''}<button class="sino-x" data-sino="0" aria-label="Fechar">✕</button></div>
    <div class="sino-lista">${lista.map(n => `<${n.href ? `a href="${n.href}"` : 'div'} class="sino-it ${novos.has(n.id) ? 'novo' : ''}">
      <span class="sino-ic">${n.ic}</span><span class="sino-tx"><small>${esc(n.tipo)} · ${new Date(n.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small>
      <b>${esc(n.titulo)}</b>${n.texto ? `<span>${esc(n.texto)}</span>` : ''}${n.extra || n.por ? `<small>${esc(n.extra)}${n.extra && n.por ? ' · ' : ''}${n.por ? 'por ' + esc(n.por) : ''}</small>` : ''}</span>
    </${n.href ? 'a' : 'div'}>`).join('') || '<p class="sino-vazio">Nenhuma notificação ainda.</p>'}</div>`;
  p.hidden = false; b.setAttribute('aria-expanded', 'true');
  marcarLidos(lista.map(n => n.id));
  $('#bellN').hidden = true;
}
const quando = ts => new Date(ts).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function avisoCard(a, novo) {
  const t = TIPOS[a.tipo] || TIPOS.evento;
  const passou = a.quando && a.quando < Date.now() - 3 * 3600e3;
  const alvo = a.clanId === '*' ? 'Todos os clãs' : (clanById(a.clanId)?.nome || '—');
  return `<article class="aviso ${novo ? 'novo' : ''} ${passou ? 'passou' : ''}" style="--t:${t.cor}">
    <div class="aviso-ic">${t.ic}</div>
    <div class="aviso-body">
      <div class="aviso-top"><span class="aviso-tipo">${t.nome}</span>${novo ? '<span class="aviso-novo">Novo</span>' : ''}${passou ? '<span class="muted">encerrado</span>' : ''}</div>
      <h3>${esc(a.titulo)}</h3>
      ${a.texto ? `<p>${esc(a.texto).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="aviso-meta">${a.quando ? `<span>🕒 <b>${quando(a.quando)}</b></span>` : ''}<span>🎯 ${esc(alvo)}</span><span class="muted">por ${esc(a.por || '—')} · ${new Date(a.criado).toLocaleDateString('pt-BR')}</span></div>
    </div>
    ${isAdmin() ? `<button class="btn sm red" data-delaviso="${a.id}" title="Remover aviso">✕</button>` : ''}
  </article>`;
}

function avisosTela() {
  const l = lidos();
  const todos = meusAvisos();
  const lista = ui.avTipo === '*' ? todos : todos.filter(a => a.tipo === ui.avTipo);
  const cont = k => todos.filter(a => k === '*' || a.tipo === k).length;
  const filtros = [['*', 'Todos', '🔔'], ...Object.entries(TIPOS).map(([k, t]) => [k, t.nome, t.ic])];
  const pad = new Date(Date.now() + 864e5); pad.setMinutes(0, 0, 0);
  const local = new Date(pad - pad.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  return `<p class="sub">Publique avisos de guerra, eventos e cybers.</p>
    <div class="note">📲 <b>Os membros receberão estes avisos como notificação no celular</b> (quem ativou as notificações em Minha conta) e também no sino 🔔 do site. Se escolher um clã em <b>Para</b>, só os membros daquele clã recebem.</div>
    ${guerraCard()}
    ${isAdmin() ? `<form class="card aviso-form" id="addAviso">
      <h3 class="h-card">Novo aviso</h3>
      <div class="form-row" style="margin:0">
        <label>Tipo<select class="sel" name="tipo">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t.ic} ${t.nome}</option>`).join('')}</select></label>
        <label>Para<select class="sel" name="clanId"><option value="*">Todos os clãs</option>${clanOpts('')}</select></label>
        <label>Data e hora (opcional)<input class="inp" type="datetime-local" name="quando" value="${local}"></label>
      </div>
      <label class="full">Título<input class="inp" name="titulo" required maxlength="80" placeholder="Ex.: Guerra contra o clã X — todos online!"></label>
      <label class="full">Mensagem<textarea class="inp" name="texto" rows="3" maxlength="600" placeholder="Detalhes, estratégia, onde se reunir…"></textarea></label>
      <button class="btn gold">📣 Publicar e notificar os membros</button>
    </form>` : ''}
    <div class="bar"><div class="tabs">${filtros.map(([k, n, ic]) => `<button data-avtipo="${k}" class="${ui.avTipo === k ? 'on' : ''}">${ic} ${n} <small>${cont(k)}</small></button>`).join('')}</div>
      ${isAdmin() && lista.length > 1 ? `<button class="btn sm red" style="margin-left:auto" data-limpaavisos="${ui.avTipo}">🗑️ Apagar ${ui.avTipo === '*' ? 'todos' : 'todos de ' + TIPOS[ui.avTipo].nome} (${lista.length})</button>` : ''}</div>
    <div class="avisos">${lista.map(a => avisoCard(a, !l.has(a.id))).join('') || '<div class="note">Nenhum aviso por aqui ainda.</div>'}</div>`;
}
// endereço antigo (e o link das notificações no celular): admin vai pro Admin › Avisos, membro abre o sino
pages.avisos = () => { if (isAdmin()) { ui.admTab = 'avisos'; location.hash = '#/admin'; return pages.admin(); } ui.abrirSino = true; location.hash = '#/inicio'; return pages.inicio(); };

/* ---------- calendário de eventos ---------- */
if (!Array.isArray(DB.eventos)) DB.eventos = [];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const p2 = n => String(n).padStart(2, '0');
const diaKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const meusEventos = () => DB.eventos.filter(e => e.clanId === '*' || podeVer(e.clanId)).sort((a, b) => a.inicio - b.inicio);
const proximosEventos = () => { const h = new Date(); h.setHours(0, 0, 0, 0); return meusEventos().filter(e => e.inicio >= h.getTime()); };
function eventoItem(e) {
  const d = new Date(e.inicio);
  const alvo = e.clanId === '*' ? 'Todos os clãs' : (clanById(e.clanId)?.nome || '—');
  return `<article class="evento ${e.inicio < Date.now() - 6 * 3600e3 ? 'passou' : ''}">
    <div class="ev-data"><b>${p2(d.getDate())}</b><small>${MESES[d.getMonth()].slice(0, 3)}</small></div>
    <div class="ev-body"><h3>${esc(e.titulo)}</h3>
      <div class="aviso-meta"><span>🕒 <b>${e.diaInteiro ? 'Dia todo' : `${p2(d.getHours())}:${p2(d.getMinutes())}`}</b> · ${d.toLocaleDateString('pt-BR', { weekday: 'long' })}</span><span>🎯 ${esc(alvo)}</span></div>
      ${e.texto ? `<p>${esc(e.texto).replace(/\n/g, '<br>')}</p>` : ''}</div>
    ${isAdmin() ? `<button class="btn sm red" data-delevento="${e.id}" title="Remover evento">✕</button>` : ''}
  </article>`;
}
pages.up = () => upPagina();

pages.calendario = () => {
  const hoje = new Date();
  if (!ui.calMes) ui.calMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1).getTime();
  if (!ui.calDia) ui.calDia = diaKey(hoje);
  const m0 = new Date(ui.calMes), ano = m0.getFullYear(), mes = m0.getMonth();
  const porDia = {}; meusEventos().forEach(e => (porDia[diaKey(e.inicio)] ||= []).push(e));
  const nDias = new Date(ano, mes + 1, 0).getDate(), linhas = Math.ceil((m0.getDay() + nDias) / 7);
  const celulas = Array.from({ length: linhas * 7 }, (_, i) => {
    const d = new Date(ano, mes, 1 - m0.getDay() + i), k = diaKey(d), evs = porDia[k] || [];
    return `<button class="cal-d ${d.getMonth() !== mes ? 'fora' : ''} ${k === diaKey(hoje) ? 'hoje' : ''} ${k === ui.calDia ? 'sel' : ''} ${evs.length ? 'tem' : ''}" data-caldia="${k}" aria-label="${d.toLocaleDateString('pt-BR')}${evs.length ? `, ${evs.length} evento(s)` : ''}">
      <span class="cal-n">${d.getDate()}</span>${evs.slice(0, 2).map(e => `<span class="cal-ev">${esc(e.titulo)}</span>`).join('')}${evs.length > 2 ? `<span class="cal-mais">+${evs.length - 2}</span>` : ''}</button>`;
  }).join('');
  const doDia = porDia[ui.calDia] || [];
  const [ya, mo, da] = ui.calDia.split('-');
  const prox = proximosEventos().slice(0, 8);
  return `<h1 class="h-page">Calendário</h1>
    <p class="sub">Eventos marcados da aliança${isAdmin() ? '' : ' e do seu clã'}.${isAdmin() ? ' Para alertas urgentes, use os Avisos.' : ''}</p>
    <div class="cal-wrap">
      <section class="card cal">
        <div class="cal-top"><button class="btn sm" data-calnav="-1" aria-label="Mês anterior">‹</button>
          <h3 class="h-card" style="margin:0">${MESES[mes]} ${ano}</h3>
          <button class="btn sm" data-calnav="1" aria-label="Próximo mês">›</button><button class="btn sm" data-calnav="0">Hoje</button></div>
        <div class="cal-sem">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(s => `<span>${s}</span>`).join('')}</div>
        <div class="cal-grid">${celulas}</div>
      </section>
      <section>
        <h2 class="h-sec">${da}/${mo}/${ya}</h2>
        <div class="eventos">${doDia.map(eventoItem).join('') || '<div class="note">Nenhum evento neste dia.</div>'}</div>
        ${isAdmin() ? `<form class="card aviso-form" id="addEvento" style="margin-top:14px">
          <h3 class="h-card">Novo evento</h3>
          <div class="form-row" style="margin:0">
            <label>Data<input class="inp" type="date" name="data" required value="${ui.calDia}"></label>
            <label>Hora (opcional)<input class="inp" type="time" name="hora"></label>
            <label>Para<select class="sel" name="clanId"><option value="*">Todos os clãs</option>${clanOpts('')}</select></label>
          </div>
          <label class="full">Título<input class="inp" name="titulo" required maxlength="80" placeholder="Ex.: Evento de cyber, torneio interno…"></label>
          <label class="full">Detalhes<textarea class="inp" name="texto" rows="2" maxlength="400"></textarea></label>
          <button class="btn gold">📅 Adicionar ao calendário</button>
        </form>` : ''}
      </section>
    </div>
    <h2 class="h-sec">Próximos eventos</h2>
    <div class="eventos">${prox.map(eventoItem).join('') || '<div class="note">Nenhum evento marcado.</div>'}</div>`;
};

/* ---------- modo guerra ---------- */
const guerra = () => DB.guerra?.ativa ? DB.guerra : null;
function guerraCard() {
  if (!isAdmin()) return '';
  const g = guerra();
  return g ? `<div class="card guerra-card on"><div><b>⚔️ Modo guerra ATIVO</b>${g.contra ? ` contra <b>${esc(g.contra)}</b>` : ''}<small>Ligado por ${esc(g.por)} às ${quando(g.desde)}. O site está piscando e os avisos apitando para todos.</small></div>
      <button class="btn" data-guerra="off">🕊️ Encerrar guerra</button></div>`
    : `<form class="card guerra-card" id="guerraForm"><div><b>⚔️ Modo guerra</b><small>Liga o alerta de guerra para todo mundo: site piscando, GUERRA no fundo e avisos apitando até serem lidos.</small></div>
      <input class="inp" name="contra" maxlength="40" placeholder="Contra quem? (opcional)"><button class="btn red">⚔️ Ativar modo guerra</button></form>`;
}
// apito (Web Audio; o navegador só deixa tocar depois do primeiro clique na página)
const MUDO = 'majestoso:mudo';
const mudo = () => { try { return localStorage.getItem(MUDO) === '1'; } catch (e) { return false; } };
let actx = null;
function audio() { try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} return actx; }
function apito() {
  const bell = $('#bell'); bell.classList.remove('toca'); void bell.offsetWidth; bell.classList.add('toca');
  if (mudo() || !audio()) return;
  const t = actx.currentTime;
  [0, .2, .4].forEach((dt, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = i % 2 ? 620 : 880;
    g.gain.setValueAtTime(.0001, t + dt); g.gain.exponentialRampToValueAtTime(.08, t + dt + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dt + .16);
    o.connect(g).connect(actx.destination); o.start(t + dt); o.stop(t + dt + .18);
  });
}
document.addEventListener('pointerdown', audio, { once: true });
setInterval(() => { if (sess() && guerra() && naoLidos().length) apito(); }, 15000);
// hino de guerra: hino.m4a (na pasta do site) tocando em loop no fundo enquanto a guerra durar
const hinoAudio = new Audio('hino.m4a');
hinoAudio.loop = true; hinoAudio.preload = 'none';
function hino() {
  const quer = !!(sess() && guerra()) && !mudo();
  if (quer) { if (hinoAudio.paused) hinoAudio.play().catch(() => {}); }
  else if (!hinoAudio.paused) { hinoAudio.pause(); hinoAudio.currentTime = 0; }
}
// navegador só libera som depois de um clique/toque na página
document.addEventListener('pointerdown', () => hino(), true);
document.addEventListener('keydown', () => hino(), true);
function aplicarGuerra(s) {
  hino();
  const g = s && guerra();
  document.body.classList.toggle('guerra', !!g);
  const bar = $('#warBar'); bar.hidden = !g;
  if (!g) return;
  const n = naoLidos().length;
  bar.innerHTML = `<span class="war-tag">⚔️ GUERRA</span><span>${g.contra ? `Contra <b>${esc(g.contra)}</b> · ` : ''}desde ${quando(g.desde)}</span>
    ${n ? `<button class="war-lnk" data-sino="1">${n} ${n > 1 ? 'notificações novas' : 'notificação nova'} →</button>` : ''}
    <button class="war-som" data-mudo="1" title="${mudo() ? 'Ligar som' : 'Silenciar apito e hino'}">${mudo() ? '🔇' : '🔊'}</button>
    ${isAdmin() ? '<button class="war-som" data-guerra="off">🕊️ Encerrar</button>' : ''}`;
  const bg = $('#warBg');
  if (!bg.childElementCount) bg.innerHTML = Array.from({ length: 9 }, (_, i) => `<div class="war-row ${i % 2 ? 'r' : ''}">${'GUERRA · WAR · '.repeat(12)}</div>`).join('');
}

/* ---------- app instalável (PWA) + notificações ---------- */
const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!CFG.vapid;
const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let swReg = null, pedidoInstalar = null, pushOn = false;
// o que a conta quer receber (guerra sempre chega; eventos e cybers cada um escolhe). null = ainda não carregou
let prefs = null;
async function carregarPrefs() {
  if (!sb || !UID) return;
  try { const { data, error } = await sb.rpc('minhas_prefs'); if (!error && data?.[0]) prefs = data[0]; } catch (e) {}
}
if ('serviceWorker' in navigator && /^https:|^http:\/\/localhost|^http:\/\/127\./.test(location.href))
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; checarPush(); }).catch(() => {});
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedidoInstalar = e; atualizarApp(); });
window.addEventListener('appinstalled', () => { pedidoInstalar = null; atualizarApp(); toast('App instalado!'); });
const regSW = async () => swReg || (swReg = await navigator.serviceWorker.getRegistration() || null);
function chaveVapid(b64) {
  const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}
async function gravarPush(s) {
  const j = s.toJSON();
  const { error } = await sb.rpc('salvar_push', { ep: j.endpoint, p: j.keys.p256dh, a: j.keys.auth });
  if (error) throw error;
  pushOn = true;
}
// confere se este aparelho já recebe e regrava no banco (o endereço do aparelho pode mudar)
async function checarPush() {
  await carregarPrefs();
  if (!temPush() || !UID || !sb) return atualizarApp();
  try {
    const reg = await regSW(); if (!reg) return;
    const s = await reg.pushManager.getSubscription();
    pushOn = !!s && Notification.permission === 'granted';
    if (pushOn) await gravarPush(s);
  } catch (e) {}
  atualizarApp();
}
async function ativarPush() {
  if (!temPush()) return toast(ehIOS() ? 'No iPhone: atualize para iOS 16.4+ e instale o app na Tela de Início' : 'Este navegador não aceita notificações');
  if (ehIOS() && !instalado()) return toast('No iPhone, primeiro instale o app na Tela de Início');
  if (await Notification.requestPermission() !== 'granted') { atualizarApp(); return toast('Notificações bloqueadas no navegador'); }
  try {
    const reg = await regSW() || await navigator.serviceWorker.ready;
    const opc = { userVisibleOnly: true, applicationServerKey: chaveVapid(CFG.vapid) };
    let s = await reg.pushManager.getSubscription();
    if (!s) {
      try { s = await reg.pushManager.subscribe(opc); }
      catch (e1) {
        // o serviço de push às vezes falha na 1ª vez: limpa o que sobrou e tenta de novo
        try { await (await reg.pushManager.getSubscription())?.unsubscribe(); } catch (x) {}
        await new Promise(r => setTimeout(r, 1500));
        s = await reg.pushManager.subscribe(opc);
      }
    }
    await gravarPush(s);
    toast('🔔 Notificações ativadas neste aparelho');
  } catch (e) {
    const m = String(e?.message || e);
    if (/push service|registration failed|AbortError/i.test(m + (e?.name || '')))
      toast(/brave/i.test(navigator.userAgent) || navigator.brave
        ? 'No Brave: Configurações › Privacidade › ative "Usar os serviços do Google para mensagens push" e tente de novo'
        : 'O navegador não conseguiu falar com o serviço de notificações. Confira a internet, desligue VPN/bloqueador e tente de novo, ou use o Chrome (Android) ou o Safari (iPhone).', 9000);
    else toast('Não deu para ativar: ' + m);
  }
  atualizarApp();
}
async function desativarPush(quieto) {
  if (!temPush()) return;
  const reg = await regSW(); const s = reg && await reg.pushManager.getSubscription();
  if (s) { try { await sb?.rpc('remover_push', { ep: s.endpoint }); } catch (e) {} try { await s.unsubscribe(); } catch (e) {} }
  pushOn = false;
  if (!quieto) { toast('Notificações desligadas neste aparelho'); atualizarApp(); }
}
// manda a notificação para os celulares (Edge Function "notificar"); não trava o site se falhar
function notificar(body) {
  if (!sb || !UID) return;
  // não avisa o próprio aparelho que enviou, mas avisa os outros aparelhos da mesma pessoa
  (async () => { try { const reg = temPush() && await regSW(); const s = reg && await reg.pushManager.getSubscription(); if (s) body = { ...body, ignorar: s.endpoint }; } catch (e) {} })()
    .then(() => sb.functions.invoke('notificar', { body })).then(r => { if (r?.error) console.warn('notificar:', r.error); else console.info('notificar:', r?.data); }).catch(() => {});
}
function cardApp() {
  const bloq = 'Notification' in window && Notification.permission === 'denied';
  const instalar = instalado() ? '<p class="me-hint">✅ Você está usando o app instalado.</p>'
    : pedidoInstalar ? '<button class="btn gold" data-app="instalar">📲 Instalar o app</button>'
    : ehIOS() ? `<ol class="app-passos"><li>Abra o site no <b>Safari</b></li><li>Toque em <b>Compartilhar</b> <span aria-hidden="true">⎙</span></li><li>Escolha <b>Adicionar à Tela de Início</b></li><li>Abra o MAJESTOSO pelo ícone e ative as notificações aqui</li></ol>`
    : '<p class="me-hint">No Android/PC: menu do navegador (⋮) › <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>';
  const notif = !temPush() ? `<p class="me-hint">${ehIOS() ? 'No iPhone as notificações funcionam no iOS 16.4 ou mais novo, com o app instalado.' : 'Este navegador não aceita notificações.'}</p>`
    : bloq ? '<p class="me-hint">🚫 Notificações bloqueadas. Libere nas configurações do navegador/celular (Notificações › MAJESTOSO) e volte aqui.</p>'
    : pushOn ? '<p class="me-hint">🔔 Notificações ativadas neste aparelho.</p><button class="btn sm" data-app="desligar">Desligar notificações</button>'
    : '<button class="btn gold" data-app="ligar">🔔 Ativar notificações</button><p class="me-hint">Avisos, guerra e eventos chegam no celular igual mensagem, mesmo com o site fechado.</p>';
  return `<h3 class="h-card">📲 App e notificações</h3><div class="me-col">${instalar}${notif}${temPush() ? cardPrefs() : ''}</div>`;
}
// o que cada membro quer receber; vale para todos os aparelhos da conta
function cardPrefs() {
  const p = prefs || { evento: true, cyber: true };
  return `<div class="me-prefs"><p class="me-hint"><b>O que você quer receber</b> (vale para todos os seus aparelhos)</p>
    <label class="me-pref"><input type="checkbox" checked disabled> ⚔️ Guerra <small>sempre chega</small></label>
    <label class="me-pref"><input type="checkbox" data-pref="evento" ${p.evento ? 'checked' : ''}> 🎉 Eventos <small>avisos de evento e calendário</small></label>
    <label class="me-pref"><input type="checkbox" data-pref="cyber" ${p.cyber ? 'checked' : ''}> 🤖 Cybers</label></div>`;
}
function faixaApp() {
  let fechou = false; try { fechou = localStorage.getItem('majestoso:faixaApp') === '1'; } catch (e) {}
  if (fechou || (instalado() && (pushOn || !temPush()))) return '';
  const txt = instalado() ? 'Ative as notificações para receber avisos e a guerra na hora.' : 'Instale o MAJESTOSO no celular e receba avisos e guerra como notificação.';
  return `<div class="app-faixa" id="appFaixa"><span>📲 ${txt}</span><button class="btn sm gold" data-app="ir">Configurar</button><button class="btn sm" data-app="fecharfaixa" aria-label="Fechar">✕</button></div>`;
}
// leva até o card "App e notificações" em Minha conta e destaca ele
let irApp = false;
function mostrarCardApp() {
  const c = $("#appCard"); if (!c) return;
  c.scrollIntoView({ behavior: "smooth", block: "center" });
  c.classList.remove("pisca"); void c.offsetWidth; c.classList.add("pisca");
}
function irAoApp() {
  if (location.hash === "#/conta") return mostrarCardApp();
  irApp = true; location.hash = "#/conta";
}
function atualizarApp() {
  const c = $('#appCard'); if (c) c.innerHTML = cardApp();
  const f = $('#appFaixa'); if (f) f.outerHTML = faixaApp() || '<i hidden></i>';
}

/* ---------- LGPD: privacidade, termos, aceite, meus dados ---------- */
const legal = (titulo, corpo) => `<article class="card legal"><h1 class="h-page">${titulo}</h1><p class="sub">Versão ${TERMOS_V} · atualizada em ${TERMOS_DATA}</p>${corpo}
  <p class="legal-nav"><a href="#/privacidade">Política de privacidade</a> · <a href="#/termos">Termos de uso</a> · <a href="#/${sess() ? 'conta' : 'inicio'}">${sess() ? 'Minha conta' : 'Voltar ao login'}</a></p></article>`;
pages.privacidade = () => legal('Política de privacidade', `
  <p>Este site organiza a aliança MAJESTOSO do jogo Dino Storm. Aqui explicamos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018), quais dados usamos, por quê e quais são os seus direitos.</p>
  <h2>1. Quem cuida dos seus dados</h2>
  <p>O <b>controlador</b> é a administração da aliança MAJESTOSO, representada pelo admin master <b>Espindula</b>. Para qualquer pedido sobre seus dados, fale com ele pelo chat da aliança no jogo. Respondemos em até 15 dias.</p>
  <h2>2. Quais dados usamos</h2>
  <ul>
    <li><b>Conta:</b> nome de usuário (seu nick), nível de acesso (membro, staff ou admin) e clã. A senha é guardada de forma criptografada pelo provedor de login: <b>ninguém da administração consegue vê-la</b>.</li>
    <li><b>Personagem no jogo:</b> nick, clã, cargo, level, pontos de ataque, defesa e conflito, fama e cargo na prefeitura.</li>
    <li><b>Histórico da aliança:</b> pedidos de troca de nick, envios de fama, avisos e eventos publicados (com o nome de quem publicou).</li>
    <li><b>Notificações (só se você ativar):</b> o endereço técnico do seu aparelho para receber notificações e as chaves de criptografia dele.</li>
    <li><b>Aceite:</b> a versão desta política que você aceitou e quando.</li>
    <li><b>Registros técnicos:</b> os provedores (Supabase e GitHub) guardam registros de acesso, como endereço IP e data, para segurança.</li>
  </ul>
  <p><b>Não pedimos</b> e-mail, telefone, nome verdadeiro, CPF, endereço nem dados de pagamento. Não usamos cookies de propaganda nem rastreamento.</p>
  <h2>3. Para que usamos e com qual base legal</h2>
  <ul>
    <li>Fazer login e mostrar o que cada nível pode ver: <b>execução dos termos de uso</b> (art. 7º, V).</li>
    <li>Ranking, liderança, fama, calendário e avisos da aliança: <b>legítimo interesse</b> da aliança em se organizar (art. 7º, IX), limitado ao necessário.</li>
    <li>Notificações no celular: <b>consentimento</b> (art. 7º, I). Você liga e desliga quando quiser em <b>Minha conta</b>.</li>
  </ul>
  <h2>4. Quem mais recebe os dados</h2>
  <p>Não vendemos nem compartilhamos seus dados com ninguém para propaganda. Usamos serviços que tratam dados em nosso nome (operadores):</p>
  <ul>
    <li><b>Supabase</b>: banco de dados e login.</li>
    <li><b>GitHub Pages</b>: hospedagem do site.</li>
    <li><b>Google Fonts</b> e <b>jsDelivr</b>: fontes e bibliotecas do site (recebem seu IP ao carregar a página).</li>
    <li><b>Serviços de notificação</b> do Google, Apple ou Mozilla (conforme o seu aparelho): entregam as notificações. O conteúdo vai criptografado.</li>
  </ul>
  <p>Esses serviços podem guardar dados fora do Brasil. Essa transferência internacional segue o art. 33 da LGPD, com as garantias contratuais desses provedores.</p>
  <h2>5. Por quanto tempo</h2>
  <p>Enquanto sua conta existir. Se você excluir a conta, apagamos na hora o login, o nível de acesso, o aceite e os aparelhos de notificação. Você escolhe se o seu personagem sai da lista da aliança. O nome em registros antigos (envios de fama, avisos que você publicou) pode continuar no histórico da aliança, por legítimo interesse. Cópias de segurança dos provedores podem levar alguns dias para sumir.</p>
  <h2>6. Seus direitos (art. 18)</h2>
  <p>Você pode: confirmar se tratamos seus dados, acessar, corrigir, pedir anonimização ou exclusão, receber uma cópia (portabilidade), saber com quem compartilhamos e retirar o consentimento. Pelo próprio site, em <b>Minha conta</b>:</p>
  <ul><li><b>Baixar meus dados</b>: arquivo com tudo o que temos sobre você.</li><li><b>Excluir minha conta</b>.</li><li>Ligar ou desligar as notificações.</li><li>Pedir troca de nick e corrigir fama e gabinete.</li></ul>
  <p>Se não resolvermos, você pode reclamar na <b>ANPD</b> (Autoridade Nacional de Proteção de Dados), em gov.br/anpd.</p>
  <h2>7. Segurança</h2>
  <p>Conexão criptografada (https), senhas criptografadas, acesso separado por nível e regras no banco de dados que impedem uma pessoa de ver o que não deve. Se acontecer um incidente que possa causar dano, avisaremos os afetados e a ANPD.</p>
  <h2>8. Menores de idade</h2>
  <p>Crianças (menores de 12 anos) não devem usar o site. Adolescentes devem usar com o conhecimento dos pais ou responsáveis.</p>
  <h2>9. Armazenamento no aparelho</h2>
  <p>Usamos o armazenamento do navegador só para o essencial: manter você logado, lembrar quais avisos já leu, guardar uma cópia das telas para abrir mais rápido e o app funcionar. Nada disso serve para rastrear você.</p>
  <h2>10. Mudanças</h2>
  <p>Se esta política mudar de forma importante, o site vai pedir que você leia e aceite de novo.</p>`);
pages.termos = () => legal('Termos de uso', `
  <h2>1. O que é</h2>
  <p>Site <b>não oficial</b>, feito pela própria aliança MAJESTOSO para se organizar. Não tem ligação com os criadores do jogo Dino Storm.</p>
  <h2>2. Sua conta</h2>
  <ul>
    <li>A conta é <b>pessoal e intransferível</b>. Não passe sua senha para ninguém, nem para outro membro.</li>
    <li>A administração da aliança cria, muda o nível ou remove contas, por exemplo quando alguém sai da aliança.</li>
    <li>Ninguém da administração vai pedir sua senha. Desconfie de quem pedir.</li>
  </ul>
  <h2>3. Uso correto</h2>
  <ul>
    <li>Coloque informações verdadeiras do seu personagem (fama, gabinete, nick).</li>
    <li>Não use o site para ofender, discriminar, ameaçar, divulgar dados de outras pessoas ou fazer spam.</li>
    <li>Não tente burlar o acesso, ver o que não é do seu nível ou derrubar o site.</li>
  </ul>
  <h2>4. Avisos e eventos</h2>
  <p>Quem publica um aviso ou evento é responsável pelo que escreveu. A administração pode apagar conteúdo que quebre estes termos.</p>
  <h2>5. Disponibilidade</h2>
  <p>O site é gratuito e mantido por voluntários. Pode ficar fora do ar, mudar ou acabar sem aviso. As notificações dependem do celular e da internet e podem atrasar ou não chegar: não dependa só delas.</p>
  <h2>6. Privacidade</h2>
  <p>O uso dos seus dados está na <a href="#/privacidade">Política de privacidade</a>.</p>
  <h2>7. Fim da conta</h2>
  <p>Você pode excluir sua conta quando quiser em <b>Minha conta</b>. Quem quebrar estes termos pode ter a conta removida.</p>
  <h2>8. Lei</h2>
  <p>Valem as leis do Brasil.</p>`);
pages.aceite = () => `<div class="login-wrap"><form class="login aceite" id="aceiteForm">
  <img src="logo.svg" alt=""><h2>MAJESTOSO</h2><div class="lk">Privacidade</div>
  <p class="aceite-txt">Para continuar, leia e aceite como usamos seus dados (LGPD). Resumo: guardamos só o seu nick e os dados do personagem na aliança, <b>sem e-mail, telefone ou CPF</b>. Você pode baixar ou apagar tudo em <b>Minha conta</b>.</p>
  <p class="aceite-links"><a href="#/privacidade">Política de privacidade</a> · <a href="#/termos">Termos de uso</a></p>
  <label class="aceite-ck"><input type="checkbox" name="ok" required> Li e aceito a Política de privacidade e os Termos de uso</label>
  <button class="btn gold">Aceitar e continuar</button>
  <button class="btn sm" type="button" data-app="sair">Sair</button>
</form></div>`;
function cardDados(a) {
  const quando = a.aceiteEm ? new Date(a.aceiteEm).toLocaleString('pt-BR') : '';
  return `<h3 class="h-card">🔒 Privacidade e meus dados</h3><div class="me-col">
    <p class="me-hint">${quando ? `Você aceitou a política (versão ${a.aceite}) em ${quando}.` : 'Seus direitos pela LGPD.'} <a href="#/privacidade">Ler a política</a></p>
    <button class="btn" data-lgpd="baixar">⬇️ Baixar meus dados</button>
    ${a.master ? '<p class="me-hint">O admin master não pode excluir a própria conta (o site ficaria sem dono).</p>' : '<button class="btn red" data-lgpd="excluir">Excluir minha conta</button>'}
  </div>`;
}
function baixarMeusDados() {
  const a = minhaConta(), m = meuPersonagem(), c = m && clanById(m.clanId);
  const meu = x => x.por && a && x.por.toLowerCase() === a.user.toLowerCase();
  const dados = {
    gerado_em: new Date().toISOString(), site: location.href.split('#')[0],
    conta: { usuario: a.user, nivel: NIVEIS[nivel(a)] || papel(a), cla: clanById(a.clanId)?.nome || null, aceite_versao: a.aceite, aceite_em: a.aceiteEm },
    personagem: m ? { nick: m.nome, cla: c?.nome || null, cargo: cargoById(m.cargoId)?.nome || null, level: m.level || null, ataque: m.ataque, defesa: m.defesa, conflito: m.conflito, fama: m.fama, gabinete: m.gabinete || null } : null,
    pedidos_de_nick: m ? DB.pedidos.filter(p => p.membroId === m.id) : [],
    envios_de_fama_recebidos: m ? DB.envios.filter(x => x.membroId === m.id) : [],
    avisos_publicados: DB.avisos.filter(meu), eventos_publicados: DB.eventos.filter(meu),
    notificacoes_neste_aparelho: pushOn,
    notificacoes_que_recebe: { guerra: true, eventos: prefs ? prefs.evento : true, cybers: prefs ? prefs.cyber : true },
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }));
  const l = document.createElement('a'); l.href = url; l.download = `majestoso-meus-dados-${a.user}.json`;
  document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Arquivo baixado');
}
async function excluirMinhaConta() {
  const a = minhaConta(), m = meuPersonagem(); if (!a || a.master) return;
  if (!await confirmar(`Excluir a conta "${a.user}"? Você perde o acesso ao site. Não dá para desfazer.`, 'Excluir conta')) return;
  if (m && await confirmar(`Também tirar o personagem "${m.nome}" da lista da aliança (ranking, fama e liderança)? Se cancelar, ele fica na lista e só a conta é apagada.`, 'Tirar personagem')) {
    DB.membros = DB.membros.filter(x => x.id !== m.id);
    DB.pedidos = DB.pedidos.filter(p => p.membroId !== m.id);
    save(false); await fila;
  }
  try { await desativarPush(true); } catch (e) {}
  const { error } = await sb.rpc('excluir_minha_conta');
  if (error) return toast('Não deu para excluir: ' + error.message);
  await logout(); toast('Conta excluída');
}

/* ---------- roteador ---------- */
function route() { return (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0]; }
function render(keepFocus) {
  const s = sess();
  const publica = ['privacidade', 'termos'].includes(route()); // dá para ler sem login
  const r = route().startsWith('convite/') ? 'convite' : publica ? route() : !s ? 'login'
    : (minhaConta()?.aceite ?? TERMOS_V) < TERMOS_V ? 'aceite'
    : (pages[route()] && !['login', 'aceite'].includes(route()) ? route() : 'inicio');
  const active = keepFocus && document.activeElement?.id;
  const pos = active && document.activeElement.selectionStart;
  $('#view').classList.toggle('wide', r === 'admin');
  $('#view').innerHTML = (r === 'inicio' ? faixaApp() : '') + pages[r]();
  // navegação
  const nav = $('#nav');
  const menu = s && r !== 'aceite';
  nav.hidden = !menu; $('#menuBtn').hidden = !menu;
  $('#navAdmin').hidden = !isAdmin();
  nav.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.r === r));
  const c = s && clanById(s.clanId);
  $('#navCtx').innerHTML = !s || isAdmin() || !c ? ''
    : `<span class="ctx-pill" style="--c:${esc(c.cor)}"><i class="dot"></i>${esc(c.nome)}</span>`;
  // abrir a página de avisos marca os visíveis como lidos (o destaque "Novo" fica até sair)
  const n = s ? naoLidos().length : 0;
  $('#bell').hidden = !s; if (!s) sinoPainel(false);
  $('#bellN').hidden = !n; $('#bellN').textContent = n > 9 ? '9+' : n;
  $('#bell').setAttribute('aria-label', n ? `Notificações: ${n} nova(s)` : 'Notificações');
  if (s && ui.abrirSino) { ui.abrirSino = false; sinoPainel(true); }
  aplicarGuerra(s);
  filtrarContas(); // mantém a busca da tela de contas depois de cada atualização
  if (active) { const el = document.getElementById(active); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
}
window.addEventListener('hashchange', () => { $('#nav').classList.remove('open'); render(); window.scrollTo(0, 0); if (irApp) { irApp = false; setTimeout(mostrarCardApp, 50); } });
$('#menuBtn').addEventListener('click', e => { const o = $('#nav').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
$('#navOut').addEventListener('click', logout);

/* ---------- eventos ---------- */
document.addEventListener('click', async e => {
  const pn = $('#sinoPainel');
  if (!pn.hidden && !e.target.closest('#sinoPainel, #bell, [data-sino]')) sinoPainel(false);
  if (e.target.closest('.sino-it')) sinoPainel(false);
  const t = e.target.closest('button');
  if (!t || t.id === 'navOut') return;
  const d = t.dataset;
  if (t.id === 'bell') return sinoPainel($('#sinoPainel').hidden);
  if (d.sino) { e.stopPropagation(); return sinoPainel(d.sino === '1'); }
  if (d.app) {
    if (d.app === 'ligar') ativarPush();
    else if (d.app === 'desligar') desativarPush();
    else if (d.app === 'sair') logout();
    else if (d.app === 'ir') irAoApp();
    else if (d.app === 'fecharfaixa') { try { localStorage.setItem('majestoso:faixaApp', '1'); } catch (x) {} $('#appFaixa')?.remove(); }
    else if (d.app === 'instalar' && pedidoInstalar) { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice.catch(() => null); if (r?.outcome === 'accepted') pedidoInstalar = null; atualizarApp(); }
    return;
  }
  if (d.lgpd === 'baixar') return baixarMeusDados();
  if (d.lgpd === 'excluir') return excluirMinhaConta();
  if (d.selclan) {
    if (!podeVer(d.selclan)) return toast('🔒 Você só pode ver o ranking do seu clã');
    ui.filtro = d.selclan; render();
    $('#rkPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  else if (d.sort) { ui.rkSort = d.sort; render(); }
  else if (d.filtro) { if (!podeFiltrar(d.filtro)) return toast('🔒 Somente membros deste clã'); ui.filtro = d.filtro; render(); }
  else if (d.admtab) { ui.admTab = d.admtab; if (route() !== 'admin') location.hash = '#/admin'; else render(); }
  else if (d.gabcoleta && isAdmin()) {
    const g = gabColeta(); if (!g?.mud.length) return;
    if (!await confirmar(`Aplicar ${g.mud.length} gabinete(s) da coleta do jogo nos membros? Isso salva no banco do site.`, 'Aplicar')) return;
    g.mud.forEach(x => { x.m.gabinete = x.para; });
    save(`${g.mud.length} gabinete(s) aplicados`); render();
  }
  else if ((d.aprovar || d.recusar) && isAdmin()) {
    const p = DB.pedidos.find(x => x.id === (d.aprovar || d.recusar)); if (!p || p.status !== 'pendente') return;
    if (d.aprovar) {
      const m = DB.membros.find(x => x.id === p.membroId); if (!m) return toast('Esse membro não existe mais');
      if (DB.membros.some(x => x.id !== m.id && norm(x.nome) === norm(p.para))) return toast('Já existe um membro com esse nick');
      m.nome = p.para;
    }
    Object.assign(p, { status: d.aprovar ? 'aprovado' : 'recusado', decidido: Date.now(), decididoPor: sess().user });
    save(d.aprovar ? `Nick trocado para ${p.para}` : 'Pedido recusado'); render();
  }
  else if (d.del && isAdmin()) {
    if (d.del === 'cargos' && DB.membros.some(m => m.cargoId === d.id)) return toast('Há membros com esse cargo — mude-os antes');
    const it = DB[d.del].find(x => x.id === d.id);
    if (!await confirmar(`Remover "${it?.nome}"?`)) return;
    DB[d.del] = DB[d.del].filter(x => x.id !== d.id); save('Removido'); render();
  }
  else if (d.avtipo) { ui.avTipo = d.avtipo; render(); }
  else if (d.caldia) { ui.calDia = d.caldia; const [y, m] = d.caldia.split('-'); ui.calMes = new Date(+y, m - 1, 1).getTime(); render(); }
  else if (d.calnav) {
    const m0 = new Date(ui.calMes), h = new Date();
    if (d.calnav === '0') { ui.calMes = new Date(h.getFullYear(), h.getMonth(), 1).getTime(); ui.calDia = diaKey(h); }
    else ui.calMes = new Date(m0.getFullYear(), m0.getMonth() + +d.calnav, 1).getTime();
    render();
  }
  else if (d.delyt && isAdmin()) {
    const y = DB.youtubers.find(x => x.id === d.delyt); if (!y) return;
    if (!await confirmar(`Tirar o canal "${y.nome}" da tela inicial?`)) return;
    DB.youtubers = DB.youtubers.filter(x => x.id !== d.delyt); save('Canal removido'); render();
  }
  else if (d.delevento && isAdmin()) {
    if (!await confirmar('Remover este evento?')) return;
    DB.eventos = DB.eventos.filter(e => e.id !== d.delevento); save('Evento removido'); render();
  }
  else if (d.mudo) { try { localStorage.setItem(MUDO, mudo() ? '0' : '1'); } catch (e) {} toast(mudo() ? 'Apito silenciado neste aparelho' : 'Apito ligado'); render(); }
  else if (d.guerra === 'off' && isAdmin()) {
    if (!await confirmar('Encerrar o modo guerra para todo mundo?', '🕊️ Encerrar guerra')) return;
    DB.guerra = { ...DB.guerra, ativa: false, fim: Date.now() }; save('Modo guerra encerrado'); render();
  }
  else if (d.delaviso && isAdmin()) {
    if (!await confirmar('Remover este aviso?')) return;
    DB.avisos = DB.avisos.filter(a => a.id !== d.delaviso); save('Aviso removido'); render();
  }
  else if (d.limpaavisos && isAdmin()) {
    // apaga só o que aparece na aba aberta (Todos, Guerra, Eventos ou Cybers)
    const t = d.limpaavisos, ids = new Set(meusAvisos().filter(a => t === '*' || a.tipo === t).map(a => a.id));
    if (!ids.size) return;
    const nome = t === '*' ? 'TODOS os avisos' : `todos os avisos de ${TIPOS[t].nome}`;
    if (!await confirmar(`Apagar ${nome} (${ids.size})? Não dá para desfazer.`, '🗑️ Apagar todos')) return;
    DB.avisos = DB.avisos.filter(a => !ids.has(a.id)); save(`${ids.size} avisos removidos`); render();
  }
  else if (d.deladmin && isMaster()) {
    const a = DB.admins.find(x => x.id === d.deladmin); if (!a) return;
    if (!await confirmar(`Remover a conta "${a.user}"?`)) return;
    const { error } = await sb.rpc('admin_remover', { alvo: a.id });
    if (error) return toast('Não deu para remover: ' + error.message);
    await baixarContas(); toast('Conta removida'); render();
  }
  else if (d.gerar && isMaster()) {
    const a = DB.admins.find(x => x.id === d.gerar); if (!a) return;
    if (a.senhaOk && !await confirmar(`${a.user} já tem senha. Gerar uma nova? A antiga deixa de funcionar.`, 'Gerar nova')) return;
    const pw = senhaNova();
    const { error } = await sb.rpc('admin_senha', { alvo: a.id, nova: pw });
    if (error) return toast('Não deu para gerar: ' + error.message);
    a.senhaOk = true; render(); mostrarSenha(a.user, pw);
  }
  else if (d.link && isMaster()) {
    const a = DB.admins.find(x => x.id === d.link); if (!a) return;
    const { data: tok, error } = await sb.rpc('admin_convite', { alvo: a.id });
    if (error) return toast('Não deu para criar o link: ' + error.message);
    mostrarLink(a.user, `${location.href.split('#')[0]}#/convite/${tok}`);
  }
  else if (t.id === 'criarTodas' && isMaster()) {
    t.disabled = true; toast('Criando contas…');
    const { data, error } = await sb.rpc('admin_criar_faltantes');
    if (error) { t.disabled = false; return toast('Não deu para criar: ' + error.message); }
    await baixarContas(); toast(`${data} contas criadas`); render();
  }
  else if (t.id === 'famaLimpar') { ui.famaSel = {}; render(true); }
  else if (d.famaper) { ui.famaPer = d.famaper; ui.famaHistTudo = false; render(true); }
  else if (d.famaaba) { ui.famaHistAba = d.famaaba; ui.famaHistTudo = false; render(true); }
  else if (d.delenvio && isMaster()) apagarEnvio(d.delenvio);
  else if (d.delprod && isMaster()) apagarProducao(d.delprod);
  else if (t.id === 'famaHist') { ui.famaHistTudo = !ui.famaHistTudo; render(true); }
  else if (t.id === 'famaAplicar') {
    const v = num($('#famaValor')?.value || ''); const S = famaSel();
    if (!Object.keys(S).length) return toast('Marque os membros primeiro');
    if (!v) return toast('Escreva o valor');
    Object.keys(S).forEach(id => { S[id] = v; }); render(true);
  }
  else if (t.id === 'famaEnviar' && isAdmin()) enviarFamaSelecionados();
  else if (t.id === 'exportar') {
    const blob = new Blob([JSON.stringify(DB, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `majestoso-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  }
  else if (t.id === 'zerarPontos' && isAdmin()) {
    if (!await confirmar('Zerar ataque, defesa e conflito de TODOS os membros? (fama não é alterada)')) return;
    DB.membros.forEach(m => { m.ataque = m.defesa = m.conflito = 0; }); save('Pontos zerados'); render();
  }
});

// admin master apaga um envio errado: devolve ao estoque do clã e tira da fama do membro
async function apagarEnvio(id) {
  const e = DB.envios.find(x => x.id === id); if (!e) return;
  const c = clanById(e.clanId), m = DB.membros.find(x => x.id === e.membroId), q = +e.qtd || 0;
  if (!await confirmar(`Apagar o envio de ${fmt(q)} de fama para ${m?.nome || e.nome}? Os ${fmt(q)} voltam para o estoque do ${c?.nome || 'clã'} e saem da fama de ${m?.nome || e.nome}.`, 'Apagar envio')) return;
  if (c) c.fama = (+c.fama || 0) + q;
  if (m) m.fama = Math.max(0, (+m.fama || 0) - q);
  DB.envios = DB.envios.filter(x => x.id !== id);
  save('Envio apagado e desfeito'); render(true);
}
// admin master apaga um lançamento de produção (ou correção do total): desfaz a diferença no estoque
async function apagarProducao(id) {
  const e = DB.producao.find(x => x.id === id); if (!e) return;
  const c = clanById(e.clanId), q = +e.qtd || 0;
  const oq = e.tipo === 'ajuste' ? `a correção do total (${fmt(e.antes)} → ${fmt(e.depois)})` : `a produção de ${fmt(q)}`;
  if (!await confirmar(`Apagar ${oq}? O estoque do ${c?.nome || 'clã'} ${q >= 0 ? 'perde' : 'ganha'} ${fmt(Math.abs(q))}.`, 'Apagar')) return;
  if (c) c.fama = Math.max(0, (+c.fama || 0) - q);
  DB.producao = DB.producao.filter(x => x.id !== id);
  save('Lançamento apagado e desfeito'); render(true);
}
// formata o número enquanto digita (1.000.000) sem tirar o cursor do lugar
function fmtVivo(t) {
  const pos = t.selectionStart ?? t.value.length, dig = t.value.slice(0, pos).replace(/[^0-9]/g, '').length;
  const novo = /[0-9]/.test(t.value) ? fmt(num(t.value)) : '';
  if (novo === t.value) return;
  t.value = novo;
  let i = 0; for (let d = 0; i < novo.length && d < dig; i++) if (/[0-9]/.test(novo[i])) d++;
  try { t.setSelectionRange(i, i); } catch {}
}

// registra os envios marcados na tela Fama: tira do estoque do clã, soma na fama do membro e guarda no histórico
async function enviarFamaSelecionados() {
  const p = famaPedido();
  if (!p.sel.length || !p.total) return toast('Marque os membros e escreva quanto enviar');
  if (p.semValor) return toast('Tem membro marcado sem valor');
  if (p.semEstoque.length) return toast('Estoque insuficiente em ' + p.semEstoque.map(c => c.nome).join(', '));
  const lista = p.sel.slice(0, 8).map(x => x.m.nome + ': ' + fmt(x.q)).join(' · ') + (p.sel.length > 8 ? ' · … e mais ' + (p.sel.length - 8) : '');
  if (!await confirmar(`Registrar o envio de ${fmt(p.total)} de fama para ${p.sel.length} ${p.sel.length > 1 ? 'membros' : 'membro'}? (${lista}). Sai do estoque do clã e soma na fama de cada um.`, 'Registrar envio')) return;
  const agora = Date.now(), por = sess().user;
  p.sel.forEach(({ m, q }) => {
    const c = clanById(m.clanId); if (!c) return;
    const antes = +m.fama || 0;
    c.fama = (+c.fama || 0) - q; m.fama = antes + q;
    DB.envios.push({ id: uid(), data: agora, clanId: c.id, membroId: m.id, nome: m.nome, qtd: q, famaAntes: antes, por });
  });
  ui.famaSel = {};
  save(`Envio registrado: ${fmt(p.total)} de fama para ${p.sel.length} ${p.sel.length > 1 ? 'membros' : 'membro'}`); render();
}

document.addEventListener('input', e => {
  const t = e.target;
  if (t.inputMode === 'numeric' && t.type === 'text') fmtVivo(t);
  if (t.id === 'buscaConta') { ui.contaBusca = t.value; filtrarContas(); }
  else if (t.id === 'rkBusca') { ui.rkBusca = t.value; render(true); }
  else if (t.id === 'famaBusca') { ui.famaBusca = t.value; render(true); }
  else if (t.id === 'famaHistBusca') { ui.famaHistBusca = t.value; render(true); }
  else if (t.dataset.famaqtd) { // valor digitado já marca o membro
    const S = famaSel(), id = t.dataset.famaqtd, v = num(t.value);
    if (v || id in S) S[id] = v;
    const ck = document.querySelector(`[data-famasel="${id}"]`); if (ck) { ck.checked = id in S; ck.closest('tr')?.classList.toggle('sel', id in S); }
    const r = $('#famaResumo'); if (r) r.outerHTML = famaResumoHtml();
  }
  else if (t.id === 'admBusca') { ui.admBusca = t.value; render(true); }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pref) {
    const novo = { ...(prefs || { evento: true, cyber: true }), [t.dataset.pref]: t.checked };
    t.disabled = true;
    sb.rpc('salvar_prefs', { evento: novo.evento, cyber: novo.cyber }).then(({ error }) => {
      if (error) throw error;
      prefs = novo; toast(t.checked ? 'Você vai receber essas notificações' : 'Pronto, essas notificações não chegam mais para você');
    }).catch(() => { t.checked = !t.checked; toast('Não deu para salvar. Tente de novo.'); }).finally(() => { t.disabled = false; });
    return;
  }
  if (t.id === 'famaDia') { ui.famaDia = t.value; render(true); return; }
  if (t.id === 'filtroConta') { ui.contaFiltro = t.value; filtrarContas(); return; }
  if (t.dataset.famasel) { const S = famaSel(); if (t.checked) S[t.dataset.famasel] = S[t.dataset.famasel] || 0; else delete S[t.dataset.famasel]; render(true); return; }
  if (t.id === 'famaAll') {
    const S = famaSel(); document.querySelectorAll('[data-famasel]').forEach(ck => { const id = ck.dataset.famasel; if (t.checked) S[id] = S[id] || 0; else delete S[id]; });
    render(true); return;
  }
  if (t.dataset.famaqtd) { const v = num(t.value); t.value = v ? fmt(v) : ''; return; }
  if (t.id === 'importar') {
    const f = t.files[0]; if (!f) return;
    f.text().then(async txt => {
      const d = JSON.parse(txt);
      if (!Array.isArray(d.clans) || !Array.isArray(d.membros)) throw 0;
      if (!await confirmar('Substituir TODOS os dados atuais pelo backup?')) return;
      const contas = DB.admins; DB = d; DB.admins = contas; normalizar(); save('Backup importado'); render();
    }).catch(() => toast('Arquivo de backup inválido'));
    return;
  }
  if (t.dataset.papel && isMaster()) {
    const a = DB.admins.find(x => x.id === t.dataset.papel); if (!a || a.id === UID) return;
    const v = t.value, m = DB.membros.find(x => x.id === a.membroId);
    const up = v === 'master' || v === 'admin' ? { papel: 'admin', master: v === 'master', clan_id: null }
      : { papel: v, master: false, clan_id: m?.clanId || a.clanId || null };
    if (!up.clan_id && up.papel !== 'admin') { toast('Ligue um personagem antes: o clã vem dele'); return render(); }
    (v === 'master' ? confirmar(`Dar admin master a ${a.user}? Ele vai poder ver e mexer em todas as contas, inclusive gerar senhas.`, 'Dar master') : Promise.resolve(true)).then(ok => {
      if (!ok) return render();
      sb.from('contas').update(up).eq('id', a.id).then(async ({ error }) => {
        if (error) return toast('Não deu para salvar: ' + error.message);
        await baixarContas(); toast(`${a.user} agora é ${NIVEIS[v].replace(/^\S+ /, '')}`); render();
      });
    });
    return;
  }
  if (t.dataset.cargo && isMaster()) {
    const m = DB.membros.find(x => x.id === t.dataset.cargo); if (!m) return;
    m.cargoId = t.value; save(`Cargo de ${m.nome} atualizado`); render();
    return;
  }
  if (t.dataset.ligar && isMaster()) {
    const a = DB.admins.find(x => x.id === t.dataset.ligar), m = DB.membros.find(x => x.id === t.value);
    if (!a) return;
    const up = { membro_id: m ? m.id : null };
    if (m && papel(a) !== 'admin') up.clan_id = m.clanId;
    sb.from('contas').update(up).eq('id', a.id).then(async ({ error }) => {
      if (error) return toast('Não deu para salvar: ' + error.message);
      await baixarContas(); toast(m ? `${a.user} ligado a ${m.nome}` : 'Personagem desligado'); render();
    });
    return;
  }
  const { ent, id, f } = t.dataset;
  if (!ent || !isAdmin()) return;
  const it = DB[ent].find(x => x.id === id); if (!it) return;
  if (t.type === 'checkbox') it[f] = t.checked;
  else if (t.dataset.num) { it[f] = f === 'ajuda' ? Math.min(100, num(t.value)) : num(t.value); t.value = fmt(it[f]); }
  else { const v = t.value.trim(); if (!v && f === 'nome') { t.value = it[f]; return toast('Nome não pode ficar vazio'); } it[f] = v; }
  save();
  if (t.tagName === 'SELECT' || t.type === 'color' || t.type === 'checkbox' || f === 'ordem') render();
});

document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, fd = Object.fromEntries(new FormData(f));
  if (f.id === 'aceiteForm') {
    if (!fd.ok) return;
    const { error } = await sb.rpc('aceitar_termos', { v: TERMOS_V });
    if (error) return toast('Não deu para registrar: ' + error.message);
    const a = minhaConta(); if (a) { a.aceite = TERMOS_V; a.aceiteEm = new Date().toISOString(); }
    location.hash = '#/inicio'; render(); toast('Obrigado! Bem-vindo ao MAJESTOSO');
    return;
  }
  if (f.id === 'conviteForm') {
    const err = $('#cvErr'), c = ui.convite;
    if (!c?.user) return;
    if (fd.nova !== fd.nova2) { err.textContent = 'As senhas não conferem.'; return; }
    err.textContent = 'Criando…';
    const { data: user, error } = await sb.rpc('usar_convite', { tok: c.tok, nova: fd.nova });
    if (error) { err.textContent = /inválido|expirado/.test(error.message) ? 'Esse link não vale mais. Peça outro.' : 'Não deu: ' + error.message; return; }
    if (UID) { try { await sb.auth.signOut(); } catch (x) {} UID = null; DB.admins = []; if (canal) { try { sb.removeChannel(canal); } catch (x) {} canal = null; } }
    const { data, error: e2 } = await sb.auth.signInWithPassword({ email: await emailDe(user), password: fd.nova });
    ui.convite = null;
    if (e2) { location.hash = '#/inicio'; render(); toast('Senha criada! Entre com ela.'); return; }
    UID = data.user.id;
    try { await entrarNaNuvem(); } catch (x) { toast('Erro ao carregar os dados: ' + x.message); }
    const a = minhaConta();
    if (a && papel(a) !== 'admin') { ui.filtro = a.clanId; ui.filtroDe = null; }
    location.hash = '#/inicio'; render(); toast('Senha criada! Bem-vindo, ' + user);
    return;
  }
  if (f.id === 'loginForm') {
    const err = $('#lgErr'), pw = $('#lgPass').value, user = $('#lgUser').value.trim();
    if (!sb) { err.textContent = 'Banco de dados não configurado (config.js).'; return; }
    if (!window.crypto?.subtle) { err.textContent = 'Abra o site por https.'; return; }
    err.textContent = 'Verificando…';
    const email = await emailDe(user);
    if (PRIMEIRO) {
      if (pw !== $('#lgPass2').value) { err.textContent = 'As senhas não conferem.'; return; }
      const { data, error } = await sb.auth.signUp({ email, password: pw });
      if (error || !data.session) { err.textContent = 'Não deu para criar: ' + (error?.message || 'desligue "Confirm email" no Supabase.'); return; }
      const { data: ok } = await sb.rpc('primeiro_admin', { nome: user });
      if (!ok) { await sb.auth.signOut(); PRIMEIRO = false; render(); toast('Já existe administrador. Entre com sua conta.'); return; }
      UID = data.user.id; PRIMEIRO = false;
      try { await entrarNaNuvem(); } catch (x) { err.textContent = 'Erro ao carregar os dados: ' + x.message; return; }
      ui.admTab = 'contas'; location.hash = '#/admin'; render(); toast('Administrador criado'); return;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password: pw });
    if (error) { err.textContent = 'Usuário ou senha inválidos.'; $('#lgPass').value = ''; return; }
    UID = data.user.id;
    try { await entrarNaNuvem(); } catch (x) { err.textContent = 'Erro ao carregar os dados: ' + x.message; return; }
    const a = minhaConta();
    if (!a || !sess()) { await logout(); toast('Essa conta não tem acesso. Fale com um admin.'); return; }
    if (papel(a) !== 'admin') { ui.filtro = a.clanId; ui.filtroDe = null; }
    location.hash = '#/inicio'; render(); toast('Bem-vindo, ' + a.user);
    return;
  }
  // telas do próprio membro (qualquer conta logada)
  const eu = minhaConta(), meu = meuPersonagem();
  if (f.id === 'meSenha' && eu) {
    const err = $('#meErr');
    if (fd.nova !== fd.nova2) { err.textContent = 'As senhas novas não conferem.'; return; }
    err.textContent = 'Verificando…';
    const conf = await sbAvulso().auth.signInWithPassword({ email: await emailDe(eu.user), password: fd.atual });
    if (conf.error) { err.textContent = 'Senha atual incorreta.'; return; }
    const { error } = await sb.auth.updateUser({ password: fd.nova });
    if (error) { err.textContent = 'Não deu para trocar: ' + error.message; return; }
    toast('Senha trocada'); render(); return;
  }
  if (f.id === 'meNick' && meu) {
    const novo = fd.nick.trim();
    if (!novo) return toast('Nick não pode ficar vazio');
    if (DB.membros.some(x => x.id !== meu.id && norm(x.nome) === norm(novo))) return toast('Já existe um membro com esse nick');
    DB.pedidos = DB.pedidos.filter(p => !(p.membroId === meu.id && p.status === 'pendente'));
    if (novo === meu.nome) { save('Pedido cancelado'); render(); return; }
    DB.pedidos.push({ id: uid(), tipo: 'nick', membroId: meu.id, clanId: meu.clanId, de: meu.nome, para: novo, por: eu.user, criado: Date.now(), status: 'pendente' });
    save('Pedido enviado para os admins'); render(); return;
  }
  if (f.dataset.prod && isAdmin()) {
    const c = clanById(f.dataset.prod), q = num(fd.qtd); if (!c) return;
    if (!q) return toast('Escreva quanto de fama o clã produziu');
    const antes = +c.fama || 0; c.fama = antes + q;
    DB.producao.push({ id: uid(), data: Date.now(), clanId: c.id, tipo: 'soma', qtd: q, antes, depois: c.fama, por: sess().user });
    save(`+${fmt(q)} no estoque do ${c.nome}`); render(true); return;
  }
  if (f.dataset.total && isAdmin()) {
    const c = clanById(f.dataset.total), v = num(fd.qtd); if (!c) return;
    const antes = +c.fama || 0; if (v === antes) return toast('O total já é esse');
    if (!await confirmar(`Mudar o estoque do ${c.nome} de ${fmt(antes)} para ${fmt(v)}? Fica registrado no histórico de produção.`, 'Salvar total')) return;
    c.fama = v;
    DB.producao.push({ id: uid(), data: Date.now(), clanId: c.id, tipo: 'ajuste', qtd: v - antes, antes, depois: v, por: sess().user });
    save('Total do estoque corrigido'); render(true); return;
  }
  if (f.id === 'meFama' && meu) { meu.fama = num(fd.fama); meu.famaEm = Date.now(); save('Fama atualizada'); render(); return; }
  if (f.id === 'meGab' && meu) { meu.gabinete = gabOf(fd.gabinete) ? fd.gabinete : ''; save('Gabinete atualizado'); render(); return; }
  if (f.dataset.novasenha) {
    const a = DB.admins.find(x => x.id === f.dataset.novasenha); if (!a || (a.id !== UID && !isMaster())) return;
    const { error } = a.id === UID ? await sb.auth.updateUser({ password: fd.pw }) : await sb.rpc('admin_senha', { alvo: a.id, nova: fd.pw });
    if (error) return toast('Não deu para trocar: ' + error.message);
    toast(`Senha de ${a.user} trocada`); render();
    return;
  }
  if (!isAdmin()) return;
  if (f.id === 'addMembro') {
    DB.membros.push({ id: uid(), nome: fd.nome.trim(), clanId: fd.clanId, cargoId: fd.cargoId, level: num(fd.level), ataque: 0, defesa: 0, conflito: 0, fama: 0 });
    save('Membro adicionado'); render();
  } else if (f.id === 'addCargo') {
    DB.cargos.push({ id: uid(), nome: fd.nome.trim(), icone: fd.icone, fama: num(fd.fama), lideranca: !!fd.lideranca, ordem: Math.max(0, ...DB.cargos.map(c => c.ordem)) + 1 });
    save('Cargo adicionado'); render();
  } else if (f.id === 'ytAdd') {
    if (!isAdmin()) return;
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Buscando…';
    try {
      const { data, error } = await sb.functions.invoke('youtube', { body: { url: (fd.url || '').trim() } });
      let erro = data?.erro;
      if (error && !erro) { try { erro = (await error.context?.json())?.erro; } catch (x) {} }
      if (error || erro || !data?.nome) return toast(erro || 'Não consegui buscar esse canal agora. Tente de novo.');
      if (!ytOk(data.url)) return toast('Esse link não é de um canal do YouTube');
      if (DB.youtubers.some(y => y.url === data.url)) return toast('Esse canal já está na lista');
      DB.youtubers.push({ id: uid(), url: data.url, nome: data.nome, foto: /^https:\/\//.test(data.foto || '') ? data.foto : '', handle: data.handle || '',
        inscritos: data.inscritos || '', descricao: data.descricao || '', criado: Date.now(), por: sess().user });
      save('Canal adicionado: ' + data.nome); render();
    } finally { btn.disabled = false; btn.textContent = 'Adicionar'; }
  } else if (f.id === 'addAviso') {
    const q = fd.quando ? new Date(fd.quando).getTime() : null;
    const a = { id: uid(), tipo: TIPOS[fd.tipo] ? fd.tipo : 'evento', titulo: fd.titulo.trim(), texto: (fd.texto || '').trim(),
      quando: Number.isFinite(q) ? q : null, clanId: fd.clanId || '*', criado: Date.now(), por: sess().user };
    (DB.avisos = DB.avisos || []).push(a); marcarLidos([a.id]); save('Aviso publicado'); render();
    notificar({ titulo: `${(TIPOS[a.tipo] || TIPOS.evento).ic} ${a.titulo}`, texto: a.texto || (a.quando ? '🕒 ' + quando(a.quando) : 'Novo aviso da aliança'),
      clanId: a.clanId, url: '#/avisos', tag: a.id, tipo: a.tipo });
  } else if (f.id === 'addEvento') {
    const hora = /^\d\d:\d\d$/.test(fd.hora || '') ? fd.hora : '';
    const ini = new Date(`${fd.data}T${hora || '00:00'}`).getTime();
    if (!Number.isFinite(ini)) return toast('Data inválida');
    DB.eventos.push({ id: uid(), titulo: fd.titulo.trim(), texto: (fd.texto || '').trim(), inicio: ini, diaInteiro: !hora, clanId: fd.clanId || '*', criado: Date.now(), por: sess().user });
    ui.calDia = fd.data; save('Evento adicionado'); render();
    const dia = new Date(ini).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    notificar({ titulo: '📅 Novo evento: ' + fd.titulo.trim(), texto: `${dia}${hora ? ' às ' + hora : ''}${fd.texto ? ' · ' + fd.texto.trim() : ''}`,
      clanId: fd.clanId || '*', url: '#/calendario', tag: 'ev-' + fd.data, tipo: 'evento' });
  } else if (f.id === 'guerraForm') {
    const contra = (fd.contra || '').trim();
    DB.guerra = { ativa: true, contra, desde: Date.now(), por: sess().user };
    // aviso de guerra: é ele que fica apitando até cada um ler
    DB.avisos.push({ id: uid(), tipo: 'guerra', titulo: contra ? `⚔️ GUERRA contra ${contra}!` : '⚔️ ESTAMOS EM GUERRA!', texto: 'Modo guerra ativado. Todos online e atentos aos avisos.',
      quando: Date.now(), clanId: '*', criado: Date.now(), por: sess().user });
    save('⚔️ Modo guerra ativado'); render();
    notificar({ titulo: contra ? `⚔️ GUERRA contra ${contra}!` : '⚔️ ESTAMOS EM GUERRA!', texto: 'Modo guerra ativado. Todos online e atentos aos avisos.',
      clanId: '*', url: '#/avisos', tag: 'guerra', guerra: true, tipo: 'guerra' });
  } else if (f.id === 'addConta' && isMaster()) {
    const user = fd.user.trim();
    if (DB.admins.some(a => a.user.toLowerCase() === user.toLowerCase())) return toast('Esse usuário já existe');
    const pap = ['admin', 'staff'].includes(fd.papel) ? fd.papel : 'membro';
    // personagem: o escolhido, ou o de mesmo nick
    const pm = DB.membros.find(m => m.id === fd.membroId) || DB.membros.find(m => norm(m.nome) === norm(user) && (pap === 'admin' || m.clanId === fd.clanId));
    const clan = pap === 'admin' ? null : (pm?.clanId || fd.clanId);
    toast('Criando conta…');
    if (!fd.pw) { // sem senha: cria já, e a senha é gerada depois em "Gerar senha"
      const { data: novo, error } = await sb.rpc('admin_criar_conta', { nome: user, pap, clan, membro: pm?.id || null });
      if (error) return toast('Não deu para criar: ' + error.message);
      if (pap === 'staff') await sb.from('contas').update({ papel: 'staff' }).eq('id', novo);
      await baixarContas(); toast(`Conta de ${pap} criada (sem senha ainda)`); render(); return;
    }
    const { data, error } = await sbAvulso().auth.signUp({ email: await emailDe(user), password: fd.pw });
    if (error || !data.user) return toast('Não deu para criar: ' + (error?.message || 'erro desconhecido'));
    const { error: e2 } = await sb.from('contas').insert({ id: data.user.id, usuario: user, papel: pap,
      clan_id: clan, membro_id: pm?.id || null });
    if (e2) return toast('Não deu para criar: ' + e2.message);
    await baixarContas(); toast(`Conta de ${pap} criada`); render();
  }
});

// sem internet (ou o banco demorou): continua logado com o que está no aparelho e tenta de novo sozinho
let tReconectar = null, espera = 3000, conectado = false;
async function reconectar() {
  clearTimeout(tReconectar);
  if (!sb || !UID || conectado) return;
  try { await entrarNaNuvem(); conectado = true; espera = 3000; render(true); }
  catch (e) { tReconectar = setTimeout(reconectar, espera); espera = Math.min(espera * 2, 60000); }
}
addEventListener('online', reconectar);
document.addEventListener('visibilitychange', () => { if (!document.hidden) reconectar(); });
async function iniciar() {
  if (sb) {
    let session = null;
    try { session = (await sb.auth.getSession()).data.session; } catch (e) {}
    // o token venceu e a renovação falhou por falta de internet: a sessão continua guardada, então segue logado
    if (!session) { try { const t = JSON.parse(localStorage.getItem(`sb-${new URL(CFG.url).hostname.split('.')[0]}-auth-token`) || 'null'); if (t?.user?.id) session = { user: t.user }; } catch (e) {} }
    if (session) {
      UID = session.user.id;
      try { await entrarNaNuvem(); conectado = true; }
      catch (e) {
        const eu = euGuardado();
        if (eu) { DB.admins = [eu]; toast('Sem conexão: tentando de novo…', 4000); }
        tReconectar = setTimeout(reconectar, espera);
      }
    }
    if (!sess() && conectado) UID = null; // a conta foi apagada ou ficou sem clã
    if (!UID) { try { const { data } = await sb.rpc('tem_admin'); PRIMEIRO = data === false; } catch (e) { toast('Sem conexão com o banco de dados'); } }
    sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && UID) { UID = null; conectado = false; DB.admins = []; try { localStorage.removeItem(EU); } catch (e) {} render(); } });
  }
  PRONTO = true; render();
}
render(); iniciar();
if (['localhost', '127.0.0.1'].includes(location.hostname)) { const s = document.createElement('script'); s.src = 'gabinetes.js?v=' + Date.now(); s.onload = () => render(); document.head.appendChild(s); }
})();
