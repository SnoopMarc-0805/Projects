/* ═══════════════════════════════════════════════════
   PEOJCTS — app.js
═══════════════════════════════════════════════════ */

// ── STATE ──
let state = loadState();
function defaultState() {
  return {
    chains: [], activeChainId: null,
    statuses: [
      { id: uid(), name: "Idée",     color: "#9b59b6" },
      { id: uid(), name: "En cours", color: "#f39c12" },
      { id: uid(), name: "Terminé",  color: "#27ae60" },
      { id: uid(), name: "Publié",   color: "#f5c518" },
    ],
    projects: [],
  };
}
function loadState() {
  try { const s = localStorage.getItem("peojcts_state"); return s ? JSON.parse(s) : defaultState(); }
  catch { return defaultState(); }
}
function saveState() {
  try {
    localStorage.setItem("peojcts_state", JSON.stringify(state));
  } catch(e) {
    // localStorage plein : compresser davantage les miniatures et réessayer
    const lightState = JSON.parse(JSON.stringify(state));
    lightState.projects.forEach(p => {
      if (p.thumbs) p.thumbs = p.thumbs.map(t => t && t.length > 50000 ? compressToSize(t) : t);
      if (p.thumb && p.thumb.length > 50000) p.thumb = p.thumbs ? p.thumbs[0] : "";
    });
    try {
      localStorage.setItem("peojcts_state", JSON.stringify(lightState));
      Object.assign(state, lightState);
    } catch(e2) {
      alert("Impossible de sauvegarder : les miniatures sont trop lourdes. Essayez des images plus petites.");
    }
  }
}

function compressToSize(dataUrl){
  // Retourne une version très compressée en synchrone via canvas (best effort)
  try {
    const canvas = document.createElement("canvas");
    const img = new Image(); img.src = dataUrl;
    canvas.width = 480; canvas.height = 270;
    canvas.getContext("2d").drawImage(img, 0, 0, 480, 270);
    return canvas.toDataURL("image/jpeg", 0.5);
  } catch { return ""; }
}
function uid() { return Math.random().toString(36).slice(2,10) + Date.now().toString(36); }

// ── DOM ──
const $ = id => document.getElementById(id);
const viewList=$("viewList"), viewCreate=$("viewCreate");
const chainsTabs=$("chainsTabs"), btnAddChain=$("btnAddChain"), btnSettings=$("btnSettings");
const btnNewProject=$("btnNewProject"), projectsArea=$("projectsArea");
const filterRecent=$("filterRecent"), filterDate=$("filterDate"), filterStatus=$("filterStatus");
const datePicker=$("datePicker"), statusPicker=$("statusPicker");
const dpMonth=$("dpMonth"), dpYear=$("dpYear"), dpApply=$("dpApply");
const statusList=$("statusList"), statusApply=$("statusApply");
const btnBackToList=$("btnBackToList"), btnSaveProject=$("btnSaveProject");
const createChainSelect=$("createChainSelect"), createTitle=$("createTitle");
const createStatus=$("createStatus"), createPubDate=$("createPubDate");
const createDesc=$("createDesc"), charCount=$("charCount");
const thumbTabs=$("thumbTabs"), thumbSlots=$("thumbSlots");
const inspirationUrl=$("inspirationUrl"), btnFetchInspiration=$("btnFetchInspiration");
const inspirationPreview=$("inspirationPreview"), inspirationImg=$("inspirationImg"), btnUseInspiration=$("btnUseInspiration");
const modalChain=$("modalChain"), closeModalChain=$("closeModalChain"), cancelChain=$("cancelChain");
const confirmChain=$("confirmChain"), chainDisplayName=$("chainDisplayName"), chainUsername=$("chainUsername");
const modalSettings=$("modalSettings"), closeModalSettings=$("closeModalSettings");
const statutsList=$("statutsList"), newStatusName=$("newStatusName"), newStatusColor=$("newStatusColor"), btnAddStatus=$("btnAddStatus");
const chainesSettingsList=$("chainesSettingsList");
const contextMenu=$("contextMenu"), ctxRename=$("ctxRename"), ctxDelete=$("ctxDelete");
const modalRename=$("modalRename"), closeModalRename=$("closeModalRename"), cancelRename=$("cancelRename");
const confirmRename=$("confirmRename"), renameInput=$("renameInput"), renameTitle=$("renameTitle");
const modalAvatar=$("modalAvatar"), closeModalAvatar=$("closeModalAvatar"), cancelAvatar=$("cancelAvatar");
const confirmAvatar=$("confirmAvatar"), avatarTabYT=$("avatarTabYT"), avatarTabImport=$("avatarTabImport");
const avatarPanelYT=$("avatarPanelYT"), avatarPanelImport=$("avatarPanelImport"), avatarGrid=$("avatarGrid");
const importZone=$("importZone"), importAvatarFile=$("importAvatarFile");
const avatarPreviewWrap=$("avatarPreviewWrap"), avatarPreviewImg=$("avatarPreviewImg"), btnChangeImport=$("btnChangeImport");

