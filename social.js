/* RPG Nexus — perfil, chat da campanha, notas dos jogadores e permissões das abas. */

/* ---------- Permissões ---------- */
const PERM_TABS=[['table','Mesa'],['chat','Chat'],['rolls','Histórico de Rolagens'],['scene','Mapa'],['discovery','Descobertas'],['npc','NPCs'],['homebrew','Homebrew'],['session','Sessões'],['handout','Documentos'],['pnote','Notas de jogo'],['note','Anotações privadas'],['players','Jogadores']];
function canSee(c,tab){
  if(isMaster(c))return true;
  if(tab==='settings'||tab==='perms')return false;
  if(tab==='overview')return true;
  return c.perms?.users?.[uid()]?.[tab]??c.perms?.default?.[tab]??true;
}
let permWho='';
async function viewPerms(c){
  const players=(await partyData(c)).filter(p=>p.role!=='owner');
  if(!players.some(p=>p.user_id===permWho))permWho='';
  const def=t=>c.perms?.default?.[t]??true;
  const rows=PERM_TABS.map(([t,label])=>{
    if(!permWho)return `<label class="perm-row"><span>${label}</span><input type="checkbox" data-perm="${t}" ${def(t)?'checked':''}></label>`;
    const v=c.perms?.users?.[permWho]?.[t];
    return `<label class="perm-row"><span>${label}</span><select data-perm="${t}"><option value="">Padrão (${def(t)?'liberado':'bloqueado'})</option><option value="1" ${v===true?'selected':''}>Liberado</option><option value="0" ${v===false?'selected':''}>Bloqueado</option></select></label>`;
  }).join('');
  return `<div class="item perm-box"><span class="meta">PERMISSÕES DAS ABAS</span><p class="small muted">Escolha "Todos os jogadores" para o padrão da mesa, ou um jogador para abrir uma exceção. Você sempre vê tudo. A Visão geral fica sempre liberada.</p>
  <div class="field"><label for="permWho">Quem</label><select id="permWho"><option value="">Todos os jogadores</option>${players.map(p=>`<option value="${esc(p.user_id)}" ${p.user_id===permWho?'selected':''}>${esc(p.username)}</option>`).join('')}</select></div>${rows}</div>`;
}
async function setPerm(el){
  const c=currentCampaign, tab=el.dataset.perm, perms=structuredClone(c.perms||{});
  if(!permWho){perms.default={...perms.default,[tab]:el.checked}}
  else{
    perms.users={...perms.users};const u={...perms.users[permWho]};
    if(el.value==='')delete u[tab];else u[tab]=el.value==='1';
    perms.users[permWho]=u;
  }
  try{await db.update('campaigns',c.id,{perms});c.perms=perms;notify('Permissão salva.')}
  catch(e){console.warn(e);notify('Não salvou. Confira se o arquivo atualizacao-2.sql foi rodado no Supabase.',true)}
  await showTab('perms');
}
document.addEventListener('change',e=>{
  if(e.target.id==='permWho'){permWho=e.target.value;e.target.blur();showTab('perms')}
  else if(e.target.dataset?.perm){const el=e.target;el.blur();setPerm(el)}
});

