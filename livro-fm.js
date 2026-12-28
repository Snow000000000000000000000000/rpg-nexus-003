/* Feiticeiros & Maldições — livro completo no hub: capítulos, busca e abertura na página. */
const FM_PARTES=[[1,92],[92,184],[184,276],[276,368]];
const FM_CAPITULOS=[['Um mundo de feiticeiros',6],['Criação de personagem',15],['Origens',27],['Especializações',49],['Equipamentos',129],['Ferramentas amaldiçoadas',153],['Talentos',163],['Aptidões amaldiçoadas',173],['Criação de técnica',196],['Expansão de domínio',239],['Invocações',256],['Testes e perícias',276],['Combate',291],['Descansos e treinamento',335],['Votos de restrição',351],['Clarificação de regras',365]];
function fmLink(pag){
  const i=FM_PARTES.findIndex(([a,b])=>pag>=a&&pag<=b);
  return `fm-livro-parte${i+1}.pdf#page=${pag-FM_PARTES[i][0]+1}`;
}
const semAcento=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let fmCarregando=null;
function carregarIndiceFM(){ // o índice é grande: só baixa quando alguém abre o livro
  if(window.FM_INDICE)return Promise.resolve();
  fmCarregando??=new Promise((ok,erro)=>{const s=document.createElement('script');s.src='fm-indice.js';s.onload=ok;s.onerror=()=>{fmCarregando=null;s.remove();erro()};document.head.append(s)});
  return fmCarregando;
}
async function buscarLivroFM(q){
  const box=$('fmBookResults'), termo=semAcento(q.trim());
  if(termo.length<3){box.innerHTML='<p class="hint">Digite 3 letras ou mais para procurar no livro inteiro.</p>';return}
  try{await carregarIndiceFM()}catch{box.innerHTML='<p class="hint">Não foi possível carregar o índice do livro.</p>';return}
  if(semAcento($('fmRulesSearch').value.trim())!==termo)return;
  const achados=[];
  window.FM_INDICE.forEach((texto,i)=>{
    const t=semAcento(texto);let p=t.indexOf(termo),n=0,onde=p;
    while(p>=0){n++;p=t.indexOf(termo,p+termo.length)}
    if(n)achados.push({pag:i+1,n,onde,texto});
  });
  achados.sort((a,b)=>b.n-a.n||a.pag-b.pag);
  box.innerHTML=achados.length?`<p class="hint">${achados.length} página(s). As que mais citam o termo vêm primeiro.</p>`+achados.slice(0,25).map(a=>`<div class="rule-card"><h3><a href="${fmLink(a.pag)}" target="_blank" rel="noopener">Página ${a.pag} ↗</a></h3><p class="small muted">…${esc(a.texto.slice(Math.max(0,a.onde-90),a.onde+190))}…</p></div>`).join(''):'<p class="hint">Nada no texto do livro.</p>';
}
function openFMRules(){
  openModal('fmRulesModal');
  $('fmChapters').innerHTML=FM_CAPITULOS.map(([n,p])=>`<a class="mini" href="${fmLink(p)}" target="_blank" rel="noopener">${n} · p.${p}</a>`).join('');
  $('fmRulesSearch').value='';renderFMRules('');buscarLivroFM('');$('fmRulesSearch').focus();
}
/* Abre as regras do sistema que está na tela (ficha ou campanha). */
function sistemaNaTela(){
  if($('sheet').classList.contains('active'))return activeSheet&&MODELS[activeSheet.model].system;
  if($('campaignDetail').classList.contains('active'))return currentCampaign?.system;
  return null;
}
function openRules(){
  const s=sistemaNaTela()||'';
  if(s===MODELS.fm.system)return openFMRules();
  if(s===MODELS.vale.system)return openValeRules();
  if(s===OP_SYSTEM)return openOPBooks();
  if(s)return notify('Esta campanha usa sistema próprio: coloque as regras na aba Documentos.');
  openModal('chooseRulesModal');
}