// ── SETTINGS TABS ──
document.querySelectorAll(".settings-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".settings-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    $("tabStatuts").style.display = btn.dataset.tab === "statuts" ? "" : "none";
    $("tabChaines").style.display = btn.dataset.tab === "chaines" ? "" : "none";
  });
});

// ── FILTERS ──
let activeFilter = "recent", filterDateVal = null, filterStatusIds = [];
(function() {
  const y = new Date().getFullYear();
  for (let i=y; i>=2020; i--) { const o=document.createElement("option"); o.value=i; o.textContent=i; dpYear.appendChild(o); }
})();
datePicker.addEventListener("click", e=>e.stopPropagation());
statusPicker.addEventListener("click", e=>e.stopPropagation());
filterRecent.addEventListener("click",()=>{ activeFilter="recent"; filterDateVal=null; filterStatusIds=[]; datePicker.style.display="none"; statusPicker.style.display="none"; render(); });
filterDate.addEventListener("click",e=>{ e.stopPropagation(); datePicker.style.display=datePicker.style.display!=="none"?"none":""; statusPicker.style.display="none"; });
filterStatus.addEventListener("click",e=>{ e.stopPropagation(); const shown=statusPicker.style.display!=="none"; renderStatusPicker(); statusPicker.style.display=shown?"none":""; datePicker.style.display="none"; });
dpApply.addEventListener("click",()=>{ filterDateVal={month:dpMonth.value!==""?dpMonth.value:null,year:dpYear.value}; activeFilter="date"; datePicker.style.display="none"; render(); });
statusApply.addEventListener("click",()=>{ const checked=statusPicker.querySelectorAll("input[type=checkbox]:checked"); filterStatusIds=Array.from(checked).map(c=>c.value); activeFilter=filterStatusIds.length>0?"status":"recent"; statusPicker.style.display="none"; render(); });
function renderStatusPicker() {
  statusList.innerHTML="";
  state.statuses.forEach(s=>{ const row=document.createElement("label"); row.className="status-option"; row.innerHTML=`<input type="checkbox" value="${s.id}" ${filterStatusIds.includes(s.id)?"checked":""}/><span class="status-dot" style="background:${s.color}"></span><span>${escHtml(s.name)}</span>`; statusList.appendChild(row); });
}
document.addEventListener("click",()=>{ datePicker.style.display="none"; statusPicker.style.display="none"; hideContextMenu(); });

// ── VIEWS ──
function showListView() { viewList.style.display=""; viewCreate.style.display="none"; }
function showCreateView(editId) { viewList.style.display="none"; viewCreate.style.display=""; openCreatePage(editId||null); }

// ── RENDER CHAINS ──
function renderChainTabs() {
  chainsTabs.innerHTML="";
  state.chains.forEach(chain=>{
    const btn=document.createElement("button");
    btn.className="chain-tab"+(chain.id===state.activeChainId?" active":"");
    const avatar=document.createElement("div"); avatar.className="chain-avatar";
    if(chain.avatarUrl){ const img=document.createElement("img"); img.src=chain.avatarUrl; img.onerror=()=>{img.remove();avatar.textContent=chain.name.charAt(0).toUpperCase();}; avatar.appendChild(img); }
    else { avatar.textContent=chain.name.charAt(0).toUpperCase(); }
    btn.appendChild(avatar); btn.appendChild(document.createTextNode(chain.name));
    btn.addEventListener("click",()=>{ state.activeChainId=chain.id; saveState(); render(); });
    chainsTabs.appendChild(btn);
  });
}

// ── RENDER PROJECTS ──
function getFilteredProjects() {
  if (!state.activeChainId) return [];
  let p=state.projects.filter(x=>x.chainId===state.activeChainId);
  if(activeFilter==="date"&&filterDateVal){ p=p.filter(x=>{ const d=new Date(x.createdAt); return (filterDateVal.month===null||d.getMonth()===+filterDateVal.month)&&(!filterDateVal.year||d.getFullYear()===+filterDateVal.year); }); }
  else if(activeFilter==="status"&&filterStatusIds.length>0){ p=p.filter(x=>filterStatusIds.includes(x.statusId)); }
  return p.sort((a,b)=>b.createdAt-a.createdAt);
}
function getStatusById(id) { return state.statuses.find(s=>s.id===id); }