/* ---------- Chat ---------- */
let chat={cid:'',ids:new Set(),last:'',busy:false};
async function viewChat(c,master){
  let quem;
  if(master)quem='<input data-keep="chatAs" id="chatAs" maxlength="60" placeholder="Falar como: Mestre ou NPC" aria-label="Falar como">';
  else{
    const mine=(await db.list('characters',{campaign_id:c.id},0,true)).filter(x=>localMode()||x.owner_id===uid());
    quem=`<select data-keep="chatChar" id="chatChar" aria-label="Personagem">${mine.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')||'<option value="">Sem personagem</option>'}</select>`;
  }
  return `<div class="chat"><div id="chatLog" class="chat-log" aria-live="polite"><p class="small muted chat-empty">Nenhuma mensagem ainda.</p></div>
  <form id="chatForm" class="chat-form">${quem}<input data-keep="chatText" id="chatText" maxlength="1000" autocomplete="off" placeholder="Escreva sua mensagem…" aria-label="Mensagem"><button class="primary">Enviar</button></form>
  ${master?'<button class="secondary" data-act="clearchat">Limpar chat</button>':''}</div>`;
}
/* busca só o que é novo e acrescenta no fim, sem redesenhar a conversa */
async function pullChat(reset){
  const box=$('chatLog'), c=currentCampaign;if(!box||!c)return;
  if(reset||chat.cid!==c.id){chat={cid:c.id,ids:new Set(),last:'',busy:false};box.querySelectorAll('.chat-msg').forEach(x=>x.remove())}
  if(chat.busy)return;const atual=chat;atual.busy=true;
  try{
    const msgs=await db.messages(c.id,atual.last);
    if(atual!==chat||!box.isConnected)return;
    const noFim=box.scrollHeight-box.scrollTop-box.clientHeight<60||!atual.ids.size;
    let novas=0;
    for(const m of msgs){
      if(atual.ids.has(m.id))continue;atual.ids.add(m.id);novas++;
      if(!atual.last||m.created_at>atual.last)atual.last=m.created_at;
      const el=document.createElement('div');el.className='chat-msg'+(m.user_id&&m.user_id===uid()?' mine':'');
      el.innerHTML=`<div class="chat-who"><b>${esc(m.character_name||'Sem personagem')}</b><span>${esc(m.nick||'Jogador')}</span></div><p>${esc(m.body)}</p><time>${new Date(m.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</time>`;
      box.append(el);
    }
    const todas=box.querySelectorAll('.chat-msg');
    for(let i=0;i<todas.length-200;i++)todas[i].remove();
    box.querySelector('.chat-empty').hidden=!!atual.ids.size;
    if(novas&&noFim)box.scrollTop=box.scrollHeight;
  }catch(e){
    console.warn(e);const aviso=box.querySelector('.chat-empty');aviso.hidden=false;aviso.textContent='Não consegui carregar o chat. Confira a conexão e se o arquivo atualizacao-2.sql foi rodado no Supabase.';
  }finally{atual.busy=false}
}
async function sendChat(){
  const input=$('chatText'), body=input.value.trim(), c=currentCampaign;if(!body||!c)return;
  const master=isMaster(c), sel=$('chatChar');
  const character_id=master?null:sel?.value||null;
  const character_name=master?$('chatAs').value.trim()||'Mestre':sel?.value?sel.selectedOptions[0].textContent:'';
  input.value='';
  try{
    // na nuvem, o banco confere e preenche o nick e o nome do personagem
    await db.insert('campaign_messages',{campaign_id:c.id,character_id,character_name,nick:userName()||'Mestre',body});
    await pullChat();$('chatLog').scrollTop=$('chatLog').scrollHeight;
  }catch(e){input.value=body;notify('A mensagem não foi enviada: '+e.message,true)}
}
document.addEventListener('submit',e=>{if(e.target.id==='chatForm'){e.preventDefault();sendChat()}});
setInterval(()=>{if(currentTab==='chat'&&document.visibilityState==='visible'&&$('campaignDetail').classList.contains('active')&&canUse())pullChat().catch(e=>console.warn(e))},4000);

/* ---------- Notas de jogo (cada jogador escreve, o mestre lê) ---------- */
async function viewPnotes(c,master){
  const [all,party]=await Promise.all([assets('pnote'),master&&!localMode()?partyData(c):[]]);
  const meu=a=>localMode()||a.created_by===uid();
  const row=a=>`<div class="asset-row"><div class="asset-icon">✍</div><div class="asset-body"><strong>${esc(a.title)}</strong><p class="small muted">${fmt(a.created_at)}</p><p style="white-space:pre-wrap">${esc(a.body||'')}</p></div>${meu(a)?`<div class="asset-tools"><button class="mini" data-act="editasset" data-id="${esc(a.id)}">Editar</button><button class="mini" data-act="delasset" data-id="${esc(a.id)}">×</button></div>`:''}</div>`;
  const nome=id=>party.find(p=>p.user_id===id)?.username||'Ex-jogador';
  let corpo='';
  if(master&&!localMode()){
    const grupos=new Map();for(const a of all){if(!grupos.has(a.created_by))grupos.set(a.created_by,[]);grupos.get(a.created_by).push(a)}
    corpo=[...grupos].map(([id,l])=>`<h3 class="block-title" style="margin-top:14px">${esc(meu(l[0])?'Suas notas':nome(id))}</h3><div class="item">${l.map(row).join('')}</div>`).join('');
  }else{const l=all.filter(meu);corpo=l.length?'<div class="item">'+l.map(row).join('')+'</div>':''}
  return `<p class="small muted">${master?'Anotações de jogo escritas pelos jogadores. Você lê, mas só o autor edita.':'Anote o que aconteceu com o seu personagem. Só você e o mestre veem.'}</p><div class="toolbar"><button class="primary" data-act="newasset" data-id="pnote">＋ Nova nota</button></div>${corpo||emptyBox('✍','Nenhuma nota ainda',master?'As notas dos jogadores aparecem aqui.':'Escreva a primeira nota.')}`;
}

