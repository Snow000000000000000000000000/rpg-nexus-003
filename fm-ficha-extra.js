/* RPG Nexus — índice de habilidades, bônus automáticos e ataques com arma (F&M) */
(function () {
  'use strict';
  const CAT = (window.FM_HABILIDADES || []).concat(window.FM_ITENS || []);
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
  const penalDes = v => ({ 'per:acr': v, 'per:furt': v, 'per:prs': v });
  const atributo = (a, nome) => [[`${nome} +2 (máx. 30)`, 1, () => ({ ['a:' + a]: 2 })]];
  const BONUS = {
    /* itens */
    'Uniforme: Revestimento Leve': [['Vestindo: Defesa +2', 1, () => ({ defesa: 2 })]],
    'Uniforme: Revestimento Médio': [['Vestindo: Defesa +4, perícias de Destreza −2', 1, () => ({ defesa: 4, ...penalDes(-2) })]],
    'Uniforme: Revestimento Robusto': [['Vestindo: Defesa +6, perícias de Destreza −4', 1, () => ({ defesa: 6, ...penalDes(-4) })]],
    'Uniforme: Sob Medida': [['Vestindo: Defesa +1, Acrobacia e Furtividade +2', 1, () => ({ defesa: 1, 'per:acr': 2, 'per:furt': 2 })]],
    'Escudo Leve': [['Empunhando: perícias de Destreza −1', 1, () => penalDes(-1)]],
    'Escudo Médio': [['Empunhando: perícias de Destreza −2', 1, () => penalDes(-2)]],
    'Escudo Pesado': [['Empunhando: perícias de Destreza −4', 1, () => penalDes(-4)]],
    'Chaveiro Canalizador': [['CD Amaldiçoada +1', 1, () => ({ cdAmal: 1 })]],
    'Amuleto do Vislumbre': [['Percepção +2', 1, () => ({ 'per:pcp': 2 })]],
    'Bracelete do Vigor': [['PV máximo +10', 1, () => ({ pv: 10 })]],
    'Ombreiras do Vigor Superior': [['PV máximo +20', 1, () => ({ pv: 20 })]],
    'Anéis do Conhecimento': atributo('sab', 'Sabedoria'),
    'Bracelete da Força': atributo('for', 'Força'),
    'Cinturão do Inabalável': atributo('con', 'Constituição'),
    'Faixas Céleres': atributo('des', 'Destreza'),
    'Ornamento Fascinante': atributo('pre', 'Presença'),
    'Pingente do Intelecto': atributo('int', 'Inteligência'),
    /* habilidades, talentos e aptidões */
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

  const COM_ID = '.habilidade-card[data-cat], .aptidao-card[data-cat], .tabela-inventario tbody tr[data-cat]';
  const efeitosDe = card => {
    const a = porId.get(card.dataset.cat);
    return a ? (BONUS[a.t] || []) : [];
  };
  const ligados = card => {
    const salvo = card.dataset.fx;
    return efeitosDe(card).map((e, i) => salvo && salvo[i] !== undefined ? salvo[i] === '1' : !!e[1]);
  };
  let FONTES = {};
  function somar() {
    const s = {}, usados = new Set();
    let uniforme = false;
    FONTES = {};
    document.querySelectorAll(COM_ID).forEach(card => {
      if (usados.has(card.dataset.cat)) return; // a mesma coisa repetida não soma duas vezes
      usados.add(card.dataset.cat);
      const a = porId.get(card.dataset.cat);
      const on = ligados(card);
      if (a?.g === 'Uniformes' && on.some(Boolean)) {
        if (uniforme) return; // só dá para vestir um uniforme
        uniforme = true;
      }
      efeitosDe(card).forEach((e, i) => {
        if (!on[i]) return;
        for (const [k, v] of Object.entries(e[2]())) {
          if (!v) continue;
          s[k] = (s[k] || 0) + v;
          (FONTES[k] = FONTES[k] || []).push({ nome: a.t, valor: v });
        }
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
    }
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
  envolver('calcularCDAmaldicoado', () => ajustar('cd-amal-total', (B.cd || 0) + (B.cdAmal || 0), false));

  /* PV, PE, deslocamento e atributos são campos digitados: aplica só a diferença e guarda o quanto foi somado */
  const ATRS = ['for', 'des', 'con', 'int', 'sab', 'pre'];
  const CAMPOS = [['pv', 'pv-max'], ['pe', 'pe-max'], ['desloc', 'desloc-valor'], ...ATRS.map(a => ['a:' + a, a + '-valor'])];
  let aplicado = {};
  function aplicarCampos() {
    for (const [chave, id] of CAMPOS) {
      const novo = B[chave] || 0, dif = novo - (aplicado[chave] || 0), campo = el(id);
      if (!dif || !campo) continue;
      const atual = parseFloat(String(campo.value).replace(',', '.')) || 0;
      campo.value = chave === 'desloc' ? String(atual + dif).replace('.', ',') + 'm' : Math.max(0, atual + dif);
      aplicado[chave] = novo;
    }
  }
  function aplicarTudo() {
    B = somar(); aplicarCampos();
    B = somar(); aplicarCampos(); // alguns bônus dependem de um atributo que acabou de mudar
    window.atualizarTudo();
    window.calcularEspacosOcupados();
    pintarCartoes(); pintarBonus(); atualizarFeiticos();
  }
  function recalcular() {
    if (typeof carregando !== 'undefined' && carregando) return;
    aplicarTudo();
  }

  /* ---------- número verde ao lado do campo manual ---------- */
  const NOMES = { defesa: 'Defesa', atencao: 'Atenção', iniciativa: 'Iniciativa', pv: 'PV máximo', pe: 'PE máximo', desloc: 'Deslocamento (m)', cd: 'CD', cdAmal: 'CD Amaldiçoada', pericias: 'Perícias', fort: 'Fortitude', refl: 'Reflexos', vont: 'Vontade', ast: 'Astúcia', acerto: 'Acerto', acertoCac: 'Acerto corpo a corpo', acertoDist: 'Acerto à distância', acertoAmal: 'Acerto amaldiçoado', dano: 'Dano', danoCac: 'Dano corpo a corpo', danoDist: 'Dano à distância' };
  const PERICIAS = ['atl', 'acr', 'furt', 'prs', 'fei', 'his', 'inves', 'ofi1', 'ofi2', 'tec', 'dir', 'intu', 'med', 'ocu', 'pcp', 'scia', 'eng', 'inti', 'pce', 'pao'];
  function alvos() {
    return [
      ...PERICIAS.map(p => [p + '-outros', ['pericias', 'per:' + p]]),
      ...['ast', 'fort', 'refl', 'vont', 'intg-res'].map(x => [x + '-outros', [x]]),
      ['cac-outros', ['acerto', 'acertoCac']], ['dist-outros', ['acerto', 'acertoDist']], ['amal-outros', ['acerto', 'acertoAmal']],
      ['def-outros', ['defesa']], ['atencao-outros', ['atencao']], ['iniciativa-outros', ['iniciativa']],
      ['cd-espec-outros', ['cd']], ['cd-amal-outros', ['cd', 'cdAmal']],
      ['pv-max', ['pv'], true], ['pe-max', ['pe'], true], ['desloc-valor', ['desloc'], true],
      ...ATRS.map(a => [a + '-valor', ['a:' + a], true])
    ];
  }
  const fontesDe = chaves => chaves.flatMap(k => (FONTES[k] || []).map(f => ({ ...f, k })));
  function selo(fontes, incluido, rotulo) {
    const total = fontes.reduce((t, f) => t + f.valor, 0);
    const s = h('span', 'fm-selo' + (total < 0 ? ' neg' : ''), rotulo || sinal(total));
    const q = h('span', 'fm-q', '?');
    q.setAttribute('role', 'button'); q.tabIndex = 0;
    q.setAttribute('aria-label', 'Ver o que está somando ' + sinal(total));
    const abrirBalao = e => { e.preventDefault(); e.stopPropagation(); balao(q, fontes, incluido); };
    q.addEventListener('click', abrirBalao);
    q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') abrirBalao(e); });
    s.append(q);
    return s;
  }
  let caixaBalao = null;
  const fecharBalao = () => { caixaBalao?.remove(); caixaBalao = null; };
  function balao(ancora, fontes, incluido) {
    fecharBalao();
    const b = h('div', 'fm-balao');
    b.append(h('strong', '', 'Somando automaticamente'));
    fontes.forEach(f => {
      const l = h('div', 'fm-linha');
      const nome = NOMES[f.k] || (f.k.startsWith('a:') ? 'Atributo' : 'Perícia');
      l.append(h('span', '', f.nome), h('b', f.valor < 0 ? 'neg' : '', `${sinal(f.valor)} ${nome}`));
      b.append(l);
    });
    b.append(h('small', '', incluido ? 'Já está incluído no número deste campo.' : 'É somado junto com o que você digitar no campo manual.'));
    b.append(h('small', '', 'Para desligar, desmarque o ⚡ na habilidade ou no item.'));
    document.body.append(b);
    const r = ancora.getBoundingClientRect(), larg = b.offsetWidth, alt = b.offsetHeight;
    b.style.left = Math.max(8, Math.min(r.left - larg / 2, innerWidth - larg - 8)) + scrollX + 'px';
    b.style.top = (r.top - alt - 8 > 4 ? r.top - alt - 8 : r.bottom + 8) + scrollY + 'px';
    caixaBalao = b;
  }
  document.addEventListener('click', e => { if (caixaBalao && !caixaBalao.contains(e.target)) fecharBalao(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharBalao(); });
  function pintarBonus() {
    for (const [id, chaves, incluido] of alvos()) {
      const campo = el(id);
      if (!campo) continue;
      const fontes = fontesDe(chaves), assinatura = JSON.stringify(fontes);
      // no deslocamento o número fica abaixo da caixa, para não quebrar a linha "m → quadrados"
      const ancora = id === 'desloc-valor' ? campo.parentElement : campo;
      let atual = ancora.nextElementSibling?.classList.contains('fm-selo') ? ancora.nextElementSibling : null;
      if (atual && atual.dataset.sig === assinatura) continue;
      atual?.remove();
      campo.classList.toggle('fm-com-bonus', !!fontes.length);
      if (!fontes.length) continue;
      const novo = selo(fontes, incluido);
      novo.dataset.sig = assinatura;
      ancora.after(novo);
    }
  }

  /* ---------- cartões de habilidade ---------- */
  function pintarCartoes() {
    document.querySelectorAll(COM_ID).forEach(card => {
      const a = porId.get(card.dataset.cat);
      if (!a) return;
      let info = card.querySelector('.fm-info');
      const ehItem = card.tagName === 'TR';
      if (!info) {
        info = h('div', 'fm-info');
        if (ehItem) card.cells[0].append(info);
        else card.querySelector('.habilidade-header, .aptidao-header').after(info);
      }
      const on = ligados(card), efeitos = efeitosDe(card);
      const assinatura = [a.id, on.join(), nivel()].join('|');
      if (info.dataset.sig === assinatura) return;
      info.dataset.sig = assinatura;
      info.textContent = '';
      info.append(h('span', 'fm-tag', ehItem ? `Do livro · custo ${a.custo} · pág. ${a.p}` : `${a.g}${a.n ? ' · nível ' + a.n : ''} · pág. ${a.p}`));
      if (ehItem) {
        const det = h('details', 'fm-det');
        det.append(h('summary', '', 'ver descrição'), h('p', '', a.d));
        const tirar = h('button', 'fm-tirar', '✕ remover'); tirar.type = 'button'; tirar.disabled = soLeitura;
        tirar.onclick = () => { limparItem(card); recalcular(); window.salvarFicha(true); };
        info.append(det, tirar);
      }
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
  const TIPOS = {
    habilidade: { lista: 'lista-habilidades', novo: () => window.adicionarHabilidade() },
    aptidao: { lista: 'lista-aptidoes-amaldicoadas', novo: () => window.adicionarAptidaoAmaldicoada() }
  };
  // devolve um cartão vazio (aproveitando os que já existem) para não deixar sobras
  function cartaoVazio(tipo) {
    const lista = el(TIPOS[tipo].lista);
    let card = [...lista.querySelectorAll(`.${tipo}-card:not([data-cat])`)].find(c =>
      !c.querySelector(`.${tipo}-nome`).value && !c.querySelector('textarea').value);
    if (!card) {
      const antes = carregando; carregando = true; TIPOS[tipo].novo(); carregando = antes;
      card = [...lista.querySelectorAll(`.${tipo}-card`)].pop();
    }
    return card;
  }
  function criarProprio(tipo) {
    const card = cartaoVazio(tipo);
    card.querySelector(`.${tipo}-descricao`).style.display = 'block';
    card.scrollIntoView({ block: 'center' });
    card.querySelector(`.${tipo}-nome`).focus();
  }
  function novoCartao(a) {
    const tipo = a.c === 'Aptidão' ? 'aptidao' : 'habilidade';
    const card = cartaoVazio(tipo);
    card.dataset.cat = a.id;
    card.querySelector(`.${tipo}-nome`).value = a.t;
    card.querySelector('textarea').value = a.d;
    recalcular();
    window.salvarFicha(true);
  }

  /* ---------- inventário ---------- */
  const linhasInv = () => [...document.querySelectorAll('.tabela-inventario tbody tr')];
  function limparItem(tr) {
    const i = tr.querySelectorAll('input:not([type=checkbox])');
    i[0].value = ''; i[1].value = 1; i[2].value = ''; i[3].value = '';
    delete tr.dataset.cat; delete tr.dataset.fx;
    tr.querySelector('.fm-info')?.remove();
  }
  function novaLinhaInv() {
    const corpo = document.querySelector('.tabela-inventario tbody');
    const tr = corpo.rows[0].cloneNode(true);
    limparItem(tr);
    corpo.append(tr);
    return tr;
  }
  const linhaVazia = () => linhasInv().find(tr => !tr.dataset.cat && !tr.querySelector('.item-nome').value.trim()) || novaLinhaInv();
  function criarItem() {
    const campo = linhaVazia().querySelector('.item-nome');
    campo.scrollIntoView({ block: 'center' });
    campo.focus();
  }
  function novoItem(a, comAtaque) {
    let tr = linhasInv().find(x => x.dataset.cat === a.id);
    if (tr) {
      const q = tr.querySelector('.item-quant'); q.value = num(q.value) + 1;
    } else {
      tr = linhaVazia();
      tr.dataset.cat = a.id;
      tr.querySelector('.item-nome').value = a.t;
      tr.querySelector('.item-quant').value = 1;
      tr.querySelector('.item-peso').value = String(a.esp).replace('.', ',');
      tr.querySelectorAll('input')[3].value = a.custo ? 'Custo ' + a.custo : '—';
    }
    if (comAtaque && a.arma) novoAtaque(a);
    recalcular();
    window.salvarFicha(true);
  }
  function novoAtaque(a) {
    const corpo = document.querySelector('.tabela-ataques tbody');
    if ([...corpo.rows].some(tr => tr.querySelector('input').value === a.t)) return;
    let tr = [...corpo.rows].find(x => [...x.querySelectorAll('input')].every(i => !i.value));
    if (!tr) { garantirLinhas(corpo.rows.length + 1); tr = corpo.rows[corpo.rows.length - 1]; }
    const i = tr.querySelectorAll('input'), w = a.arma;
    [a.t, '', w.dano, w.crit, w.tipo, w.alcance, w.prop].forEach((v, n) => { i[n].value = v; });
    tr.querySelector('.atq-base').value = w.base;
    tr.querySelector('.atq-mult').value = '2';
    atualizarAtaques();
  }

  /* ---------- salvar e carregar ---------- */
  const coletarOriginal = window.coletarDadosFicha;
  window.coletarDadosFicha = function () {
    const d = coletarOriginal.apply(this, arguments);
    document.querySelectorAll('.habilidade-card').forEach((card, i) => {
      if (card.dataset.cat && d.habilidades[i]) { d.habilidades[i].id = card.dataset.cat; d.habilidades[i].fx = card.dataset.fx || ''; }
    });
    document.querySelectorAll('.tabela-ataques tbody tr').forEach((tr, i) => {
      if (!d.tabelaAtaques[i]) return;
      d.tabelaAtaques[i].base = tr.querySelector('.atq-base').value;
      d.tabelaAtaques[i].mult = tr.querySelector('.atq-mult').value;
    });
    document.querySelectorAll('.aptidao-card').forEach((card, i) => {
      if (card.dataset.cat && d.aptidoes[i]) { d.aptidoes[i].id = card.dataset.cat; d.aptidoes[i].fx = card.dataset.fx || ''; }
    });
    linhasInv().forEach((tr, i) => {
      if (tr.dataset.cat && d.inventario[i]) { d.inventario[i].id = tr.dataset.cat; d.inventario[i].fx = tr.dataset.fx || ''; }
    });
    for (let n = 0; n <= 5; n++) cartoesDoNivel(n).forEach((card, i) => {
      const f = d.feiticos[`nivel${n}`]?.[i];
      if (f) EXTRAS_FEIT.forEach(([k, sel]) => { f[k] = card.querySelector(sel)?.value ?? ''; });
    });
    d.autoAplicado = { ...aplicado };
    return d;
  };
  const preencherOriginal = window.preencherFicha;
  window.preencherFicha = function (dados) {
    if (!dados) return;
    const antes = carregando; carregando = true;
    const salvos = (dados.tabelaAtaques || []).length;
    garantirLinhas(salvos);
    // ataques apagados não voltam ao abrir a ficha
    const linhasAtq = document.querySelector('.tabela-ataques tbody').rows;
    while (salvos && linhasAtq.length > salvos) linhasAtq[linhasAtq.length - 1].remove();
    linhasInv().forEach(limparItem);
    while (linhasInv().length < (dados.inventario || []).length) novaLinhaInv();
    preencherOriginal.apply(this, arguments);
    for (const [seletor, itens] of [['.habilidade-card', dados.habilidades], ['.aptidao-card', dados.aptidoes], ['.tabela-inventario tbody tr', dados.inventario]]) {
      const cards = document.querySelectorAll(seletor);
      (itens || []).forEach((item, i) => {
        if (item.id && cards[i]) { cards[i].dataset.cat = item.id; if (item.fx) cards[i].dataset.fx = item.fx; }
      });
    }
    document.querySelectorAll('.tabela-ataques tbody tr').forEach((tr, i) => {
      const a = (dados.tabelaAtaques || [])[i];
      // fichas antigas: quem já tinha o acerto escrito continua rolando só aquele valor
      tr.querySelector('.atq-mult').value = a?.mult || '2';
      tr.querySelector('.atq-base').value = a?.base ?? (String(a?.bonus || '').trim() ? 'nenhum' : 'cac');
    });
    aplicado = { ...(dados.autoAplicado || {}) };
    for (let n = 0; n <= 5; n++) cartoesDoNivel(n).forEach((card, i) => {
      prepararFeitico(card);
      const f = dados.feiticos?.[`nivel${n}`]?.[i];
      if (!f) return;
      EXTRAS_FEIT.forEach(([k, sel]) => { if (f[k] !== undefined) card.querySelector(sel).value = f[k]; });
      // fichas antigas: mantém o mesmo jeito de rolar de antes
      if (f.base === undefined) card.querySelector('.fs-base').value = String(f.acerto || '').trim() ? 'nenhum' : 'sem';
      if (!f.mult) card.querySelector('.fs-mult').value = '2';
    });
    carregando = antes;
    aplicarTudo();
  };

  /* ---------- ataques: atributo de acerto + bônus da arma ---------- */
  const BASES = [['cac', 'Corpo a corpo'], ['cacdes', 'Corpo a corpo (DES)'], ['dist', 'A distância'], ['amal', 'Amaldiçoado'], ['nenhum', 'Só o bônus']];
  function prepararLinha(tr) {
    if (tr.querySelector('.atq-base')) return;
    const margem = tr.querySelectorAll('input')[3];
    margem.placeholder = 'Margem';
    margem.setAttribute('aria-label', 'Margem de crítico');
    const mult = h('select', 'atq-mult');
    mult.setAttribute('aria-label', 'Multiplicador do crítico');
    [2, 3, 4, 5].forEach(n => { const o = h('option', '', '×' + n); o.value = n; mult.append(o); });
    margem.after(mult);
    const apagar = h('button', 'atq-apagar', '🗑️'); apagar.type = 'button';
    apagar.title = 'Apagar ataque'; apagar.setAttribute('aria-label', 'Apagar ataque');
    tr.querySelector('button[data-atq]').after(apagar);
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
      tr.querySelector('.atq-mult').value = '2';
      tr.querySelector('.atq-total').textContent = '';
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
  const acertoDe = tr => acertoCom(tr.querySelector('.atq-base').value, tr.querySelectorAll('input')[1].value);
  function acertoCom(base, bonusManual) {
    let arma = String(bonusManual).replace(/\s/g, '');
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
      const base = tr.querySelector('.atq-base').value;
      const tipo = base === 'cacdes' ? 'Cac' : { cac: 'Cac', dist: 'Dist', amal: 'Amal' }[base];
      if (vazio || !tipo) return;
      const acerto = fontesDe(['acerto', 'acerto' + tipo]), dano = fontesDe(['dano', 'dano' + tipo]);
      if (acerto.length) saida.append(' ', selo(acerto, true, sinal(acerto.reduce((t, f) => t + f.valor, 0)) + ' acerto'));
      if (dano.length) saida.append(' ', selo(dano, false, sinal(dano.reduce((t, f) => t + f.valor, 0)) + ' dano'));
    });
  }
  function limparAtaque(tr) {
    tr.querySelectorAll('input').forEach(i => { i.value = ''; });
    tr.querySelector('.atq-base').value = 'cac';
    tr.querySelector('.atq-mult').value = '2';
  }
  document.querySelector('.tabela-ataques').addEventListener('click', ev => {
    const b = ev.target.closest('.atq-apagar');
    if (!b) return;
    const tr = b.closest('tr');
    const preenchido = [...tr.querySelectorAll('input')].some(i => i.value.trim());
    if (preenchido && !confirm('Deseja realmente apagar este ataque?')) return;
    // a última linha só é esvaziada, para sempre sobrar onde escrever
    if (tr.parentElement.rows.length > 1) tr.remove(); else limparAtaque(tr);
    atualizarAtaques();
    window.salvarFicha(true);
  });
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
    // com atributo escolhido o ataque é sempre 1d20 + bônus (inclusive bônus em dado, como +1d4)
    const acerto = base === 'nenhum' ? r.expr : '1d20' + r.expr;
    const margem = i[3].value.match(/\d+/); // campo Crít. vazio vale 20
    window.rolarAtaque(i[0].value || 'Ataque', acerto, dano, false, margem ? Number(margem[0]) : 20, Number(tr.querySelector('.atq-mult').value));
    window.salvarFicha(true);
  }, true);
  document.querySelector('.tabela-ataques').addEventListener('input', atualizarAtaques);
  document.querySelector('.tabela-ataques').addEventListener('change', atualizarAtaques);

  /* ---------- feitiços: tipo, acerto, crítico e sustentação ---------- */
  const TIPOS_FEIT = ['—', 'Dano', 'Auxiliar', 'Curativo', 'Especial', 'Passivo'];
  const DURACOES = ['—', 'Imediata', 'Duradoura', 'Sustentado', 'Concentração', 'Variável'];
  const BASES_FEIT = [['amal', 'Amaldiçoado'], ['cac', 'Corpo a corpo'], ['cacdes', 'Corpo a corpo (DES)'], ['dist', 'A distância'], ['nenhum', 'Só o bônus'], ['sem', 'Sem ataque (só dano)']];
  const nivelDoFeitico = card => Number(card.closest('[id^="feiticos-nivel-"]')?.id.match(/\d+$/)?.[0]) || 0;
  const sustentoPadrao = card => nivelDoFeitico(card) >= 3 ? 2 : 1; // regra do livro
  function campoLista(cls, rotulo, opcoes) {
    const div = h('div', 'fm-campo'), sel = h('select', cls);
    div.append(h('label', '', rotulo));
    sel.setAttribute('aria-label', rotulo);
    opcoes.forEach(o => { const [v, t] = Array.isArray(o) ? o : [o === '—' ? '' : o, o]; const op = h('option', '', t); op.value = v; sel.append(op); });
    div.append(sel);
    return div;
  }
  function prepararFeitico(card) {
    if (card.querySelector('.fs-base')) return;
    const detalhes = card.querySelector('.feitico-detalhes'), rolagem = card.querySelector('.feitico-rolagem');

    const tipos = h('div', 'fm-grade');
    tipos.append(campoLista('fs-tipo', 'Tipo de feitiço', TIPOS_FEIT), campoLista('fs-duracao', 'Tipo de duração', DURACOES));
    detalhes.prepend(tipos);

    const sust = h('div', 'fm-sust');
    const custo = h('div', 'fm-campo'), qtd = h('input', 'fs-custo');
    qtd.type = 'number'; qtd.min = 0; qtd.placeholder = sustentoPadrao(card);
    qtd.setAttribute('aria-label', 'PE por rodada');
    custo.append(h('label', '', 'PE por rodada'), qtd);
    const gastar = h('button', 'fs-gastar', '♻️ Sustentar (gasta PE)'); gastar.type = 'button';
    sust.append(custo, gastar, h('small', '', `Vazio usa o custo do livro: ${sustentoPadrao(card)} PE.`));
    tipos.after(sust);

    const bonus = card.querySelector('.f-acerto');
    const campoBonus = bonus.parentElement;
    campoBonus.querySelector('label').textContent = 'Bônus manual';
    bonus.placeholder = 'Ex: +2';
    campoBonus.before(campoLista('fs-base', 'Acerto com', BASES_FEIT));
    campoBonus.append(h('span', 'atq-total'));
    card.querySelector('.f-dano').parentElement.querySelector('label').textContent = 'Dano / cura';

    const critico = h('div', 'fm-campo'), margem = h('input', 'fs-margem');
    margem.type = 'text'; margem.inputMode = 'numeric'; margem.placeholder = 'Margem (20)';
    margem.setAttribute('aria-label', 'Margem de crítico');
    const mult = h('select', 'fs-mult');
    mult.setAttribute('aria-label', 'Multiplicador do crítico');
    [2, 3, 4, 5].forEach(n => { const o = h('option', '', '×' + n); o.value = n; mult.append(o); });
    critico.append(h('label', '', 'Crítico'), margem, mult);
    card.querySelector('.f-dano').parentElement.after(critico);
    atualizarFeitico(card);
  }
  function atualizarFeitico(card) {
    if (!card.querySelector('.fs-base')) return;
    const base = card.querySelector('.fs-base').value;
    card.querySelector('.fm-sust').hidden = card.querySelector('.fs-duracao').value !== 'Sustentado';
    card.querySelector('[data-feit="conjurar"]').hidden = card.querySelector('.fs-tipo').value === 'Passivo';
    card.querySelector('.f-acerto').disabled = base === 'sem' || soLeitura;
    card.querySelector('.fs-margem').parentElement.hidden = base === 'sem';
    const saida = card.querySelector('.feitico-rolagem .atq-total');
    saida.textContent = '';
    if (base === 'sem') return;
    const r = acertoCom(base, card.querySelector('.f-acerto').value);
    if (!r.ok || !r.expr) return;
    saida.textContent = 'Acerto: ' + r.expr;
    const k = base === 'cacdes' ? 'Cac' : { cac: 'Cac', dist: 'Dist', amal: 'Amal' }[base];
    const fontes = k ? fontesDe(['acerto', 'acerto' + k]) : [];
    if (fontes.length) saida.append(' ', selo(fontes, true, sinal(fontes.reduce((t, f) => t + f.valor, 0)) + ' hab.'));
  }
  const atualizarFeiticos = () => document.querySelectorAll('.feitico-card').forEach(atualizarFeitico);
  function rolarFeitico(card) {
    const nome = card.querySelector('.feitico-nome').value || 'Feitiço';
    const base = card.querySelector('.fs-base').value, dano = card.querySelector('.f-dano').value.trim();
    if (base === 'sem') {
      if (!dano) return window.toast('!', 'Preencha o dano ou escolha com o que o feitiço acerta');
      return window.rolarAtaque(nome, '', dano, true);
    }
    const r = acertoCom(base, card.querySelector('.f-acerto').value);
    if (!r.ok || (base === 'nenhum' && !r.expr)) return window.toast('!', 'Confira o bônus do feitiço (ex.: +2 ou +1d4)');
    const margem = card.querySelector('.fs-margem').value.match(/\d+/);
    window.rolarAtaque(nome, base === 'nenhum' ? r.expr : '1d20' + r.expr, dano, false, margem ? Number(margem[0]) : 20, Number(card.querySelector('.fs-mult').value));
  }
  function sustentar(card) {
    const informado = card.querySelector('.fs-custo').value.trim();
    const custo = informado === '' ? sustentoPadrao(card) : Math.max(0, num(informado));
    const campo = el('pe-atual'), pe = num(campo.value);
    const nome = card.querySelector('.feitico-nome').value || 'Feitiço';
    if (custo > pe) return window.toast('!', 'Pontos de energia insuficientes');
    campo.value = pe - custo;
    window.toast(custo ? '−' + custo : '✓', `${nome} sustentado • PE: ${pe - custo}`);
  }
  // passa antes do tratamento original dos botões do feitiço
  document.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-feit="rolar"], button.fs-gastar');
    if (!b) return;
    ev.stopPropagation();
    const card = b.closest('.feitico-card');
    if (b.classList.contains('fs-gastar')) sustentar(card); else rolarFeitico(card);
    window.salvarFicha(true);
  }, true);
  ['input', 'change'].forEach(t => document.addEventListener(t, e => {
    const card = e.target.closest?.('.feitico-card');
    if (card) atualizarFeitico(card);
  }));
  const EXTRAS_FEIT = [['base', '.fs-base'], ['margem', '.fs-margem'], ['mult', '.fs-mult'], ['tipo', '.fs-tipo'], ['modo', '.fs-duracao'], ['sustento', '.fs-custo']];
  const cartoesDoNivel = i => [...document.querySelectorAll(`#feiticos-nivel-${i} .feitico-card`)];

  /* ---------- índices do livro: habilidades, aptidões e itens ---------- */
  const MODOS = {
    hab: { titulo: 'Índice de habilidades', nome: ['habilidade', 'habilidades'], proprio: '✏️ Criar minha própria', criar: () => criarProprio('habilidade'),
      abas: [['Classe', 'Habilidades de classe'], ['Talento', 'Talentos gerais'], ['DeOrigem', 'Talentos de origem'], ['Origem', 'Origens e clãs']] },
    apt: { titulo: 'Índice de aptidões amaldiçoadas', nome: ['aptidão', 'aptidões'], proprio: '✏️ Criar minha própria', criar: () => criarProprio('aptidao'),
      abas: [['Aptidão', 'Aptidões']] },
    item: { titulo: 'Itens do livro', nome: ['item', 'itens'], proprio: '✏️ Criar meu próprio item', criar: criarItem,
      abas: [['Armas', 'Armas'], ['Vestir', 'Uniformes e escudos'], ['Especiais', 'Itens especiais'], ['Kits', 'Kits de ferramentas']] }
  };
  const abaDe = a => {
    if (a.c === 'Item') return a.g.startsWith('Armas') ? 'Armas' : a.g.startsWith('Itens') ? 'Especiais' : a.g.startsWith('Kits') ? 'Kits' : 'Vestir';
    if (a.c === 'Talento') return a.g === 'Gerais' ? 'Talento' : 'DeOrigem';
    return ['Base', 'Extra', 'Classe'].includes(a.c) ? 'Classe' : a.c;
  };
  const semAcento = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let modo = 'hab', aba = 'Classe', modal, titulo, abas, lista, busca, grupo, soNivel, rotNivel, comAtaque, rotAtaque, contagem, proprio;
  const fecharModal = () => modal.classList.remove('aberto');

  function montarModal() {
    modal = h('div', 'fm-modal');
    const caixa = h('div', 'fm-caixa');
    caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-modal', 'true');
    const topo = h('div', 'fm-topo');
    const fechar = h('button', 'fm-fechar', '✕'); fechar.type = 'button'; fechar.setAttribute('aria-label', 'Fechar');
    fechar.onclick = fecharModal;
    titulo = h('h3');
    topo.append(titulo, fechar);
    abas = h('div', 'fm-abas');
    const filtros = h('div', 'fm-filtros');
    busca = h('input'); busca.type = 'search'; busca.placeholder = 'Buscar por nome, efeito ou requisito…';
    grupo = h('select'); grupo.setAttribute('aria-label', 'Grupo');
    rotNivel = h('label', 'fm-fx'); soNivel = h('input'); soNivel.type = 'checkbox';
    rotNivel.append(soNivel, document.createTextNode(' Só até o meu nível'));
    rotAtaque = h('label', 'fm-fx'); comAtaque = h('input'); comAtaque.type = 'checkbox'; comAtaque.checked = true;
    rotAtaque.append(comAtaque, document.createTextNode(' Colocar arma também nos Ataques'));
    busca.oninput = listar; grupo.onchange = listar; soNivel.onchange = listar;
    filtros.append(busca, grupo, rotNivel, rotAtaque);
    contagem = h('div', 'fm-contagem');
    lista = h('div', 'fm-lista');
    proprio = h('button', 'fm-proprio'); proprio.type = 'button';
    proprio.onclick = () => { fecharModal(); MODOS[modo].criar(); };
    const pe = h('div', 'fm-pe');
    pe.append(h('span', 'fm-contagem', 'Não achou o que queria?'), proprio);
    caixa.append(topo, abas, filtros, contagem, lista, pe);
    modal.append(caixa);
    modal.addEventListener('click', e => { if (e.target === modal) fecharModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });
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
    const q = semAcento(busca.value.trim()), g = grupo.value, lv = nivel(), item = modo === 'item';
    const tem = new Set([...document.querySelectorAll(COM_ID)].map(c => c.dataset.cat));
    const itens = CAT.filter(a => abaDe(a) === aba && (!g || a.g === g) && (item || !soNivel.checked || a.n <= lv) &&
      (!q || semAcento(a.t + ' ' + a.r + ' ' + a.d).includes(q)))
      .sort((x, y) => x.g.localeCompare(y.g, 'pt') || x.n - y.n || (x.custo || 0) - (y.custo || 0) || x.t.localeCompare(y.t, 'pt'));
    if (q) itens.sort((x, y) => semAcento(y.t).includes(q) - semAcento(x.t).includes(q));
    contagem.textContent = `${itens.length} ${MODOS[modo].nome[itens.length === 1 ? 0 : 1]}`;
    rotAtaque.hidden = aba !== 'Armas' && aba !== 'Vestir';
    lista.textContent = '';
    itens.forEach(a => {
      const bloco = h('details', 'fm-item'), cab = h('summary');
      const nome = h('span', 'fm-nome', a.t);
      if (BONUS[a.t]) nome.append(h('em', '', ' ⚡ bônus automático'));
      const meta = h('span', 'fm-tag', item
        ? `${a.g} · custo ${a.custo} · ${String(a.esp).replace('.', ',')} espaço(s)${a.arma?.dano ? ' · dano ' + a.arma.dano : ''}`
        : `${a.g}${a.c === 'Base' ? ' · habilidade base' : ''}${a.n ? ' · nível ' + a.n : ''}`);
      const ja = tem.has(a.id);
      const add = h('button', 'fm-add', ja ? (item ? '+ Mais um' : '✓ Na ficha') : '+ Adicionar'); add.type = 'button';
      add.disabled = soLeitura || (ja && !item);
      add.onclick = e => {
        e.preventDefault(); e.stopPropagation();
        if (item) { novoItem(a, comAtaque.checked); add.textContent = '✓ Adicionado'; setTimeout(() => { add.textContent = '+ Mais um'; }, 900); }
        else { novoCartao(a); add.textContent = '✓ Na ficha'; add.disabled = true; }
      };
      const txt = h('span', 'fm-cab'); txt.append(nome, meta);
      if (a.r) txt.append(h('span', 'fm-req', 'Requisito: ' + a.r));
      if (a.n > lv) txt.append(h('span', 'fm-aviso', `⚠ Seu nível é ${lv}`));
      cab.append(txt, add);
      bloco.append(cab, h('p', '', a.d), h('span', 'fm-tag', 'Livro, pág. ' + a.p));
      lista.append(bloco);
    });
    if (!itens.length) lista.append(h('p', 'fm-contagem', 'Nada encontrado com esses filtros.'));
  }
  function abrirIndice(m) {
    if (!modal) montarModal();
    if (m !== modo || !abas.children.length) {
      modo = m; aba = MODOS[m].abas[0][0]; busca.value = '';
      abas.textContent = '';
      MODOS[m].abas.forEach(([k, t]) => {
        const b = h('button', k === aba ? 'on' : '', t); b.type = 'button';
        b.onclick = () => { aba = k; abas.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); grupos(); listar(); };
        abas.append(b);
      });
      abas.hidden = MODOS[m].abas.length < 2;
    }
    titulo.textContent = MODOS[m].titulo;
    modal.firstChild.setAttribute('aria-label', MODOS[m].titulo);
    proprio.textContent = MODOS[m].proprio;
    rotNivel.hidden = m === 'item';
    grupos(); listar();
    modal.classList.add('aberto');
    busca.focus();
  }
  function barra(m, doLivro) {
    const div = h('div', 'fm-barra');
    const a = h('button', 'fm-abrir', doLivro); a.type = 'button'; a.onclick = () => abrirIndice(m);
    const b = h('button', 'fm-proprio', MODOS[m].proprio); b.type = 'button'; b.onclick = () => MODOS[m].criar();
    div.append(a, b);
    return div;
  }

  /* ---------- montagem ---------- */
  const css = h('style');
  css.textContent = `
  .fm-abrir{background:var(--accent)!important;color:#fff!important;border-color:var(--accent)!important;font-size:13px!important}
  .fm-barra{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
  .fm-proprio{border:1px dashed var(--accent2)!important;background:transparent!important;color:var(--accent2)!important;font-size:13px!important}
  .fm-pe{display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap}
  [hidden]{display:none!important}
  .fm-selo{display:inline-block;position:relative;white-space:nowrap;margin:3px 10px 0 3px;padding:1px 6px;border-radius:7px;background:#74d8b022;border:1px solid #74d8b066;color:var(--good);font-size:12px;font-weight:800;line-height:1.4;vertical-align:middle;text-transform:none;letter-spacing:0;width:auto!important}
  .fm-selo.neg{background:#ff718522;border-color:#ff718566;color:var(--danger)}
  .fm-q{position:absolute;top:-8px;right:-9px;width:15px;height:15px;border-radius:50%;background:var(--accent);color:#fff;font-size:10px;line-height:15px;text-align:center;cursor:pointer}
  .fm-q::after{content:"";position:absolute;inset:-6px}
  .fm-balao{position:absolute;z-index:90;width:250px;max-width:calc(100vw - 16px);background:var(--panel2);color:var(--text);border:1px solid var(--good);border-radius:11px;padding:10px 12px;box-shadow:0 14px 40px #000c;display:flex;flex-direction:column;gap:5px;font-size:12px;text-align:left}
  .fm-balao .fm-linha{display:flex;justify-content:space-between;gap:10px}.fm-balao b{color:var(--good);white-space:nowrap}.fm-balao b.neg{color:var(--danger)}.fm-balao small{color:var(--muted)}
  .fm-fx:has(input:checked){color:var(--good)}
  .fm-det{font-size:11px;color:var(--muted)}.fm-det p{white-space:pre-line;margin:4px 0;max-width:340px}
  .fm-tirar{font-size:10px!important;padding:2px 6px!important}
  .tabela-inventario td{vertical-align:top}
  .tabela-inventario .fm-info{padding:4px 0 2px}
  @media(max-width:600px){.tabela-inventario{table-layout:fixed;width:100%;min-width:0!important}.tabela-inventario td{width:auto!important}.tabela-inventario th,.tabela-inventario td{padding:4px 2px!important;letter-spacing:0}.tabela-inventario input:not([type=checkbox]){width:100%!important;padding:6px 4px;min-width:0}.tabela-inventario th:nth-child(1){width:48%}.tabela-inventario th:nth-child(2){width:15%}.tabela-inventario th:nth-child(3){width:17%}.tabela-inventario th:nth-child(4){width:20%}.tabela-inventario thead th{font-size:8px;overflow-wrap:anywhere}}.tabela-inventario .fm-fx{font-size:11px}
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
  .habilidade-card .fm-info,.aptidao-card .fm-info,.tabela-inventario .fm-info{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;padding:4px 10px 6px}
  .fm-fx{display:inline-flex;gap:5px;align-items:center;text-transform:none;letter-spacing:0;font-size:12px;color:var(--text);margin:0;font-weight:600}.fm-fx input{width:auto!important;flex:0 0 auto;min-width:0;margin:0}
  .fm-info .fm-fx{flex-basis:100%}
  .habilidade-descricao textarea,.aptidao-card[data-cat] textarea{min-height:170px}
  .atq-base{font-size:11px;padding:5px;margin-bottom:4px;min-width:120px}
  .atq-total{display:block;font-size:11px;color:var(--good);font-weight:800;margin-top:3px}
  .fm-mais{margin-top:9px}
  .fm-grade{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
  .fm-sust{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:8px;padding:9px;border:1px solid var(--line);border-radius:9px}
  .fm-sust .fm-campo{width:110px}.fm-sust small{flex-basis:100%;color:var(--muted);font-size:11px}
  .feitico-rolagem>.fm-campo,.feitico-rolagem>div{flex:1 1 130px}.feitico-rolagem{align-items:flex-start!important}.feitico-rolagem>button{margin-top:18px}
  .fs-mult{margin-top:4px}
  .tabela-ataques td{vertical-align:top}
  .atq-mult{display:block;width:100%;margin-top:4px;font-size:12px;padding:5px}
  .atq-apagar{margin-left:5px;padding:6px 8px}
  .tabela-ataques td.acao{white-space:nowrap}`;
  document.head.append(css);

  document.querySelectorAll('.tabela-ataques tbody tr').forEach(prepararLinha);
  const th = document.querySelectorAll('.tabela-ataques thead th')[1];
  if (th) th.textContent = 'ACERTO + ARMA';
  const mais = h('button', 'fm-mais', '+ Adicionar ataque'); mais.type = 'button';
  mais.onclick = () => { garantirLinhas(document.querySelector('.tabela-ataques tbody').rows.length + 1); window.salvarFicha(true); };
  document.querySelector('.tabela-ataques').after(mais);

  const listaHab = el('lista-habilidades');
  document.querySelectorAll('.feitico-card').forEach(prepararFeitico);
  envolver('adicionarFeitico', listaId => {
    const cards = el(listaId).querySelectorAll('.feitico-card');
    prepararFeitico(cards[cards.length - 1]);
  });
  listaHab.before(barra('hab', '📚 Escolher do livro'));
  el('lista-aptidoes-amaldicoadas').before(barra('apt', '📚 Escolher do livro'));
  const tabelaInv = document.querySelector('.tabela-inventario');
  tabelaInv.before(barra('item', '📚 Escolher do livro'));
  const cabInv = tabelaInv.querySelectorAll('thead th');
  cabInv[2].textContent = 'ESPAÇOS'; cabInv[3].textContent = 'CUSTO/PREÇO';
  tabelaInv.querySelectorAll('.item-peso').forEach(i => { i.placeholder = '0'; });
  tabelaInv.addEventListener('input', e => {
    const tr = e.target.closest('tr[data-cat]');
    if (tr && e.target.classList.contains('item-nome') && !e.target.value.trim()) {
      delete tr.dataset.cat; delete tr.dataset.fx; tr.querySelector('.fm-info')?.remove();
      recalcular();
    }
  });
  // limite do livro: 8 + 2 × Força (modificador negativo diminui)
  envolver('calcularLimiteEspacos', () => { el('limite-espacos').value = 8 + 2 * modAttr('for'); });
  const vigia = new MutationObserver(muts => {
    if (muts.some(m => [...m.removedNodes].some(n => n.dataset?.cat))) recalcular();
  });
  [listaHab, el('lista-aptidoes-amaldicoadas')].forEach(l => vigia.observe(l, { childList: true }));
  el('nivel-valor').addEventListener('change', recalcular);
  el('nivel-valor').addEventListener('input', recalcular);
  ATRS.forEach(a => el(a + '-valor')?.addEventListener('change', recalcular));
  document.querySelector('.nivel-aptidao-item')?.parentElement.addEventListener('change', recalcular);
})();