function renderProjects() {
  projectsArea.innerHTML="";
  if(!state.activeChainId){ projectsArea.innerHTML=`<div class="no-chain-state"><div class="empty-icon"><svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg></div><p>Ajoutez une chaîne pour commencer à organiser vos projets.</p><button class="btn-primary" onclick="openModalChain()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>Ajouter une chaîne</button></div>`; return; }
  const projects=getFilteredProjects();
  const videos=projects.filter(p=>!p.type||p.type==="video");
  const shorts=projects.filter(p=>p.type==="short");
  const lives=projects.filter(p=>p.type==="live");

  // 3 colonnes sur la même ligne: Vidéos | Shorts | Lives
  const row=document.createElement("div"); row.className="projects-three-cols";

  // Vidéos
  const colV=document.createElement("div");
  const titleV=document.createElement("div"); titleV.className="projects-col-title"; titleV.textContent="Vidéos"; colV.appendChild(titleV);
  if(!videos.length){ const e=document.createElement("div"); e.className="projects-col-empty"; e.textContent="Aucune vidéo."; colV.appendChild(e); }
  else { const grid=document.createElement("div"); grid.className="col-cards-grid"; videos.forEach(p=>grid.appendChild(createVideoCard(p))); colV.appendChild(grid); }

  // Shorts
  const colS=document.createElement("div");
  const titleS=document.createElement("div"); titleS.className="projects-col-title"; titleS.textContent="Shorts"; colS.appendChild(titleS);
  if(!shorts.length){ const e=document.createElement("div"); e.className="projects-col-empty"; e.textContent="Aucun Short."; colS.appendChild(e); }
  else { const grid=document.createElement("div"); grid.className="short-cards-grid"; shorts.forEach(p=>grid.appendChild(createShortCard(p))); colS.appendChild(grid); }

  // Lives
  const colL=document.createElement("div");
  const titleL=document.createElement("div"); titleL.className="projects-col-title";
  titleL.innerHTML='<span class="live-dot"></span>Lives';
  colL.appendChild(titleL);
  if(!lives.length){ const e=document.createElement("div"); e.className="projects-col-empty"; e.textContent="Aucun Live."; colL.appendChild(e); }
  else { const grid=document.createElement("div"); grid.className="col-cards-grid"; lives.forEach(p=>grid.appendChild(createLiveCard(p))); colL.appendChild(grid); }

  row.appendChild(colV); row.appendChild(colS); row.appendChild(colL);
  projectsArea.appendChild(row);
}

function getThumb1(project) { return (project.thumbs && project.thumbs[0]) || project.thumb || ""; }

function createVideoCard(project) {
  const card=document.createElement('div'); card.className='project-card';
  const status=getStatusById(project.statusId);
  const date=new Date(project.createdAt).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});
  const bs=status?'background:'+hexToRgba(status.color,.15)+';color:'+status.color+';border-color:'+hexToRgba(status.color,.3):'';
  const thumb=getThumb1(project);
  card.innerHTML='<div class="card-thumb">'+(thumb?'<img src="'+escHtml(thumb)+'" alt="" loading="lazy"/>':'<div class="card-thumb-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>')+'<button class="card-options-btn" title="Options">⋮</button></div><div class="card-body"><div class="card-title">'+escHtml(project.title)+'</div>'+(project.desc?'<div class="card-desc">'+escHtml(project.desc)+'</div>':'')+'<div class="card-footer">'+(status?'<span class="status-badge" style="'+bs+'"><span class="status-dot" style="background:'+status.color+'"></span>'+escHtml(status.name)+'</span>':'<span></span>')+'<span class="card-date">'+date+'</span></div></div>';
  card.querySelector('.card-options-btn').addEventListener('click',e=>{ e.stopPropagation(); showContextMenu(e.clientX,e.clientY,'project',project.id); });
  card.addEventListener('click',()=>showCreateView(project.id));
  return card;
}

function createShortCard(project) {
  const card=document.createElement("div"); card.className="project-card-short";
  const status=getStatusById(project.statusId);
  const date=new Date(project.createdAt).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric"});
  const bs=status?`background:${hexToRgba(status.color,.15)};color:${status.color};border-color:${hexToRgba(status.color,.3)}`:"";
  const thumb=getThumb1(project);
  card.innerHTML=`<div class="short-thumb">${thumb?`<img src="${escHtml(thumb)}" alt="" loading="lazy"/>`:`<div class="short-thumb-placeholder"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>`}<button class="short-options-btn" title="Options">⋮</button></div><div class="short-body"><div class="short-title">${escHtml(project.title)}</div><div class="short-footer">${status?`<span class="status-badge" style="${bs}"><span class="status-dot" style="background:${status.color}"></span>${escHtml(status.name)}</span>`:""}<span class="card-date">${date}</span></div></div>`;
  card.querySelector(".short-options-btn").addEventListener("click",e=>{ e.stopPropagation(); showContextMenu(e.clientX,e.clientY,"project",project.id); });
  card.addEventListener("click",()=>showCreateView(project.id));
  return card;
}