/* ---------- Perfil ---------- */
let profile=null;
const AVATAR_PADRAO='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#211e35"/><circle cx="32" cy="24" r="11" fill="#b69aff"/><path d="M12 56c2-13 10-18 20-18s18 5 20 18z" fill="#b69aff"/></svg>');
const avatarDe=a=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a||'')?a:AVATAR_PADRAO;
async function loadProfile(){
  if(localMode()){profile={username:getLocal('nexus-local-user',''),bio:'',avatar:'',...getLocal('nexus-profile',{})};return}
  profile=null;if(!session)return;
  const {data,error}=await sb.from('profiles').select('username,bio,avatar').eq('id',uid()).maybeSingle();
  if(error){console.warn(error);return}
  profile=data||{username:userName(),bio:'',avatar:''};
}
function paintChip(){
  const chip=$('userChip'), nome=userName();
  chip.hidden=!nome&&!session;
  chip.innerHTML=`<img src="${avatarDe(profile?.avatar)}" alt=""><span>${esc(nome)}</span>`;
}
let novaFoto=null;
function renderProfile(){
  const box=$('profileBox');
  if(!canUse()){box.innerHTML=emptyBox('☺','Entre para ter um perfil','Seu nickname, foto e biografia ficam salvos na sua conta.','<button class="primary" data-act="account">Entrar</button>');return}
  novaFoto=null;
  box.innerHTML=`<form id="profileForm" class="item profile-form"><div class="profile-photo"><img id="profileImg" src="${avatarDe(profile?.avatar)}" alt="Sua foto de perfil">
  <div class="item-actions"><label class="secondary file-btn">Trocar foto<input id="profileFile" type="file" accept="image/*"></label><button type="button" class="secondary" data-act="avatarreset">Usar foto padrão</button></div></div>
  <div class="field"><label for="profileNick">Nickname</label><input id="profileNick" required maxlength="40" value="${esc(userName())}"></div>
  <div class="field"><label for="profileBio">Biografia</label><textarea id="profileBio" maxlength="500" placeholder="Conte um pouco sobre você e o que gosta de jogar.">${esc(profile?.bio||'')}</textarea></div>
  <p class="hint">Quem joga na mesma campanha vê seu nickname, foto e biografia na aba Jogadores.${session?.user?.email?.endsWith('@users.rpgnexus.app')?' O nome usado para entrar na conta continua o mesmo.':''}</p>
  <div class="dialog-actions"><button class="primary">Salvar perfil</button></div></form>`;
}
/* corta no centro e reduz para 128×128: a foto fica leve (poucos KB) */
function reduzirAvatar(file){
  return new Promise((ok,fail)=>{
    const img=new Image(), url=URL.createObjectURL(file);
    img.onload=()=>{const l=Math.min(img.width,img.height), cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');x.fillStyle='#211e35';x.fillRect(0,0,128,128);x.drawImage(img,(img.width-l)/2,(img.height-l)/2,l,l,0,0,128,128);URL.revokeObjectURL(url);ok(cv.toDataURL('image/jpeg',.85))};
    img.onerror=()=>{URL.revokeObjectURL(url);fail(new Error('Não consegui abrir essa imagem.'))};
    img.src=url;
  });
}
async function saveProfile(){
  const username=$('profileNick').value.trim(), bio=$('profileBio').value.trim();
  if(!username)return notify('Escolha um nickname.',true);
  const novo={username,bio,avatar:novaFoto??profile?.avatar??''};
  if(localMode()){putLocal('nexus-profile',novo);putLocal('nexus-local-user',username)}
  else{
    const {data,error}=await sb.from('profiles').update(novo).eq('id',uid()).select('id');
    if(error)return notify('Não salvou o perfil: '+error.message,true);
    if(!data?.length){const r=await sb.from('profiles').insert({id:uid(),...novo});if(r.error)return notify('Não salvou o perfil: '+r.error.message,true)}
  }
  profile=novo;profilesCache.cid='';updateAccountUI();notify('Perfil salvo.');
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='profileFile'||!e.target.files[0])return;
  try{novaFoto=await reduzirAvatar(e.target.files[0]);$('profileImg').src=novaFoto}catch(err){notify(err.message,true)}
});
document.addEventListener('submit',e=>{if(e.target.id==='profileForm'){e.preventDefault();saveProfile()}});

/* fotos e biografias do grupo: baixa no máximo uma vez por minuto */
let profilesCache={cid:'',at:0,map:new Map()};
async function groupProfiles(c){
  if(localMode())return new Map();
  if(profilesCache.cid===c.id&&Date.now()-profilesCache.at<60000)return profilesCache.map;
  const {data,error}=await sb.rpc('campaign_profiles',{cid:c.id});
  if(error){console.warn(error);return new Map()}
  profilesCache={cid:c.id,at:Date.now(),map:new Map((data||[]).map(p=>[p.user_id,p]))};
  return profilesCache.map;
}

document.addEventListener('click',async e=>{
  const act=e.target.closest('[data-act]')?.dataset.act;
  if(act==='profile')return navigate('profile');
  if(act==='avatarreset'){novaFoto='';$('profileImg').src=AVATAR_PADRAO;$('profileFile').value=''}
  if(act==='clearchat'&&confirm('Apagar todas as mensagens do chat desta campanha?')){await db.clearChat(currentCampaign.id);await pullChat(true)}
});
