/* RPG Nexus — índice de habilidades, bônus automáticos e ataques com arma (F&M) */
(function () {
  'use strict';
  const CAT = window.FM_HABILIDADES || [];
  const porId = new Map(CAT.map(a => [a.id, a]));
  const el = id => document.getElementById(id);
  const num = v => parseInt(String(v).replace(/[^\d-]/g, ''), 10) || 0;
  const sinal = n => (n >= 0 ? '+' : '') + n;
  const nivel = () => Math.max(1, num(el('nivel-valor').value));
  const treino = () => 1 + Math.ceil(nivel() / 4);
  const marcos = lista => lista.filter(x => nivel() >= x).length;
  const modAttr = a => { const e = el(a + '-mod'); return e ? num(e.innerText) : 0; };
  const soLeitura = new URLSearchParams(location.search).get('ro') === '1';
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

  /* ---------- bônus automáticos ----------
     Cada efeito: [rótulo, ligadoPorPadrão, () => ({chave: valor})].
     Efeitos que dependem de situação começam desligados. */
  const todasCD = v => ({ cd: v });
  const BONUS = {
    'Atenção Infalível': [['+5 Atenção', 1, () => ({ atencao: 5 })]],
    'Técnicas de Reação Rápida': [['+5 Iniciativa', 1, () => ({ iniciativa: 5 })]],
    'Robustez Aprimorada': [['PV máximo + nível e +2 Fortitude', 1, () => ({ pv: nivel(), fort: 2 })]],
    'Implemento Marcial': [['CD +2 (níveis 8 e 16: +1)', 1, () => todasCD(2 + marcos([8, 16]))]],
    'Implemento Celeste': [['CD +2 (níveis 8 e 16: +1)', 1, () => todasCD(2 + marcos([8, 16]))]],
    'Gosto pela Luta': [
      ['Fortitude +1 (cresce com o nível)', 1, () => ({ fort: 1 + marcos([9, 13, 17]) })],
      ['Desarmado/arma marcial: acerto +2 e dano +1', 0, () => ({ acerto: 2 + marcos([8, 12, 16, 20]), dano: 1 + marcos([9, 13, 17]) })]],
    'Repertório do Especialista': [
      ['Estilo Defensivo: Defesa', 0, () => ({ defesa: 2 + marcos([4, 8, 12, 16]) })],
      ['Estilo do Duelista (uma mão livre): acerto e dano', 0, () => ({ acerto: 1 + marcos([8, 16]), dano: 2 + marcos([4, 8, 12, 16]) })],
      ['Estilo Distante (armas à distância): acerto e dano', 0, () => ({ acertoDist: 1 + marcos([8, 16]), danoDist: 2 + marcos([4, 8, 12, 16]) })]],
    'Assumir Postura': [
      ['Postura do Sol: acerto +2, Defesa −4', 0, () => ({ acerto: 2, defesa: -4 })],
      ['Postura da Lua: Defesa +3, acerto −4', 0, () => ({ defesa: 3, acerto: -4 })],
      ['Postura da Terra: treino em Fortitude', 0, () => ({ fort: treino() })]],
    'Olhar Preciso': [['Ataques amaldiçoados +2 (cresce a cada 4 níveis)', 1, () => ({ acertoAmal: 2 + Math.floor((nivel() - 4 > 0 ? nivel() - 4 : 0) / 4) })]],
    'Foco Amaldiçoado': [
      ['Foco Economia: PE máximo + treino', 0, () => ({ pe: treino() })],
      ['Foco Refino: metade do treino nas CDs e ataque amaldiçoado', 0, () => ({ cd: Math.floor(treino() / 2), acertoAmal: Math.floor(treino() / 2) })]],
    'Energia Inacabável': [['PE máximo + metade do nível', 1, () => ({ pe: Math.floor(nivel() / 2) })]],
    'Raio Negro': [['PE máximo + nível (depois do 1º Kokusen)', 0, () => ({ pe: nivel() })]],
    'Esquiva Sobre-humana': [['Defesa e Reflexos +1 (níveis 9 e 16: +1)', 1, () => { const v = 1 + marcos([9, 16]); return { defesa: v, refl: v }; }]],
    'Ataque Furtivo': [['Versatilidade: +1 em todas as perícias (+2 no nível 10)', 1, () => ({ pericias: 1 + marcos([10]) })]],
    'Corpo de Aço': [['PV máximo + valor de Constituição', 1, () => ({ pv: num(el('con-valor').value) })]],
    'Corpo Supremo': [['Defesa +4 e deslocamento +3 m', 1, () => ({ defesa: 4, desloc: 3 })]],
    'Seja Água': [['Deslocamento +3 m', 1, () => ({ desloc: 3 })]],
    'Mobilidade Avançada': [['Deslocamento +3 m', 1, () => ({ desloc: 3 })]],
    'Características: Restringido': [['Deslocamento +3 m', 1, () => ({ desloc: 3 })]],
    'Aura Maciça': [['Defesa + nível de aptidão em Aura', 1, () => ({ defesa: num(campoAptidaoAura()) })]],
    'Guarda Viva': [['Defesa +1 por invocação próxima (1 invocação)', 0, () => ({ defesa: 1 })]],
    'Presença Suprimida': [['Furtividade +2', 1, () => ({ 'per:furt': 2 })]],
    'Existência Imperceptível': [['Furtividade +2', 1, () => ({ 'per:furt': 2 })]],
    'Extensão do Corpo': [['Acerto corpo a corpo +2', 1, () => ({ acertoCac: 2 })]],
    'Brutalidade': [['Em Brutalidade: acerto corpo a corpo +2 e dano +2', 0, () => ({ acertoCac: 2, danoCac: 2 })]],
    'Técnicas de Empunhadura Dupla': [['Defesa +1 (arma em cada mão)', 0, () => ({ defesa: 1 })]],
    'Técnicas de Arremesso': [['Armas de arremesso: acerto +2, dano +3', 0, () => ({ acertoDist: 2, danoDist: 3 })]],
    'Adepto de Briga': [['Sem arma de pugilato: acerto desarmado +3', 0, () => ({ acertoCac: 3 })]]
  };
  function campoAptidaoAura() {
    const item = [...document.querySelectorAll('.nivel-aptidao-item')].find(i => /aura/i.test(i.textContent));
    return item?.querySelector('input,select')?.value || 0;
  }

  const COM_ID = '.habilidade-card[data-cat], .aptidao-card[data-cat]';
  const efeitosDe = card => {
    const a = porId.get(card.dataset.cat);
    return a ? (BONUS[a.t] || []) : [];
  };
  const ligados = card => {
    const salvo = card.dataset.fx;
    return efeitosDe(card).map((e, i) => salvo && salvo[i] !== undefined ? salvo[i] === '1' : !!e[1]);
  };
  function somar() {
    const s = {}, usados = new Set();
    document.querySelectorAll(COM_ID).forEach(card => {
      if (usados.has(card.dataset.cat)) return; // habilidade repetida não soma duas vezes
      usados.add(card.dataset.cat);
      const on = ligados(card);
      efeitosDe(card).forEach((e, i) => {
        if (on[i]) for (const [k, v] of Object.entries(e[2]())) s[k] = (s[k] || 0) + v;
      });
    });
    return s;
  }
  let B = {};

  /* Soma o bônus em cima do valor que a ficha calculou */
  function ajustar(id, extra, comSinal) {
    const e = el(id);
    if (!e) return;
    if (extra) {
      const v = num(e.innerText) + extra;
      e.innerText = comSinal ? sinal(v) : v;
      e.title = 'Inclui ' + sinal(extra) + ' de habilidades';
    } else e.removeAttribute('title');
  }
  function envolver(nome, depois) {
    const original = window[nome];
    window[nome] = function (...args) { const r = original.apply(this, args); depois(...args); return r; };
  }
  envolver('calcularPericia', p => ajustar(p + '-total', (B.pericias || 0) + (B['per:' + p] || 0), true));
  envolver('calcularResistencia', r => ajustar(r + '-total', B[r] || 0, true));
  envolver('calcularAtaque', t => {
    const k = { cac: 'acertoCac', dist: 'acertoDist', amal: 'acertoAmal' }[t];
    ajustar(t + '-total', (B.acerto || 0) + (B[k] || 0), true);
    atualizarAtaques();
  });
  envolver('calcularDefesa', () => {
    ajustar('defesa-total', B.defesa || 0, false);
    const f = el('defesa-formula');
    if (f && B.defesa) f.innerText += ` ${B.defesa > 0 ? '+' : '−'} ${Math.abs(B.defesa)} (Hab.)`;
  });
  envolver('calcularAtenção', () => ajustar('atencao-total', B.atencao || 0, false));
  envolver('calcularIniciativa', () => ajustar('iniciativa-total', B.iniciativa || 0, true));
  envolver('calcularCDEspecializacao', () => ajustar('cd-espec-total', B.cd || 0, false));
  envolver('calcularCDAmaldicoado', () => ajustar('cd-amal-total', B.cd || 0, false));

  /* PV, PE e deslocamento são campos digitados: aplica só a diferença e guarda o quanto foi somado */
  let aplicado = { pv: 0, pe: 0, desloc: 0 };
  function aplicarCampos() {
    for (const [chave, id] of [['pv', 'pv-max'], ['pe', 'pe-max'], ['desloc', 'desloc-valor']]) {
      const novo = B[chave] || 0, dif = novo - aplicado[chave], campo = el(id);
      if (!dif || !campo) continue;
      const texto = String(campo.value);
      const atual = parseFloat(texto.replace(',', '.')) || 0;
      campo.value = chave === 'desloc' ? String(atual + dif).replace('.', ',') + 'm' : Math.max(0, atual + dif);
      aplicado[chave] = novo;
    }
  }
  function recalcular() {
    if (typeof carregando !== 'undefined' && carregando) return;
    B = somar();
    aplicarCampos();
    window.atualizarTudo();
    pintarCartoes();
  }

  /* ---------- cartões de habilidade ---------- */
  function pintarCartoes() {
    document.querySelectorAll(COM_ID).forEach(card => {
      const a = porId.get(card.dataset.cat);
      if (!a) return;
      let info = card.querySelector('.fm-info');
      if (!info) {
        info = h('div', 'fm-info');
        card.querySelector('.habilidade-header, .aptidao-header').after(info);
      }
      const on = ligados(card), efeitos = efeitosDe(card);
      const assinatura = [a.id, on.join(), nivel()].join('|');
      if (info.dataset.sig === assinatura) return;
      info.dataset.sig = assinatura;
      info.textContent = '';
      info.append(h('span', 'fm-tag', `${a.g}${a.n ? ' · nível ' + a.n : ''} · pág. ${a.p}`));
      if (a.r) info.append(h('span', 'fm-req', 'Requisito: ' + a.r));
      if (a.n > nivel()) info.append(h('span', 'fm-aviso', `⚠ Exige nível ${a.n}`));
      efeitos.forEach((e, i) => {
        const l = h('label', 'fm-fx'), c = h('input');
        c.type = 'checkbox'; c.checked = on[i]; c.disabled = soLeitura;
        c.addEventListener('change', () => {
          const v = ligados(card).map(x => x ? '1' : '0'); v[i] = c.checked ? '1' : '0';
          card.dataset.fx = v.join('');
          recalcular(); window.salvarFicha(true);
        });
        l.append(c, document.createTextNode(' ⚡ ' + e[0]));
        info.append(l);
      });
    });
  }
  function novoCartao(a) {
    const apt = a.c === 'Aptidão';
    const tipo = apt ? 'aptidao' : 'habilidade';
    const lista = el(apt ? 'lista-aptidoes-amaldicoadas' : 'lista-habilidades');
    // aproveita um cartão vazio em vez de deixar sobras
    let card = [...lista.querySelectorAll(`.${tipo}-card:not([data-cat])`)].find(c =>
      !c.querySelector(`.${tipo}-nome`).value && !c.querySelector('textarea').value);
    if (!card) {
      const antes = carregando; carregando = true;
      (apt ? window.adicionarAptidaoAmaldicoada : window.adicionarHabilidade)();
      carregando = antes;
      card = [...lista.querySelectorAll(`.${tipo}-card`)].pop();
    }
    card.dataset.cat = a.id;
    card.querySelector(`.${tipo}-nome`).value = a.t;
    card.querySelector('textarea').value = a.d;
    recalcular();
    window.salvarFicha(true);
  }

  /* ---------- salvar e carregar ---------- */
  const coletarOriginal = window.coletarDadosFicha;
  window.coletarDadosFicha = function () {
    const d = coletarOriginal.apply(this, arguments);
    document.querySelectorAll('.habilidade-card').forEach((card, i) => {
      if (card.dataset.cat && d.habilidades[i]) { d.habilidades[i].id = card.dataset.cat; d.habilidades[i].fx = card.dataset.fx || ''; }
    });
    document.querySelectorAll('.tabela-ataques tbody tr').forEach((tr, i) => {
      if (d.tabelaAtaques[i]) d.tabelaAtaques[i].base = tr.querySelector('.atq-base').value;
    });
    document.querySelectorAll('.aptidao-card').forEach((card, i) => {
      if (card.dataset.cat && d.aptidoes[i]) { d.aptidoes[i].id = card.dataset.cat; d.aptidoes[i].fx = card.dataset.fx || ''; }
    });
    d.autoAplicado = { ...aplicado };
    return d;
  };
  const preencherOriginal = window.preencherFicha;
  window.preencherFicha = function (dados) {
    if (!dados) return;
    const antes = carregando; carregando = true;
    garantirLinhas((dados.tabelaAtaques || []).length);
    preencherOriginal.apply(this, arguments);
    for (const [seletor, itens] of [['.habilidade-card', dados.habilidades], ['.aptidao-card', dados.aptidoes]]) {
      const cards = document.querySelectorAll(seletor);
      (itens || []).forEach((item, i) => {
        if (item.id && cards[i]) { cards[i].dataset.cat = item.id; if (item.fx) cards[i].dataset.fx = item.fx; }
      });
    }
    document.querySelectorAll('.tabela-ataques tbody tr').forEach((tr, i) => {
      const a = (dados.tabelaAtaques || [])[i];
      // fichas antigas: quem já tinha o acerto escrito continua rolando só aquele valor
      tr.querySelector('.atq-base').value = a?.base ?? (String(a?.bonus || '').trim() ? 'nenhum' : 'cac');
    });
    aplicado = { pv: 0, pe: 0, desloc: 0, ...(dados.autoAplicado || {}) };
    carregando = antes;
    B = somar(); aplicarCampos(); window.atualizarTudo(); pintarCartoes();
  };

  /* ---------- ataques: atributo de acerto + bônus da arma ---------- */
  const BASES = [['cac', 'Corpo a corpo'], ['cacdes', 'Corpo a corpo (DES)'], ['dist', 'A distância'], ['amal', 'Amaldiçoado'], ['nenhum', 'Só o bônus']];
  function prepararLinha(tr) {
    if (tr.querySelector('.atq-base')) return;
    const td = tr.querySelectorAll('input')[1].closest('td');
    const bonus = td.querySelector('input');
    bonus.placeholder = 'Arma +0';
    bonus.setAttribute('aria-label', 'Bônus da arma');
    const sel = h('select', 'atq-base');
    sel.setAttribute('aria-label', 'Acerto com');
    BASES.forEach(([v, t]) => { const o = h('option', '', t); o.value = v; sel.append(o); });
    td.prepend(sel);
    td.append(h('span', 'atq-total'));
  }
  function garantirLinhas(n) {
    const corpo = document.querySelector('.tabela-ataques tbody');
    while (corpo.rows.length < n) {
      const tr = corpo.rows[0].cloneNode(true);
      tr.querySelectorAll('input').forEach(i => { i.value = ''; });
      tr.querySelector('.atq-base').value = 'cac';
      corpo.append(tr);
    }
  }
  function valorBase(base) {
    if (base === 'nenhum') return null;
    if (base === 'cacdes') {
      const attr = el('cac-attr')?.value || 'for';
      return num(el('cac-total').innerText) - modAttr(attr) + modAttr('des');
    }
    return num(el(base + '-total').innerText);
  }
  function acertoDe(tr) {
    const base = tr.querySelector('.atq-base').value;
    let arma = tr.querySelectorAll('input')[1].value.replace(/\s/g, '');
    const v = valorBase(base);
    if (v === null) return { expr: arma, ok: true };
    if (arma && !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/i.test(arma)) return { ok: false };
    if (arma && !/^[+-]/.test(arma)) arma = '+' + arma;
    if (/^[+-]\d+$/.test(arma)) return { expr: sinal(v + num(arma)), ok: true };
    return { expr: sinal(v) + arma, ok: true };
  }
  function atualizarAtaques() {
    document.querySelectorAll('.tabela-ataques tbody tr').forEach(tr => {
      const saida = tr.querySelector('.atq-total');
      if (!saida) return;
      const i = tr.querySelectorAll('input');
      const vazio = !i[0].value && !i[1].value && !i[2].value;
      const r = acertoDe(tr);
      saida.textContent = vazio || !r.ok || !r.expr ? '' : 'Acerto: ' + r.expr;
    });
  }
  // o clique em "Atacar" passa por aqui antes do tratamento original
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-atq]');
    if (!b) return;
    ev.stopPropagation();
    const tr = b.closest('tr'), i = tr.querySelectorAll('input'), base = tr.querySelector('.atq-base').value;
    const r = acertoDe(tr);
    if (!r.ok) return window.toast('!', 'Confira o bônus da arma (ex.: +2 ou +1d4)');
    let dano = i[2].value.trim();
    const tipo = base === 'cacdes' ? 'Cac' : { cac: 'Cac', dist: 'Dist', amal: 'Amal' }[base];
    const extra = tipo ? (B.dano || 0) + (B['dano' + tipo] || 0) : 0;
    if (dano && extra) dano += sinal(extra);
    window.rolarAtaque(i[0].value || 'Ataque', r.expr, dano);
    window.salvarFicha(true);
  }, true);
  document.querySelector('.tabela-ataques').addEventListener('input', atualizarAtaques);
  document.querySelector('.tabela-ataques').addEventListener('change', atualizarAtaques);

  /* ---------- índice de habilidades ---------- */
  const ABAS = [['Classe', 'Habilidades de classe'], ['Talento', 'Talentos gerais'], ['DeOrigem', 'Talentos de origem'], ['Aptidão', 'Aptidões amaldiçoadas'], ['Origem', 'Origens e clãs']];
  const abaDe = a => a.c === 'Talento' ? (a.g === 'Gerais' ? 'Talento' : 'DeOrigem') : ['Base', 'Extra', 'Classe'].includes(a.c) ? 'Classe' : a.c;
  const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let aba = 'Classe', modal, lista, busca, grupo, soNivel, contagem;

  function montarModal() {
    modal = h('div', 'fm-modal');
    const caixa = h('div', 'fm-caixa');
    caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true'); caixa.setAttribute('aria-label', 'Índice de habilidades');
    const topo = h('div', 'fm-topo');
    const fechar = h('button', 'fm-fechar', '✕'); fechar.type = 'button'; fechar.setAttribute('aria-label', 'Fechar');
    fechar.onclick = () => modal.classList.remove('aberto');
    topo.append(h('h3', '', 'Índice de habilidades'), fechar);
    const abas = h('div', 'fm-abas');
    ABAS.forEach(([k, t]) => {
      const b = h('button', k === aba ? 'on' : '', t); b.type = 'button';
      b.onclick = () => { aba = k; abas.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); grupos(); listar(); };
      abas.append(b);
    });
    const filtros = h('div', 'fm-filtros');
    busca = h('input'); busca.type = 'search'; busca.placeholder = 'Buscar por nome, efeito ou requisito…';
    grupo = h('select'); grupo.setAttribute('aria-label', 'Grupo');
    const rot = h('label', 'fm-fx'); soNivel = h('input'); soNivel.type = 'checkbox';
    rot.append(soNivel, document.createTextNode(' Só até o meu nível'));
    busca.oninput = listar; grupo.onchange = listar; soNivel.onchange = listar;
    filtros.append(busca, grupo, rot);
    contagem = h('div', 'fm-contagem');
    lista = h('div', 'fm-lista');
    caixa.append(topo, abas, filtros, contagem, lista);
    modal.append(caixa);
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('aberto'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.remove('aberto'); });
    // o índice não precisa disparar o salvamento automático da ficha
    ['input', 'change'].forEach(t => modal.addEventListener(t, e => e.stopPropagation()));
    document.body.append(modal);
  }
  function grupos() {
    const nomes = [...new Set(CAT.filter(a => abaDe(a) === aba).map(a => a.g))];
    grupo.textContent = '';
    const todos = h('option', '', 'Todos'); todos.value = ''; grupo.append(todos);
    nomes.forEach(n => grupo.append(h('option', '', n)));
    grupo.hidden = nomes.length < 2;
    if (aba === 'Classe') {
      const esp = semAcento(document.querySelector('.info-primaria input[placeholder="Ex: Combate"]')?.value || '').trim();
      const achado = esp && nomes.find(n => semAcento(n).includes(esp) || esp.includes(semAcento(n)));
      if (achado) grupo.value = achado;
    }
  }
  function listar() {
    const q = semAcento(busca.value.trim()), g = grupo.value, lv = nivel();
    const tem = new Set([...document.querySelectorAll(COM_ID)].map(c => c.dataset.cat));
    const itens = CAT.filter(a => abaDe(a) === aba && (!g || a.g === g) && (!soNivel.checked || a.n <= lv) &&
      (!q || semAcento(a.t + ' ' + a.r + ' ' + a.d).includes(q)))
      .sort((x, y) => x.g.localeCompare(y.g, 'pt') || x.n - y.n || x.t.localeCompare(y.t, 'pt'));
    if (q) itens.sort((x, y) => semAcento(y.t).includes(q) - semAcento(x.t).includes(q));
    contagem.textContent = itens.length + (itens.length === 1 ? ' habilidade' : ' habilidades') +
      (aba === 'Aptidão' ? ' · ao adicionar, vão para a aba Perfil Amaldiçoado' : '');
    lista.textContent = '';
    itens.forEach(a => {
      const item = h('details', 'fm-item'), cab = h('summary');
      const nome = h('span', 'fm-nome', a.t);
      if (BONUS[a.t]) nome.append(h('em', '', ' ⚡ bônus automático'));
      const meta = h('span', 'fm-tag', `${a.g}${a.c === 'Base' ? ' · habilidade base' : ''}${a.n ? ' · nível ' + a.n : ''}`);
      const add = h('button', 'fm-add', tem.has(a.id) ? '✓ Na ficha' : '+ Adicionar'); add.type = 'button';
      add.disabled = soLeitura || tem.has(a.id);
      add.onclick = e => { e.preventDefault(); e.stopPropagation(); novoCartao(a); add.textContent = '✓ Na ficha'; add.disabled = true; };
      const txt = h('span', 'fm-cab'); txt.append(nome, meta);
      if (a.r) txt.append(h('span', 'fm-req', 'Requisito: ' + a.r));
      if (a.n > lv) txt.append(h('span', 'fm-aviso', `⚠ Seu nível é ${lv}`));
      cab.append(txt, add);
      item.append(cab, h('p', '', a.d), h('span', 'fm-tag', 'Livro, pág. ' + a.p));
      lista.append(item);
    });
    if (!itens.length) lista.append(h('p', 'fm-contagem', 'Nada encontrado com esses filtros.'));
  }
  function abrirIndice() {
    if (!modal) montarModal();
    grupos(); listar();
    modal.classList.add('aberto');
    busca.focus();
  }

  /* ---------- montagem ---------- */
  const css = h('style');
  css.textContent = `
  .fm-abrir{background:var(--accent)!important;color:#fff!important;border-color:var(--accent)!important;margin-bottom:12px;font-size:13px!important}
  .fm-modal{position:fixed;inset:0;background:#05040bd9;z-index:80;display:none;align-items:center;justify-content:center;padding:10px}
  .fm-modal.aberto{display:flex}
  .fm-caixa{width:min(820px,100%);height:min(92vh,900px);display:flex;flex-direction:column;gap:9px;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:16px;padding:14px}
  .fm-topo{display:flex;justify-content:space-between;align-items:center}.fm-topo h3{margin:0}
  .fm-abas{display:flex;gap:6px;flex-wrap:wrap}.fm-abas button.on{background:var(--accent);color:#fff;border-color:var(--accent)}
  .fm-filtros{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.fm-filtros input[type=search]{flex:2 1 220px;width:auto}.fm-filtros select{flex:1 1 150px;width:auto}
  .fm-contagem{font-size:12px;color:var(--muted)}
  .fm-lista{overflow:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:7px}
  .fm-item{border:1px solid var(--line);border-radius:11px;background:var(--panel2);padding:9px 11px;flex:0 0 auto}
  .fm-item summary{display:flex;gap:10px;align-items:center;cursor:pointer;list-style:none}
  .fm-item summary::-webkit-details-marker{display:none}
  .fm-cab{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}.fm-nome{font-weight:800}.fm-nome em{color:var(--good);font-size:11px;font-style:normal}
  .fm-item p{white-space:pre-line;font-size:13px;line-height:1.55;margin:9px 0}
  .fm-add{flex:0 0 auto}
  .fm-tag{font-size:11px;color:var(--muted)}.fm-req{font-size:11px;color:var(--accent2)}.fm-aviso{font-size:11px;color:var(--danger)}
  .fm-info{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;padding:4px 10px 6px}
  .fm-fx{display:inline-flex;gap:5px;align-items:center;text-transform:none;letter-spacing:0;font-size:12px;color:var(--text);margin:0;font-weight:600}.fm-fx input{width:auto}
  .fm-info .fm-fx{flex-basis:100%}
  .habilidade-descricao textarea,.aptidao-card[data-cat] textarea{min-height:170px}
  .atq-base{font-size:11px;padding:5px;margin-bottom:4px;min-width:120px}
  .atq-total{display:block;font-size:11px;color:var(--good);font-weight:800;margin-top:3px}
  .fm-mais{margin-top:9px}`;
  document.head.append(css);

  document.querySelectorAll('.tabela-ataques tbody tr').forEach(prepararLinha);
  const th = document.querySelectorAll('.tabela-ataques thead th')[1];
  if (th) th.textContent = 'ACERTO + ARMA';
  const mais = h('button', 'fm-mais', '+ Adicionar ataque'); mais.type = 'button';
  mais.onclick = () => { garantirLinhas(document.querySelector('.tabela-ataques tbody').rows.length + 1); window.salvarFicha(true); };
  document.querySelector('.tabela-ataques').after(mais);

  const listaHab = el('lista-habilidades');
  const abrir = h('button', 'fm-abrir', '📚 Índice de habilidades'); abrir.type = 'button';
  abrir.onclick = abrirIndice;
  listaHab.before(abrir);
  const vigia = new MutationObserver(muts => {
    if (muts.some(m => [...m.removedNodes].some(n => n.dataset?.cat))) recalcular();
  });
  [listaHab, el('lista-aptidoes-amaldicoadas')].forEach(l => vigia.observe(l, { childList: true }));
  el('nivel-valor').addEventListener('change', recalcular);
  el('nivel-valor').addEventListener('input', recalcular);
  el('con-valor')?.addEventListener('change', recalcular);
  document.querySelector('.nivel-aptidao-item')?.parentElement.addEventListener('change', recalcular);
})();