function createLiveCard(project) {
  const card=document.createElement("div"); card.className="project-card project-card-live";
  const status=getStatusById(project.statusId);
  const date=new Date(project.createdAt).toLocaleDateString("fr-FR",{day:"numeric",month:"short",year:"numeric"});
  const bs=status?'background:'+hexToRgba(status.color,.15)+';color:'+status.color+';border-color:'+hexToRgba(status.color,.3):'';
  const thumb=getThumb1(project);
  card.innerHTML='<div class="card-thumb">'+(thumb?'<img src="'+escHtml(thumb)+'" alt="" loading="lazy"/>':'<div class="card-thumb-placeholder live-thumb-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/></svg></div>')+'<span class="live-badge">LIVE</span><button class="card-options-btn" title="Options">⋮</button></div><div class="card-body"><div class="card-title">'+escHtml(project.title)+'</div>'+(project.desc?'<div class="card-desc">'+escHtml(project.desc)+'</div>':'')+'<div class="card-footer">'+(status?'<span class="status-badge" style="'+bs+'"><span class="status-dot" style="background:'+status.color+'"></span>'+escHtml(status.name)+'</span>':'<span></span>')+'<span class="card-date">'+date+'</span></div></div>';
  card.querySelector(".card-options-btn").addEventListener("click",e=>{ e.stopPropagation(); showContextMenu(e.clientX,e.clientY,"project",project.id); });
  card.addEventListener("click",()=>showCreateView(project.id));
  return card;
}

