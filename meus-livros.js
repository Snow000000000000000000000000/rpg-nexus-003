/* RPG Nexus — estante pessoal de livros (Ordem Paranormal).
   O PDF fica guardado só neste aparelho (IndexedDB): não vai para o site, para o GitHub nem para o Supabase.
   Nada é carregado até alguém abrir a estante. */
const OP_SYSTEM='Ordem Paranormal';
let livrosDB=null;
function abrirEstante(){
  return livrosDB||=new Promise((ok,fail)=>{
    const r=indexedDB.open('nexus-livros',1);
    // o arquivo fica separado da ficha do livro, para listar sem carregar os PDFs
    r.onupgradeneeded=()=>{r.result.createObjectStore('info',{keyPath:'id'});r.result.createObjectStore('arquivo')};
    r.onsuccess=()=>ok(r.result);
    r.onerror=()=>{livrosDB=null;fail(r.error)};
  });
}
async function estante(modo,fazer){
  const db_=await abrirEstante();
  return new Promise((ok,fail)=>{
    const t=db_.transaction(['info','arquivo'],modo);let res;
    res=fazer(t.objectStore('info'),t.objectStore('arquivo'));
    t.oncomplete=()=>ok(res?.result);
    t.onerror=t.onabort=()=>fail(t.error);
  });
}
async function listarLivros(){
  const box=$('opBooks');if(!box)return;
  try{
    const livros=(await estante('readonly',info=>info.getAll())).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    box.innerHTML=livros.length?livros.map(l=>`<div class="asset-row"><div class="asset-icon">📕</div><div class="asset-body"><strong>${esc(l.nome)}</strong><p class="small muted">${(l.tamanho/1048576).toFixed(0)} MB · guardado neste aparelho</p></div>
      <div class="asset-tools"><input type="number" min="1" class="op-page" id="pg-${esc(l.id)}" placeholder="pág." aria-label="Página para abrir"><button class="mini" data-book="abrir" data-id="${esc(l.id)}">Abrir ↗</button><button class="mini" data-book="remover" data-id="${esc(l.id)}" aria-label="Remover">×</button></div></div>`).join('')
      :'<p class="small muted">Nenhum livro neste aparelho ainda. Toque em "Adicionar PDF" e escolha o arquivo.</p>';
  }catch(e){console.warn(e);box.innerHTML='<p class="small muted">Este navegador não deixou guardar livros (modo anônimo costuma bloquear).</p>'}
}
function openOPBooks(){openModal('booksModal');listarLivros()}
async function adicionarLivros(files){
  for(const f of files){
    if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf'){notify('Escolha um arquivo PDF.',true);continue}
    const id=idgen();
    try{
      notify('Guardando o livro…');
      await estante('readwrite',(info,arq)=>{info.put({id,nome:f.name.replace(/\.pdf$/i,''),tamanho:f.size});arq.put(f,id)});
      navigator.storage?.persist?.();
      notify('Livro guardado neste aparelho.');
    }catch(e){console.warn(e);notify('Não consegui guardar: verifique o espaço livre no aparelho.',true)}
  }
  await listarLivros();
}
let livroAberto='';
async function abrirLivro(id){
  const pagina=parseInt($('pg-'+id)?.value,10);
  const aba=window.open('','_blank'); // abre já no clique, para o navegador não bloquear
  try{
    const arquivo=await estante('readonly',(_,arq)=>arq.get(id));
    if(!arquivo)throw new Error('sem arquivo');
    if(livroAberto)URL.revokeObjectURL(livroAberto);
    livroAberto=URL.createObjectURL(new Blob([arquivo],{type:'application/pdf'}));
    const url=livroAberto+(pagina>0?'#page='+pagina:'');
    if(aba)aba.location=url;else location.href=url;
  }catch(e){console.warn(e);aba?.close();notify('Não consegui abrir o livro. Adicione o PDF de novo.',true)}
}
document.addEventListener('change',e=>{if(e.target.id==='opFile'){adicionarLivros([...e.target.files]);e.target.value=''}});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-book]');if(!b)return;
  if(b.dataset.book==='abrir')return abrirLivro(b.dataset.id);
  if(confirm('Tirar este livro deste aparelho? O arquivo original que você tem não é apagado.')){
    await estante('readwrite',(info,arq)=>{info.delete(b.dataset.id);arq.delete(b.dataset.id)});listarLivros();
  }
});