function hexToRgba(hex,alpha){ const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16); return `rgba(${r},${g},${b},${alpha})`; }
function escHtml(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function render() {
  renderChainTabs(); renderProjects();
  filterRecent.classList.toggle("active",activeFilter==="recent");
  filterDate.classList.toggle("active",activeFilter==="date");
  filterStatus.classList.toggle("active",activeFilter==="status");
  btnNewProject.style.display=state.activeChainId?"":"none";
}

// ── CHAIN MODAL ──
let pendingChain=null;
function openModalChain() { chainDisplayName.value=""; chainUsername.value=""; chainDisplayName.style.borderColor=""; modalChain.style.display="flex"; setTimeout(()=>chainDisplayName.focus(),50); }
btnAddChain.addEventListener("click",openModalChain);
closeModalChain.addEventListener("click",()=>modalChain.style.display="none");
cancelChain.addEventListener("click",()=>modalChain.style.display="none");
modalChain.addEventListener("click",e=>{ if(e.target===modalChain)modalChain.style.display="none"; });
confirmChain.addEventListener("click",()=>{
  const name=chainDisplayName.value.trim(),user=chainUsername.value.trim();
  if(!name){chainDisplayName.style.borderColor="var(--danger)";return;}
  chainDisplayName.style.borderColor="";
  pendingChain={id:uid(),name,username:user,avatarUrl:null,createdAt:Date.now()};
  modalChain.style.display="none"; openAvatarModal(user);
});

// ── AVATAR MODAL ──
let selectedAvatarUrl=null,importedAvatarDataUrl=null;
function openAvatarModal(username){
  selectedAvatarUrl=null;importedAvatarDataUrl=null;
  avatarPreviewWrap.style.display="none";importZone.style.display="";importAvatarFile.value="";
  avatarTabYT.classList.add("active");avatarTabImport.classList.remove("active");
  avatarPanelYT.classList.add("active");avatarPanelImport.classList.remove("active");
  username?loadYTAvatars(username):(avatarGrid.innerHTML=`<div class="avatar-error" style="grid-column:1/-1">Aucun nom d'utilisateur YouTube fourni.</div>`);
  modalAvatar.style.display="flex";
}
function loadYTAvatars(username){
  avatarGrid.innerHTML=`<div class="avatar-loading" style="grid-column:1/-1"><div class="spinner"></div>Recherche…</div>`;
  const u=username.replace(/^@/,"");
  const candidates=[{name:u,handle:`@${u}`},{name:u+" 2",handle:`@${u}2`},{name:u+" Gaming",handle:`@${u}gaming`},{name:u+" Music",handle:`@${u}music`},{name:u+" Vlog",handle:`@${u}vlog`},{name:u+" Extra",handle:`@${u}extra`},{name:u+" Shorts",handle:`@${u}shorts`},{name:u+" Live",handle:`@${u}live`},{name:u+" Fr",handle:`@${u}fr`},{name:u+" Clips",handle:`@${u}clips`}];
  avatarGrid.innerHTML="";
  candidates.forEach((c,i)=>{
    const clean=c.handle.replace(/^@/,""),url=`https://unavatar.io/youtube/${clean}`;
    const item=document.createElement("div");item.className="avatar-item";item.dataset.url=url;
    const img=document.createElement("img");img.src=url;img.alt=c.name;
    img.onerror=()=>{item.style.opacity="0.3";item.style.pointerEvents="none";};
    img.onload=()=>{if(i===0&&!selectedAvatarUrl){item.classList.add("selected");selectedAvatarUrl=url;}};
    const nameEl=document.createElement("div");nameEl.className="av-name";nameEl.textContent=c.name;
    const handleEl=document.createElement("div");handleEl.className="av-handle";handleEl.textContent=c.handle;
    item.append(img,nameEl,handleEl);
    item.addEventListener("click",()=>{ document.querySelectorAll(".avatar-item").forEach(el=>el.classList.remove("selected")); item.classList.add("selected");selectedAvatarUrl=url;importedAvatarDataUrl=null; });
    avatarGrid.appendChild(item);
  });
}
avatarTabYT.addEventListener("click",()=>{avatarTabYT.classList.add("active");avatarTabImport.classList.remove("active");avatarPanelYT.classList.add("active");avatarPanelImport.classList.remove("active");});
avatarTabImport.addEventListener("click",()=>{avatarTabImport.classList.add("active");avatarTabYT.classList.remove("active");avatarPanelImport.classList.add("active");avatarPanelYT.classList.remove("active");});
importZone.addEventListener("click",()=>importAvatarFile.click());
importAvatarFile.addEventListener("change",e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=ev=>{importedAvatarDataUrl=ev.target.result;avatarPreviewImg.src=importedAvatarDataUrl;avatarPreviewWrap.style.display="flex";importZone.style.display="none";selectedAvatarUrl=null;};r.readAsDataURL(file);});
btnChangeImport.addEventListener("click",()=>{importedAvatarDataUrl=null;avatarPreviewWrap.style.display="none";importZone.style.display="";importAvatarFile.value="";});
function closeAvatarModal(){modalAvatar.style.display="none";pendingChain=null;}
cancelAvatar.addEventListener("click",closeAvatarModal);
closeModalAvatar.addEventListener("click",closeAvatarModal);
modalAvatar.addEventListener("click",e=>{if(e.target===modalAvatar)closeAvatarModal();});
confirmAvatar.addEventListener("click",()=>{
  if(!pendingChain)return;
  pendingChain.avatarUrl=importedAvatarDataUrl||selectedAvatarUrl||null;
  state.chains.push(pendingChain);state.activeChainId=pendingChain.id;pendingChain=null;
  saveState();modalAvatar.style.display="none";render();
});

// ── CREATE / EDIT PAGE ──
let editingProjectId=null;
let thumbDataUrls=["","",""]; // 3 miniature slots
let activeThumbIdx=0;

function openCreatePage(editId) {
  editingProjectId=editId||null;
  thumbDataUrls=["","",""];
  activeThumbIdx=0;

  // Populate chains
  createChainSelect.innerHTML="";
  state.chains.forEach(c=>{ const o=document.createElement("option");o.value=c.id;o.textContent=c.name;createChainSelect.appendChild(o); });
  if(state.activeChainId) createChainSelect.value=state.activeChainId;

  // Populate statuses
  createStatus.innerHTML="";
  state.statuses.forEach(s=>{ const o=document.createElement("option");o.value=s.id;o.textContent=s.name;createStatus.appendChild(o); });

  inspirationPreview.style.display="none"; inspirationUrl.value="";
  // Show delete button only when editing an existing project
  const delBtn=document.getElementById("btnDeleteProject");
  if(delBtn) delBtn.style.display=editId?"":"none";

  if(editId){
    const p=state.projects.find(x=>x.id===editId); if(!p)return;
    createTitle.value=p.title;
    createStatus.value=p.statusId;
    createChainSelect.value=p.chainId;
    createPubDate.value=p.pubDate||"";
    createDesc.value=p.desc||"";
    document.querySelectorAll("input[name=projectType]").forEach(r=>r.checked=r.value===(p.type||"video"));
    thumbDataUrls=p.thumbs?([...p.thumbs,"","",""].slice(0,3)):[(p.thumb||""),"",""];
  } else {
    createTitle.value=""; createPubDate.value=""; createDesc.value="";
    document.querySelectorAll("input[name=projectType]").forEach(r=>r.checked=r.value==="video");
  }

  updateCharCount();
  renderThumbSlots();
  setActiveThumbTab(0);
}

function renderThumbSlots(){
  thumbSlots.innerHTML="";
  for(let i=0;i<3;i++){
    const slot=document.createElement("div"); slot.className="thumb-slot"+(i===activeThumbIdx?" active":""); slot.dataset.idx=i;
    if(thumbDataUrls[i]){
      slot.innerHTML=`<div class="thumb-preview-wrap"><img src="${escHtml(thumbDataUrls[i])}" alt=""/><button class="thumb-remove-btn" data-idx="${i}">✕ Supprimer</button></div>`;
      slot.querySelector(".thumb-remove-btn").addEventListener("click",e=>{ e.stopPropagation(); thumbDataUrls[+e.target.dataset.idx]=""; renderThumbSlots(); setActiveThumbTab(+e.target.dataset.idx); });
    } else {
      const dz=document.createElement("div"); dz.className="thumb-drop-zone";
      dz.innerHTML=`<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg><p>Cliquez pour télécharger ou glissez-déposez</p><span>PNG, JPG, WEBP (MAX. 5MB)</span>`;
      const fi=document.createElement("input"); fi.type="file"; fi.accept="image/*"; fi.style.display="none"; fi.dataset.idx=i;
      dz.appendChild(fi);
      dz.addEventListener("click",()=>fi.click());
      dz.addEventListener("dragover",e=>{e.preventDefault();dz.style.borderColor="var(--accent)";});
      dz.addEventListener("dragleave",()=>{dz.style.borderColor="";});
      dz.addEventListener("drop",e=>{e.preventDefault();dz.style.borderColor="";const f=e.dataTransfer.files[0];if(f&&f.type.startsWith("image/"))loadThumbFile(f,i);});
      fi.addEventListener("change",e=>{const f=e.target.files[0];if(f)loadThumbFile(f,i);});
      slot.appendChild(dz);
    }
    thumbSlots.appendChild(slot);
  }
}

function compressImage(dataUrl, maxWidth, quality, callback){
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    let w = img.width, h = img.height;
    if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth; }
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
    callback(canvas.toDataURL("image/jpeg", quality));
  };
  img.onerror = () => callback(dataUrl);
  img.src = dataUrl;
}

function loadThumbFile(file, idx){
  const reader = new FileReader();
  reader.onload = ev => {
    compressImage(ev.target.result, 960, 0.75, compressed => {
      thumbDataUrls[idx] = compressed;
      renderThumbSlots();
      setActiveThumbTab(idx);
    });
  };
  reader.readAsDataURL(file);
}

function setActiveThumbTab(idx){
  activeThumbIdx=idx;
  thumbTabs.querySelectorAll(".thumb-tab").forEach((t,i)=>t.classList.toggle("active",i===idx));
  thumbSlots.querySelectorAll(".thumb-slot").forEach((s,i)=>s.classList.toggle("active",i===idx));
}
thumbTabs.addEventListener("click",e=>{ const btn=e.target.closest(".thumb-tab"); if(btn)setActiveThumbTab(+btn.dataset.idx); });

// Description char count
createDesc.addEventListener("input",updateCharCount);
function updateCharCount(){ charCount.textContent=createDesc.value.length+" caractères"; }

// Inspiration (YouTube thumbnail fetch)
btnFetchInspiration.addEventListener("click",()=>{
  const url=inspirationUrl.value.trim(); if(!url)return;
  // Extract video ID and build thumbnail URL
  const match=url.match(/(?:v=|\/embed\/|\.be\/)([A-Za-z0-9_-]{11})/);
  if(!match){ alert("Lien YouTube invalide."); return; }
  const vid=match[1];
  const thumbUrl=`https://img.youtube.com/vi/${vid}/maxresdefault.jpg`;
  inspirationImg.src=thumbUrl;
  inspirationPreview.style.display="";
});
btnUseInspiration.addEventListener("click",()=>{
  if(!inspirationImg.src)return;
  // Fetch as data URL for storage
  const img=new Image(); img.crossOrigin="anonymous"; img.src=inspirationImg.src;
  img.onload=()=>{
    const canvas=document.createElement("canvas"); canvas.width=img.width; canvas.height=img.height;
    canvas.getContext("2d").drawImage(img,0,0);
    try { thumbDataUrls[0]=canvas.toDataURL(); renderThumbSlots(); setActiveThumbTab(0); }
    catch { thumbDataUrls[0]=inspirationImg.src; renderThumbSlots(); setActiveThumbTab(0); }
  };
  img.onerror=()=>{ thumbDataUrls[0]=inspirationImg.src; renderThumbSlots(); setActiveThumbTab(0); };
});

// Save / Delete
btnBackToList.addEventListener("click",()=>showListView());
btnSaveProject.addEventListener("click",saveProject);

const btnDeleteProject=$("btnDeleteProject");
if(btnDeleteProject){
  btnDeleteProject.addEventListener("click",()=>{
    if(!editingProjectId)return;
    if(!confirm("Supprimer ce projet ? Cette action est irréversible."))return;
    state.projects=state.projects.filter(p=>p.id!==editingProjectId);
    saveState(); showListView(); render();
  });
}

function saveProject(){
  const title=createTitle.value.trim();
  if(!title){createTitle.style.borderColor="var(--danger)";createTitle.focus();return;}
  createTitle.style.borderColor="";
  const type=document.querySelector("input[name=projectType]:checked")?.value||"video";
  const chainId=createChainSelect.value, statusId=createStatus.value;
  const pubDate=createPubDate.value, desc=createDesc.value.trim();
  const thumbs=thumbDataUrls.map(t=>t||"");

  if(editingProjectId){
    const p=state.projects.find(x=>x.id===editingProjectId);
    if(p){p.title=title;p.type=type;p.chainId=chainId;p.statusId=statusId;p.pubDate=pubDate;p.desc=desc;p.thumbs=thumbs;p.thumb=thumbs[0];}
  } else {
    state.projects.push({id:uid(),chainId,title,type,statusId,pubDate,desc,thumbs,thumb:thumbs[0],createdAt:Date.now()});
  }
  state.activeChainId=chainId;
  saveState(); showListView(); render();
}

btnNewProject.addEventListener("click",()=>{ if(!state.activeChainId){openModalChain();return;} showCreateView(null); });

// ── SETTINGS MODAL ──
btnSettings.addEventListener("click",()=>{ renderStatutsList();renderChainesSettings();modalSettings.style.display="flex"; });
closeModalSettings.addEventListener("click",()=>modalSettings.style.display="none");
modalSettings.addEventListener("click",e=>{ if(e.target===modalSettings)modalSettings.style.display="none"; });

function renderStatutsList(){
  statutsList.innerHTML="";
  state.statuses.forEach((s,idx)=>{
    const item=document.createElement("div"); item.className="statut-item"; item.dataset.id=s.id; item.draggable=true;
    item.innerHTML=`<span class="drag-handle" title="Déplacer">⠿</span><span class="statut-color-dot" style="background:${s.color}"></span><span class="statut-name">${escHtml(s.name)}</span>`;
    addDragEvents(item,"statuts");
    item.addEventListener("contextmenu",e=>{e.preventDefault();showContextMenu(e.clientX,e.clientY,"status",s.id);});
    statutsList.appendChild(item);
  });
}

function renderChainesSettings(){
  chainesSettingsList.innerHTML="";
  if(!state.chains.length){chainesSettingsList.innerHTML=`<p style="color:var(--text2);font-size:13px;padding:8px">Aucune chaîne.</p>`;return;}
  state.chains.forEach(c=>{
    const item=document.createElement("div"); item.className="chaine-settings-item"; item.dataset.id=c.id; item.draggable=true;
    const av=c.avatarUrl?`<div class="chaine-settings-avatar"><img src="${escHtml(c.avatarUrl)}" /></div>`:`<div class="chaine-settings-avatar">${c.name.charAt(0).toUpperCase()}</div>`;
    item.innerHTML=`<span class="drag-handle" title="Déplacer">⠿</span>${av}<span style="flex:1">${escHtml(c.name)}</span>${c.username?`<span style="color:var(--text2);font-size:12px">@${escHtml(c.username)}</span>`:""}`;
    addDragEvents(item,"chaines");
    item.addEventListener("contextmenu",e=>{e.preventDefault();showContextMenu(e.clientX,e.clientY,"chain",c.id);});
    chainesSettingsList.appendChild(item);
  });
}

btnAddStatus.addEventListener("click",()=>{
  const name=newStatusName.value.trim(); if(!name){newStatusName.style.borderColor="var(--danger)";return;}
  newStatusName.style.borderColor="";
  state.statuses.push({id:uid(),name,color:newStatusColor.value});
  newStatusName.value=""; saveState();renderStatutsList();render();
});

// ── DRAG & DROP REORDER ──
let dragSrc=null, dragList=null;
function addDragEvents(item,listType){
  item.addEventListener("dragstart",e=>{ dragSrc=item; dragList=listType; item.classList.add("dragging"); e.dataTransfer.effectAllowed="move"; });
  item.addEventListener("dragend",()=>{ item.classList.remove("dragging"); document.querySelectorAll(".drag-over").forEach(el=>el.classList.remove("drag-over")); });
  item.addEventListener("dragover",e=>{ e.preventDefault(); e.dataTransfer.dropEffect="move"; if(item!==dragSrc)item.classList.add("drag-over"); });
  item.addEventListener("dragleave",()=>item.classList.remove("drag-over"));
  item.addEventListener("drop",e=>{
    e.preventDefault(); item.classList.remove("drag-over");
    if(!dragSrc||dragSrc===item||dragList!==listType)return;
    const items=dragList==="statuts"?state.statuses:state.chains;
    const srcId=dragSrc.dataset.id, dstId=item.dataset.id;
    const srcIdx=items.findIndex(x=>x.id===srcId), dstIdx=items.findIndex(x=>x.id===dstId);
    if(srcIdx<0||dstIdx<0)return;
    const [moved]=items.splice(srcIdx,1); items.splice(dstIdx,0,moved);
    saveState();
    if(dragList==="statuts")renderStatutsList();
    else{renderChainesSettings();renderChainTabs();}
  });
}

// ── CONTEXT MENU ──
let ctxTarget=null;
const ctxEdit=$("ctxEdit");
function showContextMenu(x,y,type,id){
  ctxTarget={type,id};
  if(ctxEdit) ctxEdit.style.display=(type==="project")?"":"none";
  ctxRename.style.display=(type==="status")?"":"none";
  contextMenu.style.left=x+"px";contextMenu.style.top=y+"px";contextMenu.style.display="";
  requestAnimationFrame(()=>{const rect=contextMenu.getBoundingClientRect();if(rect.right>window.innerWidth)contextMenu.style.left=(x-rect.width)+"px";if(rect.bottom>window.innerHeight)contextMenu.style.top=(y-rect.height)+"px";});
}
function hideContextMenu(){contextMenu.style.display="none";ctxTarget=null;}

if(ctxEdit){
  ctxEdit.addEventListener("click",()=>{
    if(!ctxTarget||ctxTarget.type!=="project")return;
    hideContextMenu(); showCreateView(ctxTarget.id);
  });
}

ctxRename.addEventListener("click",()=>{
  if(!ctxTarget)return;
  if(ctxTarget.type==="status"){const s=state.statuses.find(x=>x.id===ctxTarget.id);if(s){renameTitle.textContent="Renommer le statut";renameInput.value=s.name;modalRename.style.display="flex";setTimeout(()=>renameInput.focus(),50);}}
  hideContextMenu();
});
ctxDelete.addEventListener("click",()=>{
  if(!ctxTarget)return;
  if(ctxTarget.type==="status"){state.statuses=state.statuses.filter(s=>s.id!==ctxTarget.id);state.projects.forEach(p=>{if(p.statusId===ctxTarget.id)p.statusId=state.statuses[0]?.id||null;});}
  else if(ctxTarget.type==="chain"){state.chains=state.chains.filter(c=>c.id!==ctxTarget.id);state.projects=state.projects.filter(p=>p.chainId!==ctxTarget.id);if(state.activeChainId===ctxTarget.id)state.activeChainId=state.chains[0]?.id||null;}
  else if(ctxTarget.type==="project"){
    if(!confirm("Supprimer ce projet ?"))return;
    state.projects=state.projects.filter(p=>p.id!==ctxTarget.id);
  }
  saveState();renderStatutsList();renderChainesSettings();render();hideContextMenu();
});
closeModalRename.addEventListener("click",()=>modalRename.style.display="none");
cancelRename.addEventListener("click",()=>modalRename.style.display="none");
confirmRename.addEventListener("click",()=>{
  const val=renameInput.value.trim(); if(!val)return;
  const s=state.statuses.find(x=>x.id===ctxTarget?.id); if(s)s.name=val;
  saveState();modalRename.style.display="none";renderStatutsList();render();
});
renameInput.addEventListener("keydown",e=>{if(e.key==="Enter")confirmRename.click();});

// ── KEYBOARD ──
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){[modalChain,modalSettings,modalRename,modalAvatar].forEach(m=>m.style.display="none");hideContextMenu();}
  if(e.key==="s"&&(e.ctrlKey||e.metaKey)&&viewCreate.style.display!=="none"){e.preventDefault();saveProject();}
});

// ── INIT ──
render();
