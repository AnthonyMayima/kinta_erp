'use strict';
/* ════════════════════════════════════════════
   DATA
════════════════════════════════════════════ */
const CATS = {
  Alimentation:['Céréales & Féculents','Huiles & Graisses','Épicerie sèche','Produits laitiers','Conserves','Condiments','Snacks'],
  Hygiène:['Entretien ménager','Hygiène personnelle','Produits bébé','Désinfectants'],
  Boissons:['Eaux & Softs','Jus de fruits','Boissons énergisantes','Alcools'],
  Quincaillerie:['Articles de maison','Outils','Visserie','Électricité'],
  Électronique:['Téléphones','Accessoires','Audio','Informatique'],
  Textile:['Vêtements homme','Vêtements femme','Enfants','Tissu'],
  'Matériaux BTP':['Ciment & Mortier','Peinture','Tuyauterie','Carrelage'],
  Autre:['Divers']
};
const STORE_KEY = 'kinta_v4_db';
const TOKEN_KEY = 'kinta_api_token';
let API_TOKEN = sessionStorage.getItem(TOKEN_KEY) || '';
let STATE_VERSION = null;
let TEST_CLOCK_ENABLED = false;
let TEST_CLOCK_ACTIVE = false;
let TEST_CLOCK_OFFSET_MS = 0;

async function apiCall(method, endpoint, body){
  const options={method,headers:{'Content-Type':'application/json'}};
  if(API_TOKEN)options.headers.Authorization='Bearer '+API_TOKEN;
  if(body!==undefined)options.body=JSON.stringify(body);
  let response;
  try{response=await fetch('/api'+endpoint,options);}
  catch(_){throw new Error('Serveur inaccessible. Vérifiez votre connexion.');}
  let data={};try{data=await response.json();}catch(_){}
  if(response.status===401&&endpoint!=='/auth/login'){API_TOKEN='';sessionStorage.removeItem(TOKEN_KEY);}
  if(!response.ok){const error=new Error(data.error||'Erreur serveur');error.code=data.code;error.status=response.status;throw error;}
  return data;
}

// Données de démonstration d'une nouvelle boutique (Brazzaville, montants en FCFA).
const DEF = {
  settings:{nom:'Boutique Poto-Poto',adresse:'Poto-Poto, Brazzaville',tel:'+242 06 XXX XX XX',email:'',rccm:'BZV-2024-XXXX',niu:'',devise:'XAF',tva:18,mentions:"En cas de retard de paiement, des pénalités de 1,5% par mois seront appliquées."},
  clients:[
    {id:'C001',nom:'Épicerie Maman Ngo',tel:'+242 06 521 44 12',email:'ngo@gmail.com',ville:'Brazzaville',solde:85000,type:'Détaillant',credit:200000},
    {id:'C002',nom:'Commerce Général Mbemba',tel:'+242 05 332 19 87',email:'mbemba@yahoo.fr',ville:'Pointe-Noire',solde:0,type:'Grossiste',credit:500000},
    {id:'C003',nom:'Dist. Bouanga & Fils',tel:'+242 06 774 28 01',email:'',ville:'Brazzaville',solde:120000,type:'Grossiste',credit:300000},
    {id:'C004',nom:'Marché Central SARL',tel:'+242 05 111 55 33',email:'',ville:'Dolisie',solde:0,type:'Détaillant',credit:100000},
    {id:'C005',nom:'Épicerie Mama Rose',tel:'+242 06 888 12 45',email:'rose@gmail.com',ville:'Brazzaville',solde:35000,type:'Détaillant',credit:150000},
  ],
  produits:[
    {id:'P001',nom:'Riz parfumé 25kg',ref:'RIZ-001',bc:'3012345000001',cat:'Alimentation',scat:'Céréales & Féculents',stk:120,min:20,pa:12000,pv:15000,lot:'LOT-A1',exp:'2027-03-01'},
    {id:'P002',nom:'Huile végétale 5L',ref:'HUI-002',bc:'3012345000002',cat:'Alimentation',scat:'Huiles & Graisses',stk:45,min:20,pa:4500,pv:5500,lot:'',exp:'2026-09-15'},
    {id:'P003',nom:'Sucre raffiné 50kg',ref:'SUC-003',bc:'3012345000003',cat:'Alimentation',scat:'Épicerie sèche',stk:0,min:10,pa:22000,pv:27000,lot:'',exp:'2027-12-01'},
    {id:'P004',nom:'Farine de blé 25kg',ref:'FAR-004',bc:'',cat:'Alimentation',scat:'Céréales & Féculents',stk:6,min:15,pa:8000,pv:10000,lot:'LOT-B2',exp:'2026-08-01'},
    {id:'P005',nom:'Savon Paillettes 1kg',ref:'SAV-005',bc:'',cat:'Hygiène',scat:'Entretien ménager',stk:85,min:30,pa:700,pv:900,lot:'',exp:''},
    {id:'P006',nom:'Lait en poudre 400g',ref:'LAI-006',bc:'',cat:'Alimentation',scat:'Produits laitiers',stk:32,min:20,pa:3500,pv:4500,lot:'LOT-C3',exp:'2026-07-01'},
    {id:'P007',nom:'Eau minérale 1.5L',ref:'EAU-007',bc:'',cat:'Boissons',scat:'Eaux & Softs',stk:200,min:50,pa:500,pv:700,lot:'',exp:'2026-12-01'},
    {id:'P008',nom:'Soda 33cl',ref:'SOD-008',bc:'',cat:'Boissons',scat:'Boissons énergisantes',stk:0,min:24,pa:400,pv:600,lot:'',exp:'2026-10-01'},
  ],
  fournisseurs:[
    {id:'F001',nom:'Diallo & Fils SARL',tel:'+242 06 210 33 44',email:'diallo@gmail.com',cat:'Alimentation',adr:'Marché Total',derniere:'2026-04-20'},
    {id:'F002',nom:'Import-Export Nguema',tel:'+242 05 887 22 11',email:'nguema@yahoo.fr',cat:'Import-export',adr:'Port de Pointe-Noire',derniere:'2026-04-18'},
  ],
  factures:[
    {id:'V001',num:'TK-2026-00128',client:'Épicerie Maman Ngo',date:'2026-05-12',ech:'2026-06-12',montant:125000,statut:'Payée',mode:'Espèces',lignes:[{d:'Riz parfumé 25kg',q:5,pu:15000,t:75000},{d:'Huile végétale 5L',q:10,pu:5000,t:50000}]},
    {id:'V002',num:'TK-2026-00127',client:'Commerce Général Mbemba',date:'2026-05-12',ech:'2026-06-12',montant:80000,statut:'Payée',mode:'Mobile Money (MTN)',lignes:[]},
    {id:'V003',num:'TK-2026-00126',client:'Dist. Bouanga & Fils',date:'2026-05-12',ech:'2026-06-12',montant:200000,statut:'Payée',mode:'Mobile Money (MTN)',lignes:[]},
    {id:'V004',num:'TK-2026-00125',client:'Marché Central SARL',date:'2026-05-11',ech:'2026-06-11',montant:45000,statut:'En attente',mode:'Espèces',lignes:[]},
    {id:'V005',num:'TK-2026-00124',client:'Épicerie Mama Rose',date:'2026-05-11',ech:'2026-06-11',montant:95000,statut:'En attente',mode:'Carte bancaire',lignes:[]},
    {id:'V006',num:'TK-2026-00123',client:'Épicerie Maman Ngo',date:'2026-05-11',ech:'2026-06-11',montant:150000,statut:'Payée',mode:'Mobile Money',lignes:[]},
  ],
  mouvements:[
    {id:'MV001',date:'2026-05-12',lib:'Vente TK-2026-00128',type:'in',montant:125000,mode:'Espèces'},
    {id:'MV002',date:'2026-05-12',lib:'Achat stock fournisseur - Facture A-125',type:'out',montant:80000,mode:'Espèces'},
    {id:'MV003',date:'2026-05-12',lib:'Vente TK-2026-00127',type:'in',montant:80000,mode:'Mobile Money (MTN)'},
    {id:'MV004',date:'2026-05-12',lib:'Transfert vers Mobile Money',type:'out',montant:200000,mode:'Mobile Money'},
    {id:'MV005',date:'2026-05-11',lib:'Vente TK-2026-00126',type:'in',montant:200000,mode:'Mobile Money (MTN)'},
    {id:'MV006',date:'2026-05-11',lib:'Loyer local commercial',type:'out',montant:150000,mode:'Virement'},
  ],
  depenses:[
    {id:'D001',date:'2026-05-12',lib:'Achat marchandises – Facture A-125',cat:'Achat de stock',montant:80000,mode:'Espèces'},
    {id:'D002',date:'2026-05-11',lib:'Loyer local commercial',cat:'Loyer',montant:150000,mode:'Virement'},
    {id:'D003',date:'2026-05-10',lib:'Transport livraison Poto-Poto',cat:'Transport',montant:25000,mode:'Espèces'},
  ],
  employes:[
    {id:'E001',prenom:'Marie',nom:'Ngoma',poste:'Caissière',salaire:75000,tel:'+242 06 111 22 33',date:'2023-03-01',pres:98},
    {id:'E002',prenom:'Paul',nom:'Boukaka',poste:'Magasinier',salaire:65000,tel:'+242 06 444 55 66',date:'2022-07-15',pres:95},
    {id:'E003',prenom:'Sophie',nom:'Malonga',poste:'Vendeuse',salaire:60000,tel:'+242 05 777 88 99',date:'2024-01-10',pres:92},
    {id:'E004',prenom:'André',nom:'Mvioka',poste:'Comptable',salaire:100000,tel:'+242 06 321 00 11',date:'2021-11-01',pres:100},
    {id:'E005',prenom:'Céline',nom:'Louzolo',poste:'Vendeuse',salaire:60000,tel:'+242 05 654 32 10',date:'2024-06-01',pres:88},
    {id:'E006',prenom:'Jules',nom:'Nkaya',poste:'Livreur',salaire:55000,tel:'+242 06 876 54 32',date:'2023-09-01',pres:90},
  ],
  pos_day:{count:0,ca:0,cash:0,mm:0},
  inventaires:[],
  reglements_clients:[],
  admin_notifications:[],
  conges:[],
  journal:[],
  commandes:[],
  achats:[],
  retours:[],
};

let db = JSON.parse(JSON.stringify(DEF));
let CU = null;
let cart = [];
let lc = {};
let curInv = -1;
let dashChart = null;
let rapportChart = null;

/* ════════════════ PERSISTENCE ════════════════ */
let _saveTimer=null;
let lastSavedState=null;
let pendingSave=null;
let pendingCashSale=null;
function userStoreKey(){return CU?.id?STORE_KEY+'_'+CU.id:STORE_KEY;}
async function loadData(){
  let local=null;try{const raw=localStorage.getItem(userStoreKey());if(raw)local=JSON.parse(raw);}catch(_){}
  if(!API_TOKEN){if(local)db={...DEF,...local};return;}
  try{const result=await apiCall('GET','/state');STATE_VERSION=Number(result.version)||0;if(result.state){db=mergeServerState(result.state);lastSavedState=JSON.stringify(safeState());}else if(local&&CU?.role==='admin'){db={...DEF,...local};await persistServer();}}
  catch(e){if(local)db=mergeServerState(local);else db=mergeServerState({clients:[],produits:[],fournisseurs:[],factures:[],mouvements:[],depenses:[],employes:[]});toast(e.message,'amber');}
}
function mergeServerState(state){
  if(CU?.role==='admin')return {...DEF,...state,settings:{...DEF.settings,...(state.settings||{})}};
  const base={...DEF,settings:{...DEF.settings},clients:[],produits:[],fournisseurs:[],factures:[],mouvements:[],depenses:[],employes:[],inventaires:[],reglements_clients:[],admin_notifications:[],conges:[],journal:[],commandes:[],retours:[]};
  return {...base,...state,settings:{...base.settings,...(state.settings||{})}};
}
function safeState(){const state=JSON.parse(JSON.stringify(db));if(state.settings)delete state.settings.users;return state;}
async function persistServer(){
  if(!['admin','comptable'].includes(CU?.role))return true;
  if(!API_TOKEN)return false;
  while(pendingSave)await pendingSave;
  const state=safeState(),snapshot=JSON.stringify(state);
  if(snapshot===lastSavedState)return true;
  if(STATE_VERSION===null)return false;
  pendingSave=(async()=>{
    try{const result=await apiCall('PUT','/state',{state,base_version:STATE_VERSION});STATE_VERSION=Number(result.version);lastSavedState=snapshot;return true;}
    catch(e){toast((e.code==='STATE_CONFLICT'?'Conflit de synchronisation : exportez vos modifications avant de recharger. ':'Sauvegarde serveur impossible : ')+e.message,'red');return false;}
  })();
  try{return await pendingSave;}finally{pendingSave=null;}
}
function saveAll(){try{localStorage.setItem(userStoreKey(),JSON.stringify(safeState()));}catch(_){}clearTimeout(_saveTimer);_saveTimer=setTimeout(persistServer,500);}
setInterval(()=>{if(CU)saveAll();},30000);
if(window.kintaAPI){window.kintaAPI.loadData().then(d=>{if(d)db={...DEF,...d};}).catch(()=>{});}

/* ════════════════ HELPERS ════════════════ */
const fmt = n => Math.round(n).toLocaleString(LOCALE);
const appNow = () => new Date(Date.now()+TEST_CLOCK_OFFSET_MS);
const today = () => appNow().toISOString().split('T')[0];
const now = () => appNow().toLocaleString(LOCALE);
const uid = () => Math.random().toString(36).slice(2,8).toUpperCase();
const g = id => document.getElementById(id);
const gv = id => {const e=g(id);if(!e)return '';return isMoneyInput(id)&&e.value!==''?String(toBase(parseFloat(e.value)||0)):e.value;};
const sg = (id,v) => {const e=g(id);if(e)e.textContent=v;};
const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
// Affichage JJ/MM/AAAA d'une date stockée en AAAA-MM-JJ (l'heure éventuelle est conservée). Le stockage reste inchangé.
const fmtDate = value => {const text=String(value ?? '');const m=/^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(text);return m?`${m[3]}/${m[2]}/${m[1]}${m[4].replace(/^T/,' ')}`:text;};
// Icône au trait du sprite déclaré dans index.html (#i-…).
const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
// Pastille produit : initiale + couleur stable dérivée du nom.
const AVATAR_COLORS = [['#dcfce7','#166534'],['#dbeafe','#1e40af'],['#fef3c7','#92400e'],['#fce7f3','#9d174d'],['#ede9fe','#5b21b6'],['#cffafe','#155e75'],['#ffedd5','#9a3412'],['#e0e7ff','#3730a3'],['#f1f5f9','#334155'],['#ecfccb','#3f6212']];
function productAvatar(name,extraClass=''){
  const text=String(name||'').trim();let hash=0;for(const ch of text.toLocaleLowerCase('fr'))hash=(hash*31+ch.codePointAt(0))>>>0;
  const [bg,fg]=AVATAR_COLORS[hash%AVATAR_COLORS.length],initial=(text.match(/[\p{L}\p{N}]/u)?.[0]||'?').toLocaleUpperCase('fr');
  return `<span class="prod-avatar${extraClass?' '+extraClass:''}" style="background:${bg};color:${fg}" aria-hidden="true">${esc(initial)}</span>`;
}

/* ════════════════ AUTH ════════════════ */
let curRole = 'admin';
function selRole(r,btn){curRole=r;document.querySelectorAll('.auth-role').forEach(b=>b.classList.remove('on'));btn.classList.add('on');}
function doLogout(){confirmDo('Se déconnecter ?',async()=>{if(!await persistServer())return;API_TOKEN='';sessionStorage.removeItem(TOKEN_KEY);CU=null;location.reload();});}
async function registerBoutique(){
  const boutique_nom=gv('reg-shop-name').trim(),admin_login=gv('reg-admin-login').trim(),admin_password=gv('reg-admin-password'),button=g('reg-submit');
  if(!boutique_nom||!admin_login||admin_password.length<8){toast('Nom, identifiant et mot de passe de 8 caractères minimum requis','red');return;}
  if(button)button.disabled=true;
  try{
    const result=await apiCall('POST','/auth/register',{boutique_nom,boutique_adresse:gv('reg-shop-address').trim(),boutique_ville:gv('reg-shop-city').trim(),admin_login,admin_password,admin_nom:gv('reg-admin-name').trim()});
    API_TOKEN=result.token;sessionStorage.setItem(TOKEN_KEY,API_TOKEN);const user=result.user;
    CU={id:user.id,username:user.login,role:user.role,label:user.nom||user.login,initials:(user.nom||user.login||'U')[0].toUpperCase()};
    closeM('m-register-shop');g('auth-screen').style.display='none';g('app').style.display='flex';resetSessionTimer();await initApp();showWelcome(boutique_nom);toast('Boutique créée avec succès','green');
  }catch(e){toast(e.message,'red');}finally{if(button)button.disabled=false;}
}
const isLocalHost = () => ['localhost','127.0.0.1'].includes(location.hostname);
async function configureAuthScreen(){
  const hint=g('development-login-hint');if(hint)hint.hidden=!isLocalHost();
  try{const config=await apiCall('GET','/auth/config');TEST_CLOCK_ENABLED=!!config.test_clock_enabled;if(g('register-shop-button'))g('register-shop-button').style.display=config.registration_enabled?'flex':'none';}catch(_){}
}
function showWelcome(shopName){sg('welcome-shop-name',shopName||'votre boutique');g('welcome-shop')?.classList.add('open');}
function closeWelcome(){g('welcome-shop')?.classList.remove('open');}
function openHelpCenter(){openM('m-help');}
function welcomeGo(page){
  closeWelcome();
  const target=page==='utilisateurs'?'parametres':page,item=document.querySelector(`.sb-item[data-p="${target}"]`);
  nav(target,item);
  if(page==='parametres')setTimeout(()=>{g('p-tel')?.scrollIntoView({behavior:'smooth',block:'center'});g('p-tel')?.focus();},160);
  if(page==='produits')setTimeout(()=>{openM('m-prod');updScat();},120);
  if(page==='utilisateurs')setTimeout(()=>openM('m-user'),120);
}

function setupSteps(){
  const settings=db.settings||{},users=getUsers(),products=db.produits||[],sales=db.factures||[];
  return [
    {title:'Compléter la boutique',desc:'Adresse, téléphone et informations légales',done:!!String(settings.adresse||'').trim()&&!!String(settings.tel||'').trim(),page:'parametres'},
    {title:'Ajouter un produit',desc:'Prix d’achat, prix de vente et stock initial',done:products.length>0,page:'produits'},
    {title:'Créer votre équipe',desc:'Ajoutez au moins un compte en plus du vôtre',done:users.length>1,page:'utilisateurs'},
    {title:'Effectuer une vente test',desc:'Testez la caisse et contrôlez le ticket',done:sales.length>0,page:'caisse'}
  ];
}
function renderSetupGuide(){
  const list=g('setup-list'),guide=g('setup-guide');if(!list||!guide)return;
  const steps=setupSteps(),completed=steps.filter(step=>step.done).length,percent=Math.round(completed/steps.length*100);
  guide.hidden=completed===steps.length;
  guide.style.display=completed===steps.length?'none':'';
  if(completed===steps.length)return;
  list.innerHTML=steps.map((step,index)=>`<button type="button" class="setup-item ${step.done?'done':''}" onclick="welcomeGo('${step.page}')"><span class="setup-item-top"><span class="setup-item-num">ÉTAPE ${index+1}</span><span class="setup-check">${step.done?'✓':'→'}</span></span><strong>${step.title}</strong><span class="setup-item-desc">${step.done?'Terminée — cliquez pour modifier':step.desc}</span></button>`).join('');
  sg('setup-percent',percent+'%');sg('setup-count',completed+' sur '+steps.length+' étapes');
  const bar=g('setup-progress-bar');if(bar)bar.style.width=percent+'%';
  const message=g('setup-guide-message');if(message)message.textContent='Suivez ces étapes dans l’ordre. Kinta valide automatiquement votre progression.';
  const next=g('setup-next'),nextStep=steps.find(step=>!step.done);if(next){next.textContent=nextStep?'Continuer : '+nextStep.title:'Configuration terminée ✓';next.disabled=!nextStep;}
}
function startNextSetupStep(){const next=setupSteps().find(step=>!step.done);if(next)welcomeGo(next.page);else toast('Votre configuration est terminée ✓','green');}

/* ── SESSION TIMEOUT 60 min ── */
let _sessionTimer = null;
function resetSessionTimer(){
  clearTimeout(_sessionTimer);
  _sessionTimer = setTimeout(()=>{
    if(CU){
      saveAll();
      toast('Session expirée — Reconnectez-vous','amber');
      setTimeout(()=>{CU=null;location.reload();},2000);
    }
  }, 60*60*1000);
}
['mousemove','keydown','click','touchstart'].forEach(ev=>
  document.addEventListener(ev, resetSessionTimer, {passive:true})
);

/* ════════════════ INIT ════════════════ */
async function initApp(){
  await loadData();
  // Utilisateur dans la barre du haut
  sg('tb-uname',CU.label);sg('tb-ua',CU.initials);sg('tb-shop',db.settings?.nom||'Boutique');
  sg('sb-uname',CU.username);sg('sb-urole',CU.label);sg('sb-av',CU.initials);
  // Date
  g('tb-date').textContent=appNow().toLocaleDateString(LOCALE,{day:'numeric',month:'long',year:'numeric'});
  // Params
  loadParams();
  // Cat filters
  buildCats();
  buildPOS();
  updateAdminNotificationBell();
  // Render dashboard
  renderDash();
  // Keyboard shortcut
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();saveAll();toast('Données sauvegardées','green');}if(e.key==='Escape')document.querySelectorAll('.modal-overlay.open,.confirm-wrap.open').forEach(m=>m.classList.remove('open'));});
  document.addEventListener('click',e=>{if(!g('notification-wrap')?.contains(e.target))g('notification-panel')?.classList.remove('open');});
  // Electron
  if(window.kintaAPI){window.kintaAPI.onTriggerSave&&window.kintaAPI.onTriggerSave(()=>{saveAll();toast('Sauvegardé','green');});}
  toast('Bienvenue dans Kinta ERP, '+CU.label+' !','green');
}

/* ════════════════ NAVIGATION ════════════════ */
const PAGE_TITLES = {
  dashboard:'Tableau de bord',caisse:'Caisse (POS)',ventes:'Ventes',produits:'Produits & Stock',
  achats:'Achats de stock',
  stock:'Produits & Stock',clients:'Clients',tresorerie:'Trésorerie',depenses:'Trésorerie',
  rapports:'Rapports','autres-rapports':'Rapports',employes:'Employés',utilisateurs:'Utilisateurs',
  fournisseurs:'Fournisseurs',retours:'Retours',comptabilite:'Comptabilité',
  controle:'Contrôle et sauvegarde',parametres:'Paramètres',
  messagerie:'Messagerie',
};

const ROLE_ACCESS = Object.freeze({
  admin: Object.freeze(['dashboard','caisse','ventes','produits','achats','clients','tresorerie','depenses','rapports','autres-rapports','employes','utilisateurs','fournisseurs','retours','comptabilite','controle','parametres','messagerie']),
  caissier: Object.freeze(['caisse','ventes','messagerie']),
  vendeur: Object.freeze(['dashboard','produits','clients']),
  comptable: Object.freeze(['comptabilite','messagerie']),
});
function canAccessPage(page){
  const normalized=page==='stock'?'produits':page;
  return !!CU&&!!ROLE_ACCESS[CU.role]?.includes(normalized);
}
function applyRolePermissions(){
  document.body.dataset.role=CU?.role||'';
  const messageButton=document.querySelector('.tb-message');if(messageButton)messageButton.hidden=!canAccessPage('messagerie');
  document.querySelectorAll('.sb-item[data-p]').forEach(item=>{
    item.hidden=!canAccessPage(item.dataset.p);
    item.setAttribute('aria-hidden',String(item.hidden));
  });
  document.querySelectorAll('.sb-sec').forEach(section=>{
    let next=section.nextElementSibling,hasVisible=false;
    while(next&&!next.classList.contains('sb-sec')){if(next.classList.contains('sb-item')&&!next.hidden)hasVisible=true;next=next.nextElementSibling;}
    section.hidden=!hasVisible;
  });
}

/* Registre unique des rendus. Les fonctions sont résolues au moment du clic afin
   de conserver les versions enrichies déclarées plus bas dans le fichier. */
const PAGE_RENDERERS = {
  dashboard:()=>renderDash(),
  caisse:()=>buildPOS(),
  ventes:()=>renderVentes(),
  produits:()=>{renderProds();renderStock();},
  achats:()=>renderAchats(),
  clients:()=>renderCli(),
  tresorerie:()=>renderTreso(),
  depenses:()=>renderDep(),
  rapports:()=>renderRapports(),
  'autres-rapports':()=>{},
  employes:()=>renderEmp(),
  fournisseurs:()=>renderFourn(),
  retours:()=>renderRetours(),
  comptabilite:()=>{renderComptabilite();renderBalance();renderGrandLivre();renderTVA();renderBilanV62();},
  controle:()=>renderControle(),
  parametres:()=>loadParams(),
  messagerie:()=>loadMessenger(),
};
function nav(p,el){
  if(!canAccessPage(p)){toast('Accès non autorisé pour le rôle '+(CU?.label||CU?.role||''),'red');return false;}
  const stockRoute=p==='stock';
  if(stockRoute){p='produits';el=document.querySelector('.sb-item[data-p="produits"]');}
  const pg=g('page-'+p);
  if(!pg){toast('Page introuvable : '+(PAGE_TITLES[p]||p),'red');return;}
  document.querySelectorAll('.page').forEach(pg=>pg.classList.remove('on'));
  document.querySelectorAll('.sb-item').forEach(n=>n.classList.remove('on'));
  pg.classList.add('on');
  const activeItem=el||document.querySelector('.sb-item[data-p="'+p+'"]');
  if(activeItem)activeItem.classList.add('on');
  sg('pg-title',PAGE_TITLES[p]||p);
  const render=PAGE_RENDERERS[p];
  if(render){
    try{render();}
    catch(err){console.error('Erreur de rendu pour '+p,err);toast('Impossible de charger '+(PAGE_TITLES[p]||p),'red');}
  }
  if(stockRoute)switchProductTab('stock');
  if(window.innerWidth<900)document.body.classList.remove('sidebar-open');
  return true;
}

/* ════════════════ DASHBOARD ════════════════ */
function renderDash(){
  renderSetupGuide();updateKPIs();updateAlerts();updateSummary();renderActList();
  setTimeout(()=>renderDashChart(),80);
}
/* Indicateurs d'une journée (clé AAAA-MM-JJ) — mêmes définitions que la page Rapports :
   ventes = factures non annulées (crédit inclus), bénéfice = marge brute,
   encaissements = entrées de trésorerie du jour (ventes payées + règlements de crédits). */
function dayKey(offset=0){const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dayMetrics(key){
  const sales=salesMetrics((db.factures||[]).filter(f=>f.date===key&&f.statut!=='Annulée'));
  const enc=(db.mouvements||[]).filter(m=>m.type==='in'&&m.date===key).reduce((sum,m)=>sum+(Number(m.montant)||0),0);
  return {ventes:sales.total,enc,benef:sales.benef,count:sales.count};
}
function setKPITrend(id,current,previous){
  const el=g(id);if(!el)return;
  if(!previous){el.className='kpi-trend t-flat';el.textContent='— vs hier';el.title='Aucune donnée hier : comparaison impossible';return;}
  const pct=Math.round((current-previous)/previous*100),dir=pct>0?'up':pct<0?'dn':'flat';
  const arrow=dir==='up'?'<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>':dir==='dn'?'<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>':'';
  el.className='kpi-trend t-'+dir;el.title='Hier : '+money(previous);
  el.innerHTML=(arrow?`<svg viewBox="0 0 24 24">${arrow}</svg>`:'')+(pct>0?'+':'')+pct+'&nbsp;% vs hier';
}
function setKPIAmount(id,value){const el=g(id);if(!el)return;const unit='<span class="unit">'+esc(curSym())+'</span>';el.innerHTML=curBefore()?unit+'&nbsp;'+amt(value):amt(value)+'&nbsp;'+unit;}
function updateKPIs(){
  const cur=dayMetrics(dayKey(0)),prev=dayMetrics(dayKey(-1));
  const alerts=db.produits.filter(p=>p.stk===0||p.stk<=p.min).length;
  setKPIAmount('k-ca',cur.ventes);setKPIAmount('k-enc',cur.enc);setKPIAmount('k-benef',cur.benef);sg('k-trans',String(cur.count));
  setKPITrend('k-ca-trend',cur.ventes,prev.ventes);setKPITrend('k-enc-trend',cur.enc,prev.enc);
  setKPITrend('k-benef-trend',cur.benef,prev.benef);setKPITrend('k-trans-trend',cur.count,prev.count);
  sg('k-alerts',String(alerts));
  sg('badge-stk',String(alerts));
  updateAdminNotificationBell();
}
function updateAlerts(){
  const rupt=db.produits.filter(p=>p.stk===0).length;
  const low=db.produits.filter(p=>p.stk>0&&p.stk<=p.min).length;
  const att=db.factures.filter(f=>f.statut!=='Payée').length;
  const det=db.clients.filter(c=>c.solde>0).length;
  sg('aw-low',low+' produit(s) concerné(s)');sg('aw-rupt',rupt+' produit(s) en rupture');
  sg('aw-fac',att+' facture(s) en attente');sg('aw-dette',det+' client(s) doit(vent) de l\'argent');
}
function notifyAdminOfCashierSale(invoice){
  if(CU?.role!=='caissier'||!invoice)return;
  db.admin_notifications=db.admin_notifications||[];
  db.admin_notifications.unshift({id:'NOT'+uid(),type:'cashier_sale',createdAt:appNow().toISOString(),cashier:CU.username||CU.label,invoice:invoice.num,client:invoice.client||'Client comptant',amount:Number(invoice.montant)||0,read:false});
  db.admin_notifications=db.admin_notifications.slice(0,100);
}
function updateAdminNotificationBell(){
  const wrap=g('notification-wrap'),badge=g('notif-num');if(!wrap||!badge)return;
  const isAdmin=CU?.role==='admin';wrap.style.display=isAdmin?'block':'none';
  if(!isAdmin)return;
  const unread=(db.admin_notifications||[]).filter(n=>!n.read).length;
  badge.textContent=unread>99?'99+':String(unread);badge.style.display=unread?'block':'none';
  renderAdminNotifications();
}
function renderAdminNotifications(){
  const list=g('notification-list');if(!list||CU?.role!=='admin')return;
  const items=(db.admin_notifications||[]).slice(0,50);
  list.innerHTML=items.map(n=>`<button type="button" class="notification-item${n.read?'':' unread'}" onclick="openAdminNotification('${n.id}')"><div class="notification-item-title">Vente encaissée par ${esc(n.cashier)}</div><div class="notification-item-detail">${esc(n.invoice)} · ${esc(n.client)} · ${money(n.amount)}</div><div class="notification-item-time">${new Date(n.createdAt).toLocaleString(LOCALE)}</div></button>`).join('')||'<div class="notification-empty">Aucune notification</div>';
}
function toggleAdminNotifications(event){
  event?.stopPropagation();if(CU?.role!=='admin')return;renderAdminNotifications();g('notification-panel')?.classList.toggle('open');
}
function openAdminNotification(id){
  const item=(db.admin_notifications||[]).find(n=>n.id===id);if(item)item.read=true;
  saveAll();updateAdminNotificationBell();g('notification-panel')?.classList.remove('open');nav('ventes',document.querySelector('.sb-item[data-p="ventes"]'));
}
function markAllAdminNotificationsRead(event){
  event?.stopPropagation();(db.admin_notifications||[]).forEach(n=>n.read=true);saveAll();updateAdminNotificationBell();
}
function updateSummary(){
  const val=db.produits.reduce((a,p)=>a+p.stk*p.pa,0);
  const nonEnc=db.factures.filter(f=>f.statut!=='Payée').reduce((a,f)=>a+f.montant,0);
  sg('s-prods',String(db.produits.length));sg('s-stk',money(val));
  sg('s-cli',String(db.clients.length));sg('s-fourn',String(db.fournisseurs.length));sg('s-emp',String(db.employes.length));
  const sales={};db.factures.filter(f=>f.statut!=='Annulée').forEach(f=>(f.lignes||[]).forEach(l=>{const name=l.d||l.desc||'Article',qty=Number(l.q||l.qte)||0,total=Number(l.t)||qty*Number(l.pu||0);sales[name]=sales[name]||{qty:0,total:0};sales[name].qty+=qty;sales[name].total+=total;}));
  const top=Object.entries(sales).sort((a,b)=>b[1].qty-a[1].qty).slice(0,4),el=g('top-prods');
  if(el)el.innerHTML=top.map(([name,v],i)=>`<div class="tp-row"${i===top.length-1?' style="border:none"':''}><div class="tp-rank">${i+1}</div><div class="tp-name">${esc(name)}</div><div class="tp-qty">${fmt(v.qty)} unités</div><div class="tp-amt">${money(v.total)}</div></div>`).join('')||'<div style="color:#94a3b8;font-size:13px;padding:12px">Aucune vente enregistrée</div>';
}
function renderActList(){
  const el=g('act-list');if(!el)return;
  const acts=(db.mouvements||[]).slice(0,6).map(m=>({bg:m.type==='out'?'#fef2f2':m.type==='transfer'?'#eff6ff':'#f0fdf4',sc:m.type==='out'?'#ef4444':m.type==='transfer'?'#3b82f6':'#16a34a',icon:m.type==='transfer'?'M3 7h15m-4-4 4-4M21 17H6m4 4-4-4 4-4':m.type==='out'?'M12 2v20M8 6l4-4 4 4':'M12 2v20M8 18l4 4 4-4',title:m.type==='out'?'Sortie de trésorerie':m.type==='transfer'?'Transfert':'Encaissement',sub:(m.lib||'Opération')+' · '+money(Number(m.montant)||0),time:fmtDate(m.date)}));
  el.innerHTML=acts.map(a=>`<div class="act-item"><div class="act-ic" style="background:${a.bg}"><svg viewBox="0 0 24 24" style="stroke:${a.sc};fill:none;width:14px;height:14px;stroke-width:2"><path d="${a.icon}" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div style="flex:1"><div class="act-title">${a.title}</div><div class="act-sub">${esc(a.sub)}</div></div><div class="act-time">${esc(a.time)}</div></div>`).join('')||'<div style="color:#94a3b8;font-size:13px;padding:16px">Aucune activité enregistrée</div>';
}
const CHART_D={
  m:['Janv.','Févr.','Mars','Avr.','Mai'],
  v:[500000,780000,510000,650000,750000],
  p:[450000,530000,560000,550000,620000],
};
function renderDashChart(){
  if(dashChart){dashChart.destroy();dashChart=null;}
  const cv=g('dash-chart');if(!cv)return;
  const months=[];for(let offset=5;offset>=0;offset--){const d=appNow();d.setMonth(d.getMonth()-offset,1);months.push({key:d.toISOString().slice(0,7),label:d.toLocaleDateString(LOCALE,{month:'short'})});}
  const values=months.map(m=>db.factures.filter(f=>f.statut!=='Annulée'&&String(f.date||'').startsWith(m.key)).reduce((sum,f)=>sum+Number(f.montant||0),0));
  dashChart=new Chart(cv.getContext('2d'),{type:'bar',data:{labels:months.map(m=>m.label),datasets:[{label:'Ventes',data:values,backgroundColor:'#16a34a',borderRadius:4,barPercentage:.55,categoryPercentage:.7}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:'#fff',borderColor:'#e2e8f0',borderWidth:1,titleColor:'#374151',bodyColor:'#374151',padding:10,callbacks:{label:c=>tr('Ventes')+' : '+money(c.raw)}}},scales:{x:{grid:{display:false},ticks:{color:'#94a3b8',font:{size:11,family:'Inter'}}},y:{beginAtZero:true,grid:{color:'#f1f5f9',lineWidth:1},ticks:{color:'#94a3b8',font:{size:11,family:'Inter'},callback:v=>{v=fromBase(v);return v>=1000000?fmt(v/1000000)+'M':v>=1000?fmt(v/1000)+'K':fmt(v);}}}}}});
}
function renderRapports(){
  if(rapportChart){rapportChart.destroy();rapportChart=null;}
  const cv=g('rapport-chart');if(!cv)return;
  rapportChart=new Chart(cv.getContext('2d'),{type:'bar',data:{labels:['Janv.','Févr.','Mars','Avr.','Mai'],datasets:[
    {label:'Mai 2026',data:[500000,780000,510000,650000,750000],backgroundColor:'#16a34a',borderRadius:4,barPercentage:.55,categoryPercentage:.7},
    {label:'Avril 2026',data:[450000,530000,560000,550000,620000],backgroundColor:'#d1d5db',borderRadius:4,barPercentage:.55,categoryPercentage:.7},
  ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:'#374151',font:{size:12,family:'Inter'},boxWidth:10}},tooltip:{backgroundColor:'#fff',borderColor:'#e2e8f0',borderWidth:1,titleColor:'#374151',bodyColor:'#374151',padding:10,callbacks:{label:c=>c.dataset.label+': '+money(c.raw)}}},scales:{x:{grid:{display:false},ticks:{color:'#94a3b8',font:{size:11,family:'Inter'}}},y:{grid:{color:'#f1f5f9'},border:{dash:[3,3]},ticks:{color:'#94a3b8',font:{size:11,family:'Inter'},callback:v=>{v=fromBase(v);return v>=1000000?fmt(v/1000000)+'M':v>=1000?fmt(v/1000)+'K':fmt(v);}}}}}});
}
function setPeriod(p,btn){document.querySelectorAll('.ptab').forEach(b=>b.classList.remove('on'));btn.classList.add('on');}

/* ════════════════ VENTES ════════════════ */
function renderVentes(){
  const facs=db.factures;
  const paid=facs.filter(f=>f.statut==='Payée');
  const att=facs.filter(f=>f.statut!=='Payée'&&f.statut!=='Annulée');
  const ann=facs.filter(f=>f.statut==='Annulée');
  sg('v-tot',amt(facs.filter(f=>f.statut!=='Annulée').reduce((a,f)=>a+f.montant,0)));sg('v-nb',String(facs.length));
  sg('v-att',String(att.length));sg('v-att-a',money(att.reduce((a,f)=>a+f.montant,0)));
  sg('v-paid',String(paid.length));sg('v-paid-a',money(paid.reduce((a,f)=>a+f.montant,0)));
  const rows=facs.map((f,i)=>`<tr style="opacity:${f.statut==='Annulée'?'.5':'1'}">
    <td class="mono">${esc(fmtDate(f.date))}</td>
    <td class="bold mono">${esc(f.num)}</td>
    <td>${esc(f.caissier||f.caissier_nom||'Non renseigné')}</td>
    <td class="mono" style="font-weight:600;color:${f.statut==='Annulée'?'#ef4444':'inherit'}">${money(f.montant)}</td>
    <td><div style="display:flex;align-items:center;gap:5px;font-size:12px">
      <span style="width:8px;height:8px;border-radius:50%;background:${f.mode==='Espèces'?'#16a34a':f.mode&&f.mode.includes('Mobile')?'#f59e0b':'#3b82f6'};display:inline-block"></span>
      ${esc(f.mode||'—')}
    </div></td>
    <td><span class="badge ${f.statut==='Payée'?'b-green':f.statut==='Annulée'?'b-red':'b-amber'}">${esc(f.statut)}</span></td>
    <td><div style="display:flex;gap:5px">
      <button class="btn btn-outline btn-xs" onclick="previewInv(${i})" title="Voir la vente" aria-label="Voir la vente">${icon('eye')}</button>
      <button class="btn-icon" onclick="previewInv(${i})" title="Imprimer" aria-label="Imprimer">${icon('printer')}</button>
      ${typeof CU!=='undefined'&&CU?.role==='admin'&&f.statut==='En attente'?`<button class="btn btn-success btn-xs" onclick="encaisser(${i})">✓ Encaisser</button>`:''}
      ${typeof CU!=='undefined'&&CU?.role==='admin'&&f.statut!=='Annulée'?`<button class="btn btn-danger btn-xs" onclick="annulerVente(${i})">✕ Annuler</button>`:''}
    </div></td>
  </tr>`);
  setTimeout(()=>makeSortable('t-ventes'),50);renderPaginatedTable('t-ventes', rows, 'Aucune vente enregistrée', 7);
}

function encaisser(i){
  if(CU?.role!=='admin')return;
  const invoice=db.factures[i];
  if(!invoice||invoice.statut!=='En attente')return;
  const quantities=new Map();
  for(const line of invoice.lignes||[]){
    if(line.productId)quantities.set(line.productId,(quantities.get(line.productId)||0)+Number(line.q));
  }
  for(const [id,qty] of quantities){
    const product=db.produits.find(p=>p.id===id);
    if(!product||!Number.isFinite(qty)||qty<=0||product.stk<qty){toast('Stock insuffisant ou produit invalide','red');return;}
  }
  for(const [id,qty] of quantities)db.produits.find(p=>p.id===id).stk-=qty;
  invoice.stockDebited=true;
  db.factures[i].statut='Payée';
  db.mouvements.unshift({id:'MV'+uid(),date:today(),lib:'Encaissement '+db.factures[i].num,type:'in',montant:db.factures[i].montant,mode:invoice.mode||'Espèces',user:CU.label});
  notifyAdminOfCashierSale(db.factures[i]);
  renderVentes();renderTreso();updateKPIs();updateAlerts();saveAll();confetti();
  toast('Vente encaissée — '+money(db.factures[i].montant),'green');
}
function previewInv(i){
  const f=db.factures[i];const s=db.settings;
  const tva=f.tva??s.tva??18;const ht=Math.round(f.montant/(1+tva/100));const tvaA=f.montant-ht;
  const rows=(f.lignes||[]).map(l=>`<tr><td>${esc(l.d)}</td><td style="text-align:center">${esc(l.q)}</td><td style="text-align:right">${amt(l.pu)}</td><td style="text-align:right">${amt(l.t)}</td></tr>`).join('')||`<tr><td colspan="4" style="text-align:center;color:#9ca3af;padding:12px">Détail non disponible</td></tr>`;
  g('inv-content').innerHTML=`<div class="inv-preview" id="printable-inv">
    <div class="inv-hdr"><div><div class="inv-co">${esc(s.nom)}</div><div style="color:#64748b;font-size:12px;margin-top:4px">${esc(s.adresse)}</div><div style="color:#64748b;font-size:12px">${esc(s.tel)}</div>${s.rccm?`<div style="color:#9ca3af;font-size:11px;margin-top:3px">RCCM: ${esc(s.rccm)}${s.niu?' · NIU: '+esc(s.niu):''}</div>`:''}</div>
    <div style="text-align:right"><div class="inv-num-big">${esc(f.num)}</div><span class="inv-badge ${f.statut==='Payée'?'inv-paid':'inv-pend'}">${esc(f.statut)}</span><div style="font-size:12px;color:#64748b;margin-top:6px">Date: ${esc(fmtDate(f.date))}</div>${f.ech?`<div style="font-size:12px;color:#64748b">Échéance: ${esc(fmtDate(f.ech))}</div>`:''}</div></div>
    <div style="background:#f8fafc;border-radius:8px;padding:12px 14px;margin-bottom:14px"><div style="font-size:11px;color:#9ca3af;margin-bottom:2px">FACTURÉ À</div><div style="font-size:15px;font-weight:700">${esc(f.client)}</div></div>
    <table class="inv-table"><thead><tr><th>Désignation</th><th style="text-align:center">Qté</th><th style="text-align:right">Prix unit.</th><th style="text-align:right">Total HT</th></tr></thead><tbody>${rows}</tbody></table>
    <div style="margin-top:12px;text-align:right"><div style="font-size:12px;color:#64748b;margin-bottom:3px">Sous-total HT : ${money(ht)}</div><div style="font-size:12px;color:#64748b;margin-bottom:6px">TVA ${tva}% : ${money(tvaA)}</div></div>
    <div class="inv-total-bar"><span>TOTAL TTC</span><span>${money(f.montant)}</span></div>
    ${s.mentions?`<div class="inv-footer-txt">${esc(s.mentions)}</div>`:''}
  </div>`;
  curInv=i;openM('m-inv');
}
function doPrint(){const h=g('printable-inv')?.outerHTML||'';const full=`<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Inter,sans-serif;padding:32px;margin:0}${Array.from(document.styleSheets).filter(s=>{try{return s.cssRules;}catch(e){return false;}}).map(s=>Array.from(s.cssRules).map(r=>r.cssText).join('\n')).join('\n')}</style></head><body>${h}</body></html>`;if(window.kintaAPI)window.kintaAPI.printInvoice(full);else{const w=window.open('','_blank');w.document.write(full);w.document.close();w.print();}}
async function doPDF(){if(window.kintaAPI){const h=g('printable-inv')?.outerHTML||'';await window.kintaAPI.exportPDF(h,db.factures[curInv]?.num||'facture');toast('PDF exporté','green');}else{toast('Choisissez « Enregistrer au format PDF » dans la fenêtre d’impression','blue');doPrint();}}

/* ════════════════ PRODUITS ════════════════ */
let currentProductTab='catalogue';
function openProductModule(tab='catalogue'){
  nav('produits',document.querySelector('.sb-item[data-p="produits"]'));
  switchProductTab(tab);
}
function switchProductTab(tab){
  const tabs=['catalogue','stock','inventaires'];
  if(!tabs.includes(tab))tab='catalogue';
  currentProductTab=tab;
  tabs.forEach(name=>{
    const btn=g('product-tab-'+name),content=g('product-content-'+name);
    if(btn)btn.classList.toggle('on',name===tab);
    if(content)content.style.display=name===tab?'':'none';
  });
  if(tab==='catalogue')renderProds();
  else if(tab==='stock')renderStock();
  else renderInventories();
}
function buildProductMovements(){
  const movements=[];
  (db.commandes||[]).filter(c=>c.statut==='Reçue').forEach(c=>(c.lignes||[]).forEach(l=>movements.push({date:c.reception||c.date,product:l.d,type:'Entrée',qty:Number(l.q)||0,ref:c.facture||c.num})));
  (db.factures||[]).filter(f=>f.statut==='Payée').forEach(f=>(f.lignes||[]).forEach(l=>movements.push({date:f.date,product:l.d||l.desc||'Produit',type:'Sortie',qty:-(Number(l.q||l.qte)||0),ref:f.num})));
  return movements.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function renderProductMovements(){
  const rows=buildProductMovements();
  const tbody=g('t-product-movements');if(!tbody)return;
  tbody.innerHTML=rows.map(m=>`<tr><td class="mono">${esc(fmtDate(m.date)||'—')}</td><td class="bold">${esc(m.product)}</td><td><span class="badge ${m.type==='Entrée'?'b-green':'b-red'}">${m.type}</span></td><td class="mono" style="font-weight:700;color:${m.qty>=0?'#16a34a':'#ef4444'}">${m.qty>0?'+':''}${m.qty}</td><td class="mono">${esc(m.ref||'—')}</td></tr>`).join('')||emptyR(5,'Aucun mouvement enregistré');
}
function renderInventories(){
  const tbody=g('t-inventaires');if(!tbody)return;
  tbody.innerHTML=(db.inventaires||[]).map(inv=>`<tr><td class="mono">${esc(fmtDate(inv.date))}</td><td class="mono bold">${esc(inv.ref)}</td><td>${esc(inv.user)}</td><td>${inv.articles}</td><td class="mono">${money(inv.value)}</td><td><span class="badge ${inv.ecarts?'b-amber':'b-green'}">${inv.ecarts||0}</span></td></tr>`).join('')||emptyR(6,'Aucun inventaire réalisé');
}
function createInventorySnapshot(){
  confirmDo('Créer un relevé de l’inventaire actuel ?',()=>{
    db.inventaires=db.inventaires||[];
    db.inventaires.unshift({id:'INV'+uid(),ref:'INV-'+today().replace(/-/g,'')+'-'+String(db.inventaires.length+1).padStart(3,'0'),date:now(),user:CU?.label||'Utilisateur',articles:db.produits.length,value:db.produits.reduce((sum,p)=>sum+(Number(p.stk)||0)*(Number(p.pa)||0),0),ecarts:0});
    saveAll();renderInventories();toast('Inventaire enregistré','green');
  });
}
function renderProds(){
  const cats=[...new Set(db.produits.map(p=>p.cat))];
  const cf=g('pcat-f');if(cf)cf.innerHTML='<option value="">Toutes catégories</option>'+cats.map(c=>`<option>${c}</option>`).join('');
  const rows=db.produits.map((p,i)=>{
    const st=p.stk===0?['Rupture de stock','b-rupt']:p.stk<=p.min?['Stock faible','b-low']:['En stock','b-ok'];
    return `<tr>
      <td><div style="display:flex;align-items:center;gap:10px">${productAvatar(p.nom)}<span class="bold">${esc(p.nom)}</span></div></td>
      <td><span class="badge b-gray">${esc(p.cat)}</span></td>
      <td style="font-weight:700;color:${p.stk===0?'#ef4444':p.stk<=p.min?'#f59e0b':'#16a34a'}">${fmt(p.stk)}</td>
      <td>${p.min}</td>
      <td class="mono">${money(p.pa)}</td>
      <td class="mono">${money(p.stk*p.pa)}</td>
      <td><span class="badge ${st[1]}">${st[0]}</span></td>
      <td><div style="display:flex;gap:5px">
        <button class="btn btn-outline btn-xs" onclick="ajustStk(${i})">${icon('edit')} Modifier</button>
        <button class="btn btn-outline btn-xs" onclick="renameProd(${i})">Rename</button>
        <button class="btn btn-outline btn-xs" onclick="showProdHistory(${i})" title="Historique des mouvements" aria-label="Historique des mouvements">${icon('list')}</button>
      </div></td>
    </tr>`;
  });
  setTimeout(()=>makeSortable('t-prods'),50);renderPaginatedTable('t-prods',rows,'Aucun produit',8);
}/* ════════════════ STOCK ════════════════ */
function renderStock(){
  const rupt=db.produits.filter(p=>p.stk===0).length;
  const low=db.produits.filter(p=>p.stk>0&&p.stk<=p.min).length;
  const val=db.produits.reduce((a,p)=>a+p.stk*p.pa,0);
  sg('sk-val',money(val));sg('sk-sub',db.produits.length+' produits en stock');
  sg('sk-low',String(low));sg('sk-rupt',String(rupt));
  sg('sk-mvt',String(buildProductMovements().length));
  const cats=[...new Set(db.produits.map(p=>p.cat))];
  const cf=g('scat-f');if(cf)cf.innerHTML='<option value="">Toutes</option>'+cats.map(c=>`<option>${c}</option>`).join('');
  g('t-stock').innerHTML=db.produits.map((p,i)=>{
    const st=p.stk===0?['Rupture de stock','b-rupt']:p.stk<=p.min?['Stock faible','b-low']:['En stock','b-ok'];
    return `<tr>
      <td><div style="display:flex;align-items:center;gap:10px">${productAvatar(p.nom)}<span class="bold">${esc(p.nom)}</span></div></td>
      <td><span class="badge b-gray">${esc(p.cat)}</span></td>
      <td style="font-weight:700;color:${p.stk===0?'#ef4444':p.stk<=p.min?'#f59e0b':'#16a34a'}">${fmt(p.stk)}</td>
      <td>${p.min}</td>
      <td class="mono">${money(p.pa)}</td>
      <td class="mono">${money(p.stk*p.pa)}</td>
      <td><span class="badge ${st[1]}">${st[0]}</span></td>
      <td><div style="display:flex;gap:5px">
        <button class="btn btn-outline btn-xs" onclick="ajustStk(${i})">${icon('edit')} Modifier</button>
        <button class="btn btn-outline btn-xs" onclick="renameProd(${i})">Rename</button>
        <button class="btn btn-outline btn-xs" onclick="showProdHistory(${i})" title="Historique des mouvements" aria-label="Historique des mouvements">${icon('list')}</button>
      </div></td>
    </tr>`;
  }).join('')||emptyR(8);
}
// Catégorie saisie dans un CSV : retrouve la clé exacte de la catégorie (sans tenir compte de la casse).
function categoryKey(name){const n=String(name||'').trim();if(!n)return '';return Object.keys(CATS).find(k=>k.toLowerCase()===n.toLowerCase())||n;}
function renameProd(i){const p=db.produits[i];const name=prompt(`Renommer « ${p.nom} »`,p.nom);if(name===null||!name.trim()||name.trim()===p.nom)return;p.nom=name.trim();renderProds();renderStock();buildPOS();saveAll();toast('Produit renommé','green');}
function ajustStk(i){const p=db.produits[i];const d=parseInt(prompt(`Modifier stock "${p.nom}" (actuel: ${p.stk})\n+X pour ajouter, -X pour retirer`,'0'));if(isNaN(d)||d===0)return;db.produits[i].stk=Math.max(0,p.stk+d);renderStock();renderProds();updateKPIs();updateAlerts();saveAll();toast('Stock mis à jour','green');}
function filterStkSt(s){g('t-stock')?.querySelectorAll('tr').forEach(row=>{if(!s){row.style.display='';return;}const b=row.querySelector('.badge');const t=b?b.textContent.toLowerCase():'';row.style.display=(s==='rupture'&&t.includes('rupture'))||(s==='faible'&&t.includes('faible'))||(s==='ok'&&t.includes('stock')&&!t.includes('faible'))?'':'none';});}

/* ════════════════ CLIENTS ════════════════ */
function renderCli(){
  const cliRows=db.clients.map((c,i)=>{
    const pct=c.credit>0?Math.min(100,Math.round(c.solde/c.credit*100)):0;
    const pc=pct>=80?'#ef4444':pct>=50?'#f59e0b':'#16a34a';
    return `<tr>
      <td class="bold">${esc(c.nom)}</td><td class="mono">${esc(c.tel)}</td><td>${esc(c.email||'—')}</td><td>${esc(c.ville)}</td>
      <td><span class="badge b-blue">${esc(c.type)}</span></td>
      <td class="mono" style="color:${c.solde>0?'#ef4444':'#64748b'}">${c.solde>0?money(c.solde):'—'}</td>
      <td><div style="min-width:90px"><div class="prog"><div class="prog-f" style="width:${pct}%;background:${pc}"></div></div><div style="font-size:10px;color:#94a3b8;margin-top:2px">${pct}% / ${money(c.credit)}</div></div></td>
      <td><div style="display:flex;gap:5px">
      <button class="btn btn-outline btn-xs" onclick="showClientHistory(${i})">${icon('list')} Historique</button>
      <button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ce client ?',()=>{db.clients.splice(${i},1);renderCli();saveAll();})">×</button>
    </div></td>
    </tr>`;
  });
  setTimeout(()=>makeSortable('t-cli'),50);renderPaginatedTable('t-cli',cliRows,'Aucun client',8);
}

/* ════════════════ TRÉSORERIE ════════════════ */
let tresoDonut = null;
function renderTreso(){
  const enc=db.mouvements.filter(m=>m.type==='in').reduce((a,m)=>a+m.montant,0);
  const dec=db.mouvements.filter(m=>m.type==='out').reduce((a,m)=>a+m.montant,0);
  const sol=enc-dec;
  sg('tr-solde',money(sol));sg('tr-enc',money(enc));sg('tr-dec',money(dec));sg('tr-dispo',money(sol));
  sg('tr-enc2',money(enc));sg('tr-dec2',money(dec));sg('tr-solde2',money(sol));
  sg('tr-total-enc',money(enc));sg('tr-total-dec',money(dec));
  // Transactions table
  g('t-treso').innerHTML=db.mouvements.slice(0,5).map((m,i)=>`<tr>
    <td class="mono" style="white-space:nowrap">${esc(fmtDate(m.date))} 10:${String(15+i*47%60).padStart(2,'0')}</td>
    <td class="bold">${esc(m.lib)}</td>
    <td><span class="badge ${m.type==='in'?'b-green':m.type==='out'?'b-red':'b-blue'}" style="font-size:11px">${m.type==='in'?'Entrée':m.type==='out'?'Sortie':'Transfert'}</span></td>
    <td style="font-size:12px;color:#64748b">${m.mode?.includes('Mobile')?'Caisse principale → Mobile Money':'Caisse principale'}</td>
    <td style="font-size:12px;color:#64748b">${m.type==='in'?'Ventes':m.type==='out'?'Achat de stock':'Transfert'}</td>
    <td class="mono" style="color:${m.type==='in'?'#16a34a':'#ef4444'};font-weight:600">${m.type==='in'?'+':'-'}${money(m.montant)}</td>
    <td style="font-size:12px">${m.mode||'Espèces'}</td>
    <td><button style="background:none;border:none;cursor:pointer;font-size:18px;color:#94a3b8;padding:2px 4px;transition:color .15s" onmouseover="this.style.color='#374151'" onmouseout="this.style.color='#94a3b8'">⋮</button></td>
  </tr>`).join('')||emptyR(8);
  // Donut chart
  setTimeout(()=>renderTresoDonut(),60);
}
function renderTresoDonut(){
  if(tresoDonut){tresoDonut.destroy();tresoDonut=null;}
  const cv=g('tr-donut');if(!cv)return;
  // Calcul des dépenses par catégorie depuis db.depenses
  const cats={};db.depenses.forEach(d=>{cats[d.cat]=(cats[d.cat]||0)+d.montant;});
  const total=Object.values(cats).reduce((a,b)=>a+Number(b||0),0)||1,colors=['#16a34a','#3b82f6','#f59e0b','#a855f7','#ef4444','#64748b'];
  const data=Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([label,amount],i)=>({label,amount:Number(amount)||0,pct:Math.round(Number(amount||0)/total*100),color:colors[i%colors.length]}));
  if(!data.length)data.push({label:'Aucune dépense',amount:1,pct:0,color:'#e2e8f0'});
  const legend=g('tr-donut-legend');if(legend)legend.innerHTML=data.map(d=>`<div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px"><div style="display:flex;align-items:center;gap:7px"><div style="width:10px;height:10px;border-radius:50%;background:${d.color}"></div><span>${esc(d.label)}</span></div><span style="font-weight:600">${d.pct}%</span></div>`).join('');
  tresoDonut=new Chart(cv.getContext('2d'),{
    type:'doughnut',
    data:{
      labels:data.map(d=>d.label),
      datasets:[{data:data.map(d=>d.amount),backgroundColor:data.map(d=>d.color),borderWidth:2,borderColor:'#fff',hoverBorderWidth:3}]
    },
    options:{
      responsive:true,maintainAspectRatio:false,cutout:'68%',
      plugins:{
        legend:{display:false},
        tooltip:{
          backgroundColor:'#fff',borderColor:'#e2e8f0',borderWidth:1,
          titleColor:'#374151',bodyColor:'#374151',padding:10,
          callbacks:{label:c=>c.label+' : '+money(c.parsed)}
        }
      }
    }
  });
}

/* ════════════════ DÉPENSES ════════════════ */
function renderDep(){
  const depRows=db.depenses.map((d,i)=>`<tr>
    <td class="mono">${esc(fmtDate(d.date))}</td><td class="bold">${esc(d.lib)}</td>
    <td><span class="badge b-gray">${esc(d.cat)}</span></td>
    <td class="mono" style="color:#ef4444;font-weight:600">-${money(d.montant)}</td>
    <td>${esc(d.mode)}</td>
    <td><button class="btn btn-danger btn-xs" onclick="deleteExpense(${i})">Supprimer</button></td>
  </tr>`);
  renderPaginatedTable('t-dep',depRows,'Aucune dépense enregistrée',6);
}
function deleteExpense(i){const d=db.depenses[i];if(!d)return;confirmDo(`Supprimer la dépense « ${d.lib} » et sa sortie de trésorerie ?`,()=>{let mi=db.mouvements.findIndex(m=>m.expenseId===d.id);if(mi<0)mi=db.mouvements.findIndex(m=>m.type==='out'&&m.lib===d.lib&&m.date===d.date&&Number(m.montant)===Number(d.montant));if(mi>=0)db.mouvements.splice(mi,1);db.depenses.splice(i,1);renderDep();renderTreso();updateKPIs();saveAll();toast('Dépense et mouvement supprimés','amber');});}

/* ════════════════ EMPLOYÉS ════════════════ */
function renderEmp(){
  const tot=db.employes.reduce((a,e)=>a+e.salaire,0);
  const avg=db.employes.length?Math.round(db.employes.reduce((a,e)=>a+e.pres,0)/db.employes.length):0;
  sg('e-cnt',String(db.employes.length));sg('e-sal',amt(tot));sg('e-pres',avg+'%');
  const empRows=db.employes.map((e,i)=>`<tr>
    <td><div style="display:flex;align-items:center;gap:9px"><div style="width:30px;height:30px;border-radius:50%;background:#16a34a;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0">${e.prenom[0]}${e.nom[0]}</div><span class="bold">${e.prenom} ${e.nom}</span></div></td>
    <td>${esc(e.poste)}</td><td class="mono">${esc(fmtDate(e.date))}</td>
    <td class="mono">${money(e.salaire)}</td>
    <td class="mono" style="color:#f59e0b">${money(Math.round(e.salaire*0.165))}</td>
    <td><div style="display:flex;align-items:center;gap:7px"><div class="prog" style="width:55px"><div class="prog-f" style="width:${e.pres}%;background:${e.pres>=95?'#16a34a':e.pres>=80?'#f59e0b':'#ef4444'}"></div></div><span style="font-size:11px;color:#64748b">${e.pres}%</span></div></td>
    <td><span class="badge b-green">Actif</span></td>
    <td><div style="display:flex;gap:5px"><button class="btn btn-outline btn-xs" onclick="genFichePaie(${i})">${icon('file')} Paie</button><button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer cet employé ?',()=>{db.employes.splice(${i},1);renderEmp();saveAll();})">×</button></div></td>
  </tr>`).join('')||emptyR(8);
}

/* ════════════════ FOURNISSEURS ════════════════ */
function renderFournLegacy(){
  g('t-fourn').innerHTML=db.fournisseurs.map((f,i)=>`<tr>
    <td class="bold">${f.nom}</td><td class="mono">${f.tel}</td>
    <td><span class="badge b-gray">${f.cat}</span></td>
    <td class="mono">${esc(fmtDate(f.derniere))}</td>
    <td><button class="btn btn-green btn-xs" onclick="openM('m-mouv')">Commander</button></td>
  </tr>`).join('')||emptyR(5);
}

/* ════════════════ SAVE FORMS ════════════════ */
function saveCli(){
  const nom=gv('c-nom').trim();if(!nom){toast('Nom requis','red');return;}
  db.clients.push({id:'C'+uid(),nom,tel:gv('c-tel'),email:gv('c-email'),ville:gv('c-ville')||'Brazzaville',solde:0,type:gv('c-type'),credit:parseFloat(gv('c-credit'))||0,adr:gv('c-adr')});
  renderCli();closeM('m-cli');['c-nom','c-tel','c-email','c-ville','c-credit','c-adr'].forEach(id=>{const e=g(id);if(e)e.value='';});saveAll();toast('Client ajouté','green');
}
function saveFacture(){
  if(CU?.role!=='admin'){toast('Utilisez la caisse pour enregistrer une vente','amber');return;}
  const cli=gv('f-cli');if(!cli){toast('Choisissez un client','red');return;}
  const ligs=getLignes('f-lignes','f-tot');const ht=ligs.reduce((a,l)=>a+l.t,0);if(!ht){toast('Ajoutez au moins une ligne','red');return;}
  const excess=ligs.find(l=>l.productId&&l.q>(db.produits.find(p=>p.id===l.productId)?.stk||0));if(excess){toast('Stock insuffisant pour '+excess.d,'red');return;}
  const tva=db.settings.tva??18;const montant=Math.round(ht*(1+tva/100));
  const prefix='TK-'+appNow().getFullYear()+'-';
  const sequence=db.factures.reduce((max,f)=>String(f.num).startsWith(prefix)?Math.max(max,Number(String(f.num).split('-').pop())||0):max,0);
  const num=prefix+String(sequence+1).padStart(5,'0');
  ligs.forEach(l=>{l.unitCost=Number(db.produits.find(p=>p.id===l.productId)?.pa)||0;});
  db.factures.unshift({id:'V'+uid(),num,client:cli,date:gv('f-date')||today(),ech:gv('f-ech'),montant,tva,statut:'En attente',mode:gv('f-mode'),lignes:ligs,caissier:CU?.label||CU?.nom||'Utilisateur',caissierId:CU?.id});
  renderVentes();closeM('m-facture');clearLignes('f-lignes','f-tot');renderSetupGuide();saveAll();toast('Vente créée — '+money(montant),'green');
}
function saveProd(){
  const nom=gv('prod-nom').trim();if(!nom){toast('Nom requis','red');return;}
  const stk=parseInt(gv('prod-stk'))||0;
  db.produits.push({id:'P'+uid(),nom,ref:gv('prod-ref')||'REF-'+uid(),bc:gv('prod-bc'),cat:gv('prod-cat'),scat:gv('prod-scat'),stk,min:parseInt(gv('prod-min'))||10,pa:parseFloat(gv('prod-pa'))||0,pv:parseFloat(gv('prod-pv'))||0,lot:'',exp:''});
  renderProds();renderStock();buildCats();buildPOS();closeM('m-prod');
  ['prod-nom','prod-ref','prod-bc','prod-stk','prod-min','prod-pa','prod-pv'].forEach(id=>{const e=g(id);if(e)e.value='';});
  const mb=g('mgr-box');if(mb)mb.style.display='none';
  updateKPIs();updateAlerts();renderSetupGuide();saveAll();toast('Produit ajouté — étape terminée ✓','green');
}
function saveFourn(){
  const nom=gv('fo-nom').trim();if(!nom){toast('Nom requis','red');return;}
  db.fournisseurs.push({id:'F'+uid(),nom,tel:gv('fo-tel'),email:gv('fo-email'),cat:gv('fo-cat'),adr:gv('fo-adr'),derniere:today()});
  renderFourn();closeM('m-fourn');saveAll();toast('Fournisseur ajouté','green');
}
function saveMouv(){
  const lib=gv('mv-lib').trim(),mont=parseFloat(gv('mv-mont'))||0;
  if(!lib||!mont){toast('Champs requis manquants','red');return;}
  const type=gv('mv-type');
  db.mouvements.unshift({id:'MV'+uid(),date:gv('mv-date')||today(),lib,type,montant:mont,mode:gv('mv-mode')});
  renderTreso();closeM('m-mouv');['mv-lib','mv-mont'].forEach(id=>{const e=g(id);if(e)e.value='';});saveAll();
  toast((type==='in'?'Entrée':'Sortie')+' de '+money(mont)+' enregistrée',type==='in'?'green':'red');
}
function saveDepense(){
  const lib=gv('dep-lib').trim(),mont=parseFloat(gv('dep-mont'))||0;
  if(!lib||!Number.isFinite(mont)||mont<=0){toast('Description et montant positif requis','red');return;}
  const recur=gv('dep-recur')||'';
  const dep={id:'D'+uid(),date:gv('dep-date')||today(),lib,cat:gv('dep-cat'),montant:mont,mode:gv('dep-mode'),recur};
  db.depenses.unshift(dep);
  db.mouvements.unshift({id:'MV'+uid(),date:dep.date,lib,type:'out',montant:mont,mode:dep.mode,expenseId:dep.id});
  // Dépense récurrente : enregistrée pour le rappel automatique
  if(recur){
    if(!db.settings.recurrentes)db.settings.recurrentes=[];
    db.settings.recurrentes.push({lib,cat:dep.cat,montant:mont,mode:dep.mode,recur,lastDate:dep.date});
    toast('Dépense récurrente enregistrée ✓','amber');
  }
  renderDep();renderTreso();closeM('m-depense');saveAll();
  toast('Dépense enregistrée','red');
}

function checkRecurrentes(){
  // Appelée au démarrage : crée les dépenses récurrentes arrivées à échéance
  if(!db.settings.recurrentes)return;
  const td=today();
  db.settings.recurrentes.forEach(r=>{
    const last=new Date(r.lastDate);
    const now=new Date(td);
    let due=false;
    if(r.recur==='mensuel'){
      const diffM=(now.getFullYear()-last.getFullYear())*12+(now.getMonth()-last.getMonth());
      if(diffM>=1&&now.getDate()>=last.getDate())due=true;
    } else if(r.recur==='hebdo'){
      const diffD=Math.floor((now-last)/(1000*60*60*24));
      if(diffD>=7)due=true;
    }
    if(due){
      // Vérifie qu'elle n'a pas déjà été créée aujourd'hui
      const alreadyDone=db.depenses.find(d=>d.lib===r.lib&&d.date===td&&d.montant===r.montant);
      if(!alreadyDone){
        db.depenses.unshift({id:'D'+uid(),date:td,lib:r.lib+'(auto)',cat:r.cat,montant:r.montant,mode:r.mode,recur:r.recur});
        db.mouvements.unshift({id:'MV'+uid(),date:td,lib:r.lib+'(auto)',type:'out',montant:r.montant,mode:r.mode});
        r.lastDate=td;
        toast('Dépense récurrente auto : '+r.lib,'amber');
      }
    }
  });
}
let _editingEmployee=-1;
function openEmployeeModal(i=-1){
  _editingEmployee=i;const e=i>=0?db.employes[i]:null;
  ['emp-pr','emp-nm','emp-po','emp-sal','emp-tel','emp-dt'].forEach(id=>{if(g(id))g(id).value='';});
  if(e){g('emp-pr').value=e.prenom||'';g('emp-nm').value=e.nom||'';g('emp-po').value=e.poste||'';g('emp-sal').value=toInput(e.salaire||0);g('emp-tel').value=e.tel||'';g('emp-dt').value=e.date||today();}
  const title=g('m-emp')?.querySelector('.modal-title');if(title)title.textContent=e?'Modifier l’employé':'Nouvel employé';showCNSS();openM('m-emp');
}
function saveEmp(){
  const p=gv('emp-pr').trim(),n=gv('emp-nm').trim();if(!p||!n){toast('Prénom et nom requis','red');return;}
  const previous=_editingEmployee>=0?db.employes[_editingEmployee]:null,data={id:previous?.id||'E'+uid(),prenom:p,nom:n,poste:gv('emp-po'),salaire:parseFloat(gv('emp-sal'))||0,tel:gv('emp-tel'),date:gv('emp-dt')||today(),pres:previous?.pres??100};
  if(previous)db.employes[_editingEmployee]=data;else db.employes.push(data);
  _editingEmployee=-1;renderEmp();updateSummary();closeM('m-emp');saveAll();toast(previous?'Employé modifié':p+' '+n+' ajouté(e)','green');
}
function deleteEmployee(i){const e=db.employes[i];if(!e)return;confirmDo(`Supprimer l’employé ${e.prenom} ${e.nom} ? Son historique de congés sera conservé.`,()=>{db.employes.splice(i,1);renderEmp();updateSummary();saveAll();toast('Employé supprimé','amber');});}
function setMvT(t){g('mv-type').value=t;const i=g('mv-in'),o=g('mv-out');if(t==='in'){i.className='btn btn-success';o.className='btn btn-outline';}else{o.className='btn btn-danger';i.className='btn btn-outline';}}
function showCNSS(){const s=parseFloat(gv('emp-sal'))||0;const b=g('cnss-box');if(s>0){sg('cnss-v',money(Math.round(s*0.165)));b.style.display='block';}else b.style.display='none';}

/* ════════════════ POS ════════════════ */
let posDay={count:0,ca:0,cash:0,mm:0};
let cashSession=null;
let lastCompletedTicket=null;
async function loadCashSession(){
  if(!API_TOKEN||!['admin','caissier'].includes(CU?.role))return;
  try{const result=await apiCall('GET','/caisse/session');cashSession=result.session;syncCashSessionUI();}catch(e){toast(e.message,'amber');}
}
let posSelected=-1;     // ligne sélectionnée dans le ticket
let posEntry='';        // saisie du pavé numérique
const posCartTotals=()=>{const sub=cart.reduce((a,i)=>a+i.prix*i.qty,0),remise=getPOSRemise(sub);return {sub,remise,total:Math.max(0,sub-remise)};};
function syncCashSessionUI(){
  const state=g('kp-state'),lock=g('kp-lock'),button=document.querySelector('.encaisse-btn');
  sg('kp-cashier',CU?.label||CU?.username||'—');
  if(cashSession){
    posDay={count:Number(cashSession.nombre_ventes)||0,ca:Number(cashSession.total_ventes)||0,cash:Number(cashSession.ventes_especes)||0,mm:Number(cashSession.ventes_mobile)||0};
    if(state)state.className='kp-state open';sg('kp-state-txt','Caisse ouverte');
    const opened=cashSession.ouverte_le?new Date(cashSession.ouverte_le):null;
    sg('kp-session-info',(opened&&!isNaN(opened)?'Ouverte à '+opened.toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit'})+' · ':'')+'Fonds initial '+money(Number(cashSession.fonds_initial)||0));
    if(lock)lock.hidden=true;
  }else{
    posDay={count:0,ca:0,cash:0,mm:0};
    if(state)state.className='kp-state closed';sg('kp-state-txt','Caisse fermée');sg('kp-session-info','Aucune session ouverte');
    if(lock)lock.hidden=false;
  }
  if(button)button.disabled=!cashSession;updPOS();
}
function openCashSessionModal(){g('cash-opening-fund').value='0';openM('m-caisse-open');}
async function openCashSession(){
  const fund=Math.max(0,Number(gv('cash-opening-fund'))||0);
  try{const result=await apiCall('POST','/caisse/ouvrir',{fonds_initial:fund});cashSession=result.session;closeM('m-caisse-open');syncCashSessionUI();toast('Caisse ouverte','green');focusPOSSearch();}
  catch(e){toast(e.message,'red');}
}
function buildCats(){
  const cats=[...new Set(db.produits.map(p=>p.cat))];
  ['pcat-f','scat-f'].forEach(id=>{const el=g(id);if(el)el.innerHTML='<option value="">Toutes</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');});
}
function buildPOS(){
  const cats=['Tous',...new Set(db.produits.map(p=>p.cat))];
  const ct=g('pos-cats');if(ct)ct.innerHTML=cats.map((c,i)=>`<button class="cat-tab${i===0?' on':''}" data-cat="${esc(c)}" onclick="filterPOSCat(this.dataset.cat,this)">${esc(c)}</button>`).join('');
  const pc=g('pos-cli');if(pc){const current=pc.value;pc.innerHTML='<option value="">— Client comptant —</option>'+db.clients.map(c=>`<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('');pc.value=db.clients.some(c=>c.id===current)?current:'';}
  renderPOSGrid('');renderCart();updateHeldCount();startPOSClock();syncCashSessionUI();
  if(g('page-caisse')?.classList.contains('on'))focusPOSSearch();
}
function posMatches(q,cat){
  const query=String(q||'').trim().toLocaleLowerCase('fr');
  return db.produits.filter(p=>{const mq=!query||p.nom.toLocaleLowerCase('fr').includes(query)||String(p.ref||'').toLocaleLowerCase('fr').includes(query)||String(p.bc||'').includes(query);const mc=!cat||cat==='Tous'||p.cat===cat;return mq&&mc;});
}
function renderPOSGrid(q,cat=''){
  const grid=g('pos-grid');if(!grid)return;
  const items=posMatches(q,cat);
  if(!items.length){grid.innerHTML=`<div class="kp-grid-empty">Aucun produit ne correspond à « ${esc(q)} »</div>`;return;}
  grid.innerHTML=items.map(p=>{
    const inCart=cart.find(i=>i.id===p.id)?.qty||0;
    const level=p.stk===0?'out':p.stk<=p.min?'low':'ok';
    return `<button type="button" class="kp-card${p.stk===0?' rupt':''}" onclick="addCart('${esc(p.id)}')"${p.stk===0?' disabled':''}>
    ${inCart?`<span class="kp-card-qty">${inCart}</span>`:''}
    ${productAvatar(p.nom,'pos-card-ico')}
    <span class="kp-card-name">${esc(p.nom)}</span>
    <span class="kp-card-ref">${esc(p.ref||'')}</span>
    <span class="kp-card-foot"><span class="kp-card-price">${money(p.pv)}</span><span class="kp-stk ${level}">${p.stk===0?'Rupture':p.stk+' en stock'}</span></span>
  </button>`;}).join('');
}
function currentPOSCat(){return g('pos-cats')?.querySelector('.on')?.dataset.cat||'';}
function filterPOS(q){renderPOSGrid(q,currentPOSCat());}
function filterPOSCat(c,btn){document.querySelectorAll('#pos-cats .cat-tab').forEach(b=>b.classList.remove('on'));btn.classList.add('on');renderPOSGrid(gv('pos-q')||'',c);}
function focusPOSSearch(){const q=g('pos-q');if(q&&window.innerWidth>900)setTimeout(()=>q.focus(),0);}
// Lecture code-barres / recherche : Entrée ajoute le produit, « 3*code » ajoute 3 articles.
function posSearchKey(e){
  if(e.key!=='Enter')return;
  e.preventDefault();
  const raw=e.target.value.trim();
  if(!raw){if(cart.length)processSale();return;}
  const m=raw.match(/^(\d{1,4})\s*[*xX]\s*(.+)$/);
  const qty=m?Math.max(1,parseInt(m[1],10)):1,code=(m?m[2]:raw).trim(),low=code.toLocaleLowerCase('fr');
  let p=db.produits.find(x=>String(x.bc||'')===code||String(x.ref||'').toLocaleLowerCase('fr')===low||x.nom.toLocaleLowerCase('fr')===low);
  if(!p){const list=posMatches(code,currentPOSCat());if(list.length===1)p=list[0];}
  if(!p){toast('Produit introuvable : '+code,'red');e.target.select();return;}
  if(addCart(p.id,qty)){e.target.value='';renderPOSGrid('',currentPOSCat());}
}
function addCart(id,qty=1){
  const p=db.produits.find(x=>x.id===id);if(!p)return false;
  if(p.stk<=0){toast(p.nom+' : rupture de stock','red');return false;}
  let index=cart.findIndex(i=>i.id===id);
  const already=index>=0?cart[index].qty:0;
  if(already+qty>p.stk){toast(`Stock insuffisant pour ${p.nom} (${p.stk} disponible${p.stk>1?'s':''})`,'red');return false;}
  if(index>=0){cart[index].qty+=qty;cart[index].max=p.stk;}
  else{cart.push({id,nom:p.nom,cat:p.cat,prix:p.pv,qty,max:p.stk});index=cart.length-1;}
  posSelected=index;renderCart(index);return true;
}
function renderCart(flash=-1){
  const el=g('pos-cart');if(!el)return;
  const count=cart.reduce((a,i)=>a+i.qty,0);
  sg('cart-cnt',String(count));
  if(posSelected>=cart.length)posSelected=cart.length-1;
  const tools=g('kp-line-tools');if(tools)tools.classList.toggle('disabled',posSelected<0);
  if(!cart.length){el.innerHTML='<div class="kp-empty"><div class="kp-empty-ic">'+icon('cart')+'</div><strong>Aucun article</strong><span>Scannez un code-barres ou touchez un produit pour commencer</span></div>';updPOS();refreshGridQty();return;}
  el.innerHTML=cart.map((item,i)=>`<div class="kp-line${i===posSelected?' sel':''}${i===flash?' flash':''}" onclick="selectPOSLine(${i})">
    <div class="kp-line-name"><strong>${esc(item.nom)}</strong><span>${amt(item.prix)} × ${item.qty}</span></div>
    <div class="kp-qty"><button type="button" onclick="event.stopPropagation();chgQty(${i},-1)" aria-label="Diminuer">−</button><span>${item.qty}</span><button type="button" onclick="event.stopPropagation();chgQty(${i},1)" aria-label="Augmenter">+</button></div>
    <div class="kp-line-tot">${amt(item.prix*item.qty)}</div>
    <button type="button" class="kp-line-x" onclick="event.stopPropagation();rmCart(${i})" aria-label="Supprimer la ligne">×</button>
  </div>`).join('');
  el.querySelector('.kp-line.sel')?.scrollIntoView({block:'nearest'});
  updPOS();refreshGridQty();
}
function refreshGridQty(){if(g('pos-grid')?.children.length)renderPOSGrid(gv('pos-q')||'',currentPOSCat());}
function selectPOSLine(i){posSelected=i;renderCart();}
function chgQty(i,d){
  const item=cart[i];if(!item)return;
  if(item.qty+d>item.max){toast('Stock insuffisant ('+item.max+' disponible'+(item.max>1?'s':'')+')','red');return;}
  if(item.qty+d<1){rmCart(i);return;}
  item.qty+=d;posSelected=i;renderCart();
}
function rmCart(i){cart.splice(i,1);if(posSelected>=i)posSelected--;if(posSelected<0&&cart.length)posSelected=0;renderCart();}
function posLineQty(d){if(posSelected<0){toast('Sélectionnez une ligne du ticket','amber');return;}chgQty(posSelected,d);}
function posRemoveLine(){if(posSelected<0){toast('Sélectionnez une ligne du ticket','amber');return;}rmCart(posSelected);}
function clearCart(){cart=[];posSelected=-1;const r=g('pos-remise-val');if(r)r.value='0';const recu=g('pos-recu');if(recu)recu.value='';renderCart();}
function confirmClearCart(){if(!cart.length)return;confirmDo('Annuler le ticket en cours ?',()=>{clearCart();toast('Ticket annulé','amber');});}
function updPOS(){
  const {sub,remise,total}=posCartTotals();
  sg('pos-sub',money(sub));
  sg('pos-remise-display',remise>0?'-'+money(remise):money(0));
  sg('pos-tot',money(total));
  sg('enc-amt',money(total));
  const count=cart.reduce((a,i)=>a+i.qty,0);
  sg('kp-display-items',count+' article'+(count>1?'s':''));
  const client=db.clients.find(c=>c.id===gv('pos-cli'));
  sg('kp-display-client',client?client.nom:'Client comptant');
  calcMonnaie();
  sg('pos-d-ca',money(posDay.ca));sg('pos-d-cnt',String(posDay.count));
  sg('pos-d-cash',money(posDay.cash));sg('pos-d-mm',money(posDay.mm));
}
function getPOSRemise(sub=cart.reduce((a,i)=>a+i.prix*i.qty,0)){
  const rv=Math.max(0,parseFloat(gv('pos-remise-val'))||0);
  const rt=gv('pos-remise-type')||'pct';
  return rt==='pct'?roundMoney(sub*Math.min(rv,100)/100):Math.min(rv,sub);
}
function setPayMode(m){
  if(m==='Mobile Money')m='Mobile Money (MTN)';
  g('pos-mode').value=m;
  const mobile=m.startsWith('Mobile Money');
  const ids={'Espèces':'pay-esp','Crédit':'pay-credit'};
  ['pay-esp','pay-mm','pay-credit'].forEach(id=>g(id)?.classList.toggle('on',id===(mobile?'pay-mm':ids[m])));
  if(g('pos-mobile-provider'))g('pos-mobile-provider').hidden=!mobile;
  g('pos-provider-mtn')?.classList.toggle('on',m==='Mobile Money (MTN)');
  g('pos-provider-airtel')?.classList.toggle('on',m==='Mobile Money (Airtel)');
  const mw=g('monnaie-wrap');if(mw)mw.classList.toggle('off',m!=='Espèces');
  if(m==='Crédit'&&!gv('pos-cli'))toast('Choisissez le client pour une vente à crédit','amber');
  calcMonnaie();
}
function calcMonnaie(){
  const {total}=posCartTotals();
  const recu=parseFloat(gv('pos-recu'))||0;
  const md=g('monnaie-display');if(!md)return;
  if(recu>0&&total>0){
    const diff=recu-total;
    md.className='kp-change '+(diff>=0?'ok':'short');
    sg('monnaie-lbl',diff>=0?'Rendu monnaie':'Montant manquant');sg('monnaie-val',money(Math.abs(diff)));
  }else{md.className='kp-change';sg('monnaie-lbl','Rendu monnaie');sg('monnaie-val',money(0));}
}
function addCash(n){
  const input=g('pos-recu');if(!input)return;
  if(gv('pos-mode')!=='Espèces')setPayMode('Espèces');
  input.value=n==='exact'?String(posCartTotals().total):String((Number(input.value)||0)+n);
  calcMonnaie();
}
// Pavé numérique : chiffres puis « × Qté » (quantité de la ligne) ou « Reçu » (montant reçu).
function kpKey(k){
  if(/^\d+$/.test(k)){posEntry=(posEntry+k).replace(/^0+(?=\d)/,'').slice(0,9);}
  else if(k==='back')posEntry=posEntry.slice(0,-1);
  else if(k==='clear')posEntry='';
  else if(k==='qty'){
    const q=parseInt(posEntry,10);
    if(posSelected<0){toast('Sélectionnez une ligne du ticket','amber');return;}
    if(!q){toast('Saisissez une quantité','amber');return;}
    const item=cart[posSelected];
    if(q>item.max){toast('Stock insuffisant ('+item.max+' disponible'+(item.max>1?'s':'')+')','red');return;}
    item.qty=q;posEntry='';renderCart();
  }else if(k==='cash'){
    const v=parseInt(posEntry,10);if(!v){toast('Saisissez le montant reçu','amber');return;}
    if(gv('pos-mode')!=='Espèces')setPayMode('Espèces');
    g('pos-recu').value=String(v);posEntry='';calcMonnaie();
  }
  sg('kp-entry',posEntry?Number(posEntry).toLocaleString(LOCALE).replace(/[  ]/g,' '):'0');
}
async function processSale(){
  if(!cashSession){openCashSessionModal();toast('Ouvrez la caisse avant d’encaisser','amber');return;}
  if(!cart.length){toast('Le ticket est vide','red');return;}
  const {remise,total}=posCartTotals();
  const mode=gv('pos-mode')||'Espèces';
  const client=db.clients.find(c=>c.id===gv('pos-cli'));
  const cli=client?.nom||'Client comptant';
  if(mode==='Crédit'&&!client){toast('Sélectionnez un client pour la vente à crédit','red');g('pos-cli')?.focus();return;}
  const recu=parseFloat(gv('pos-recu'))||0;
  if(mode==='Espèces'&&recu>0&&recu<total){toast('Montant reçu insuffisant : il manque '+money(total-recu),'red');return;}
  const button=document.querySelector('.encaisse-btn');if(button)button.disabled=true;
  try{
    if(!await persistServer())return;
    const sale={client_nom:cli,client_id:client?.id,mode,remise,lignes:cart.map(i=>({produit_id:i.id,quantite:i.qty}))};
    const signature=JSON.stringify(sale);
    if(!pendingCashSale||pendingCashSale.signature!==signature)pendingCashSale={signature,id:globalThis.crypto?.randomUUID?.()||uid()+Date.now()};
    const result=await apiCall('POST','/caisse/ventes',{...sale,request_id:pendingCashSale.id});
    pendingCashSale=null;
    if(result.version!==undefined)STATE_VERSION=Number(result.version)||STATE_VERSION;
    db=mergeServerState(result.state);lastSavedState=JSON.stringify(safeState());cashSession=result.session?.statut==='ouverte'?result.session:null;lastCompletedTicket=result.ticket;
    const change=mode==='Espèces'&&recu>=total?recu-total:0;
    clearCart();setPayMode('Espèces');const pc=g('pos-cli');if(pc)pc.value='';
    syncCashSessionUI();renderPOSGrid('',currentPOSCat());updateKPIs();updateAlerts();renderSetupGuide();saveAll();confetti();
    toast((mode==='Crédit'?'Vente à crédit enregistrée — ':'Vente encaissée — ')+money(result.ticket.montant)+(change>0?' · Rendu : '+money(change):''),'green');
    showTicket(result.ticket);
  }catch(e){toast(e.message,'red');}
  finally{if(button)button.disabled=!cashSession;}
}

/* Tickets en attente : conservés sur ce poste pour l'utilisateur connecté. */
const heldKey=()=>'kinta_pos_attente_'+(CU?.id||'');
function readHeld(){try{return JSON.parse(localStorage.getItem(heldKey())||'[]');}catch(_){return [];}}
function writeHeld(list){try{localStorage.setItem(heldKey(),JSON.stringify(list));}catch(_){toast('Impossible de conserver le ticket sur ce poste','red');}updateHeldCount();}
function updateHeldCount(){const n=readHeld().length,b=g('kp-held-cnt');if(b){b.hidden=!n;b.textContent=String(n);}}
function holdCart(silent=false){
  if(!cart.length){if(!silent)toast('Le ticket est vide','amber');return false;}
  const list=readHeld(),{total}=posCartTotals();
  list.push({id:uid(),at:appNow().toISOString(),items:cart.map(i=>({id:i.id,nom:i.nom,qty:i.qty})),client:gv('pos-cli'),remise:gv('pos-remise-val'),remiseType:gv('pos-remise-type'),total});
  writeHeld(list);clearCart();
  if(!silent)toast('Ticket mis en attente','green');
  focusPOSSearch();return true;
}
function openHeldCarts(){
  const list=readHeld();
  if(!list.length){toast('Aucun ticket en attente','amber');return;}
  const box=g('kp-held-list');
  if(box)box.innerHTML=list.map(h=>{const client=db.clients.find(c=>c.id===h.client);const n=h.items.reduce((a,i)=>a+i.qty,0);
    return `<div class="kp-held"><div><strong>${esc(new Date(h.at).toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit'}))} · ${n} article${n>1?'s':''}</strong><span>${esc(client?.nom||'Client comptant')} · ${esc(h.items.map(i=>i.nom).slice(0,3).join(', '))}${h.items.length>3?'…':''}</span></div><div class="kp-held-amt">${money(h.total)}</div><button class="btn btn-green btn-sm" onclick="resumeHeld('${esc(h.id)}')">Reprendre</button><button class="btn btn-outline btn-sm" onclick="deleteHeld('${esc(h.id)}')" aria-label="Supprimer ce ticket">${icon('trash')}</button></div>`;}).join('');
  openM('m-pos-attente');
}
function resumeHeld(id){
  const list=readHeld(),held=list.find(h=>h.id===id);if(!held)return;
  if(cart.length)holdCart(true);
  const rest=readHeld().filter(h=>h.id!==id);writeHeld(rest);
  const missing=[];
  cart=[];held.items.forEach(i=>{const p=db.produits.find(x=>x.id===i.id);if(!p||p.stk<=0){missing.push(i.nom);return;}cart.push({id:p.id,nom:p.nom,cat:p.cat,prix:p.pv,qty:Math.min(i.qty,p.stk),max:p.stk});});
  posSelected=cart.length-1;
  const r=g('pos-remise-val');if(r)r.value=held.remise||'0';const rt=g('pos-remise-type');if(rt)rt.value=held.remiseType||'pct';
  const pc=g('pos-cli');if(pc)pc.value=db.clients.some(c=>c.id===held.client)?held.client:'';
  renderCart();closeM('m-pos-attente');
  toast(missing.length?'Ticket repris — retiré faute de stock : '+missing.join(', '):'Ticket repris','green');
}
function deleteHeld(id){writeHeld(readHeld().filter(h=>h.id!==id));if(readHeld().length)openHeldCarts();else closeM('m-pos-attente');}

/* Horloge, calculatrice et plein écran */
let posClock=null;
function startPOSClock(){
  const tick=()=>sg('kp-clock',appNow().toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit'}));
  tick();if(!posClock)posClock=setInterval(tick,15000);
}
function togglePOSCalculator(){const w=g('pos-calc-wrap');if(w)w.style.display=w.style.display==='none'?'block':'none';}
function togglePOSFullscreen(){
  if(document.fullscreenElement){document.exitFullscreen?.();return;}
  setSidebarCollapsed(true);
  document.documentElement.requestFullscreen?.().catch(()=>{});
}
document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;document.body.classList.toggle('pos-fullscreen',on);sg('kp-fs-txt',on?'Quitter le plein écran':'Plein écran');});

/* Raccourcis clavier de la caisse */
document.addEventListener('keydown',e=>{
  if(!g('page-caisse')?.classList.contains('on')||g('app')?.style.display==='none')return;
  if(document.querySelector('.modal-overlay.open,.confirm-wrap.open'))return;
  const fkeys={F2:()=>{const q=g('pos-q');q?.focus();q?.select();},F3:()=>setPayMode('Espèces'),F4:()=>setPayMode('Mobile Money'),F6:()=>setPayMode('Crédit'),F7:()=>holdCart(),F8:()=>openHeldCarts(),F9:()=>processSale()};
  if(fkeys[e.key]){e.preventDefault();fkeys[e.key]();return;}
  const typing=/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
  if(typing)return;
  if(e.key==='Delete'){e.preventDefault();posRemoveLine();}
  else if(e.key==='ArrowDown'&&cart.length){e.preventDefault();posSelected=Math.min(cart.length-1,posSelected+1);renderCart();}
  else if(e.key==='ArrowUp'&&cart.length){e.preventDefault();posSelected=Math.max(0,posSelected-1);renderCart();}
  else if((e.key==='+'||e.key==='-')&&cart.length){e.preventDefault();posLineQty(e.key==='+'?1:-1);}
  // Une douchette code-barres « tape » le code : on le dirige vers le champ de recherche.
  else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/[\p{L}\p{N}]/u.test(e.key)){g('pos-q')?.focus();}
});
let closingCashSession=null;
function clotureCaisse(){
  closingCashSession=cashSession;
  if(!cashSession){toast('Aucune session ouverte','amber');return;}
  const theoretical=Number(cashSession.fonds_initial)+Number(cashSession.ventes_especes);
  g('cash-counted').value=toInput(theoretical);g('cash-close-recap').innerHTML=`<span>${icon('receipt')}</span><span>${Number(cashSession.nombre_ventes)||0} vente(s) · ${money(cashSession.total_ventes)}<br>Espèces théoriques avec fonds initial : <strong>${money(theoretical)}</strong></span>`;openM('m-caisse-close');
}
async function confirmCashClose(){
  const counted=Number(gv('cash-counted'));if(!Number.isFinite(counted)||counted<0){toast('Montant compté invalide','red');return;}
  try{const result=await apiCall('POST','/caisse/cloturer',{especes_comptees:counted,session_id:closingCashSession?.id});if(cashSession?.id===closingCashSession?.id)cashSession=null;closingCashSession=null;renderControle();closeM('m-caisse-close');syncCashSessionUI();showCashZReport(result.rapport_z);toast('Caisse clôturée et rapport Z verrouillé','green');}
  catch(e){toast(e.message,'red');}
}
function showCashZReport(z){
  g('inv-content').innerHTML=`<div class="inv-preview" id="printable-inv"><div class="inv-hdr"><div><div class="inv-co">${esc(db.settings.nom)}</div><div>Rapport de clôture de caisse</div></div><div class="inv-num-big">${esc(z.numero)}</div></div><div class="stat-row"><span>Caissier</span><strong>${esc(z.caissier)}</strong></div><div class="stat-row"><span>Nombre de ventes</span><strong>${Number(z.nombre_ventes)||0}</strong></div><div class="stat-row"><span>Total ventes</span><strong>${money(z.total_ventes)}</strong></div><div class="stat-row"><span>Espèces encaissées</span><strong>${money(z.ventes_especes)}</strong></div><div class="stat-row"><span>Mobile Money</span><strong>${money(z.ventes_mobile)}</strong></div><div class="stat-row"><span>Fonds initial</span><strong>${money(z.fonds_initial)}</strong></div><div class="stat-row"><span>Espèces théoriques</span><strong>${money(z.especes_theoriques)}</strong></div><div class="stat-row"><span>Espèces comptées</span><strong>${money(z.especes_comptees)}</strong></div><div class="inv-total-bar"><span>ÉCART</span><span>${z.ecart>0?'+':''}${money(z.ecart)}</span></div></div>`;openM('m-inv');
}
function printLastTicket(){
  if(cart.length){toast('Encaissez d’abord ce panier pour générer son ticket','amber');return;}
  const last=lastCompletedTicket;if(!last){toast('Aucun ticket encaissé pendant cette connexion','amber');return;}
  showTicket(last);
}
function showTicket(last){
  if(!last)return;
  const lines=(last.lignes||[]).map(l=>`<div class="t-row"><span>${esc(l.d)} x${Number(l.q)||0}</span><span>${amt(l.t)}</span></div>`).join('');
  g('ticket-content').innerHTML=`<div class="ticket-wrap"><div class="t-title">${esc(db.settings.nom)}</div><div class="t-sub">${esc(db.settings.adresse)}</div><div class="t-sub">${esc(db.settings.tel)}</div><hr class="t-sep"/><div class="t-row"><span>Ticket</span><span>${esc(last.num)}</span></div><div class="t-row"><span>Date</span><span>${esc(fmtDate(last.date))}</span></div><div class="t-row"><span>Client</span><span>${esc(last.client)}</span></div><hr class="t-sep"/>${lines}<hr class="t-sep"/><div class="t-row t-total"><span>TOTAL</span><span>${money(last.montant)}</span></div><hr class="t-sep"/><div style="text-align:center;font-size:10px;margin-top:6px">Merci pour votre confiance !</div></div>`;
  openM('m-ticket');
}
function printTicketNow(){const h=g('ticket-content')?.innerHTML||'';const w=window.open('','_blank');w.document.write(`<!DOCTYPE html><html><body style="margin:0">${h}</body></html>`);w.document.close();w.print();}

/* ════════════════ SCANNER ════════════════ */
function lookBC(code){
  const res=g('bc-res');if(!res)return;if(!code||code.length<2){res.innerHTML='';return;}
  const p=db.produits.find(x=>x.bc===code||x.ref===code||x.nom.toLowerCase().includes(code.toLowerCase()));
  if(p){res.innerHTML=`<div class="alert-box ab-green" style="margin:10px 0"><span>✓</span><div><div style="font-weight:600">${esc(p.nom)}</div><div>${money(p.pv)} · Stock: ${Number(p.stk)||0}</div></div></div><div style="display:flex;gap:8px"><button class="btn btn-green btn-sm" onclick="nav('caisse',document.querySelector('.sb-item[data-p=caisse]'));setTimeout(()=>addCart('${esc(p.id)}'),150);closeM('m-scanner')">Ajouter au panier</button><button class="btn btn-outline btn-sm" onclick="ajustStk(${db.produits.indexOf(p)});closeM('m-scanner')">Modifier stock</button></div>`;}
  else{res.innerHTML=`<div class="alert-box ab-amber"><span>${icon('alert')}</span><span>Produit non trouvé</span></div><button class="btn btn-green btn-sm" onclick="openM('m-prod');closeM('m-scanner')">+ Créer ce produit</button>`;}
}
function simScan(){
  const ps=db.produits.filter(p=>p.bc);const p=ps[Math.floor(Math.random()*ps.length)];if(!p)return;
  const inp=g('bc-in');if(!inp)return;inp.value='';let i=0;const code=p.bc;
  const iv=setInterval(()=>{inp.value+=code[i];i++;if(i>=code.length){clearInterval(iv);lookBC(code);}},50);
}

/* ════════════════ LIGNES MODAL ════════════════ */
function ensureSaleProductOptions(){
  let list=g('sale-product-options');
  if(!list){list=document.createElement('datalist');list.id='sale-product-options';document.body.appendChild(list);}
  list.replaceChildren(...db.produits.map(p=>{const option=document.createElement('option');option.value=p.nom;option.label=`${p.ref||p.id} · ${money(p.pv)} · Stock ${p.stk}`;return option;}));
}
function openSaleModal(){
  if(CU?.role!=='admin'){nav('caisse');return;}
  ensureSaleProductOptions();popCli('f-cli');setDates();openM('m-facture');
  if(!g('f-lignes')?.children.length)addLigne('f-lignes','f-tot');
}
function matchInventoryProduct(input,cid,tid){
  if(!['f-lignes','cmd-lignes'].includes(cid))return;
  const value=input.value.trim().toLocaleLowerCase('fr');
  const product=db.produits.find(p=>p.nom.toLocaleLowerCase('fr')===value||String(p.ref||'').toLocaleLowerCase('fr')===value||String(p.bc||'')===value);
  const row=input.closest('[data-line-row]'),fields=row?.querySelectorAll('input');
  if(!row||!fields)return;
  if(!product){delete row.dataset.productId;fields[1].removeAttribute('max');input.title='';return;}
  row.dataset.productId=product.id;input.value=product.nom;input.title=`${product.ref||product.id} · Stock disponible : ${product.stk}`;
  if(cid==='f-lignes')fields[1].max=product.stk;else fields[1].removeAttribute('max');
  fields[2].value=toInput(cid==='cmd-lignes'?product.pa:product.pv);calcLT(cid,tid);
}
function addLigne(cid,tid){
  if(!lc[cid])lc[cid]=0;lc[cid]++;
  const lid=cid+'-r'+lc[cid];const div=document.createElement('div');div.id=lid;
  div.dataset.lineRow='';
  div.style.cssText='display:grid;grid-template-columns:1fr 60px 80px 80px 24px;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9';
  const productAttrs=['f-lignes','cmd-lignes'].includes(cid)?` list="sale-product-options" autocomplete="off" oninput="matchInventoryProduct(this,'${cid}','${tid}')" onchange="matchInventoryProduct(this,'${cid}','${tid}')"`:'';
  div.innerHTML=`<input class="fi" placeholder="Désignation"${productAttrs} style="font-size:12.5px;padding:8px 10px"/><input class="fi" type="number" value="1" min="1" style="font-size:12px;padding:8px;text-align:center" oninput="calcLT('${cid}','${tid}')"/><input class="fi" type="number" placeholder="0" style="font-size:12px;padding:8px" oninput="calcLT('${cid}','${tid}')"/><span style="font-size:12px;font-family:'Inter',sans-serif;text-align:right;color:#64748b" id="${lid}-t">0</span><button style="background:none;border:none;color:#d1d5db;cursor:pointer;font-size:17px;line-height:1" onclick="g('${lid}').remove();calcLT('${cid}','${tid}')" onmouseover="this.style.color='#ef4444'" onmouseout="this.style.color='#d1d5db'">×</button>`;
  g(cid).appendChild(div);div.querySelector('input').focus();
}
function calcLT(cid,tid){
  let tot=0;g(cid).querySelectorAll('div[id]').forEach(row=>{const ins=row.querySelectorAll('input');const sub=(parseFloat(ins[1]?.value)||0)*toBase(parseFloat(ins[2]?.value)||0);tot+=sub;const sp=row.querySelector('[id$="-t"]');if(sp)sp.textContent=amt(sub);});
  const tva=db.settings.tva??18;const displayed=cid==='f-lignes'?roundMoney(tot*(1+tva/100)):tot;const el=g(tid);if(el)el.textContent=money(displayed);return tot;
}
function getLignes(cid,tid){const rows=[];g(cid).querySelectorAll('div[id]').forEach(row=>{const ins=row.querySelectorAll('input');const d=ins[0]?.value.trim(),q=parseFloat(ins[1]?.value)||0,pu=toBase(parseFloat(ins[2]?.value)||0);if(d)rows.push({d,q,pu,t:q*pu,productId:row.dataset.productId||''});});return rows;}
function clearLignes(cid,tid){g(cid)?.querySelectorAll('div[id]').forEach(r=>r.remove());const el=g(tid);if(el)el.textContent=money(0);if(lc[cid])lc[cid]=0;}
function calcMgr(){const a=parseFloat(gv('prod-pa'))||0,v=parseFloat(gv('prod-pv'))||0;const box=g('mgr-box');if(a>0&&v>0){const m=Math.round((v-a)/a*100);sg('mgr-val',m+'% · '+money(v-a)+'/unité');g('mgr-val').style.color=m>=20?'#16a34a':m>=10?'#f59e0b':'#ef4444';box.style.display='block';}else box.style.display='none';}
function updScat(){const cat=gv('prod-cat');const cats={Alimentation:['Céréales & Féculents','Huiles & Graisses','Épicerie sèche','Produits laitiers','Conserves','Condiments','Snacks'],Hygiène:['Entretien ménager','Hygiène personnelle','Produits bébé','Désinfectants'],Boissons:['Eaux & Softs','Jus de fruits','Boissons énergisantes','Alcools'],Quincaillerie:['Articles de maison','Outils','Visserie','Électricité'],Électronique:['Téléphones','Accessoires','Audio','Informatique'],Textile:['Vêtements homme','Vêtements femme','Enfants','Tissu'],'Matériaux BTP':['Ciment & Mortier','Peinture','Tuyauterie','Carrelage'],Autre:['Divers']};const el=g('prod-scat');if(el)el.innerHTML=(cats[cat]||['Divers']).map(c=>`<option>${c}</option>`).join('');}

/* ════════════════ SELECTS ════════════════ */
function popCli(id){const s=g(id);if(!s)return;const empty=document.createElement('option');empty.value='';empty.textContent='— Sélectionner —';s.replaceChildren(empty,...db.clients.map(c=>{const option=document.createElement('option');option.textContent=c.nom;return option;}));}
function setDates(){const fd=g('f-date');if(fd)fd.value=today();const fe=g('f-ech');if(fe){const d=appNow();d.setDate(d.getDate()+30);fe.value=d.toISOString().split('T')[0];}const md=g('mv-date');if(md)md.value=today();const dd=g('dep-date');if(dd)dd.value=today();}

/* ════════════════ PARAMS ════════════════ */
function loadParams(){
  ['nom','slogan','adresse','ville','web','tel','email','rccm','niu','mentions','tva'].forEach(k=>{const el=g('p-'+k);if(el)el.value=db.settings[k]||'';});
  const col=g('p-color');if(col&&db.settings.color)col.value=db.settings.color;
  // Load logo
  if(db.settings.logo){
    const img=g('logo-preview'),ph=g('logo-placeholder');
    if(img){img.src=db.settings.logo;img.style.display='block';}
    if(ph)ph.style.display='none';
  }
  updateHeaderPreview();
  // Apply accent color
  if(db.settings.color)document.documentElement.style.setProperty('--accent-color',db.settings.color);
  renderTestClock();
}

function datetimeLocalValue(date){
  const pad=value=>String(value).padStart(2,'0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function renderTestClock(){
  const card=g('test-clock-card'),input=g('test-clock-datetime'),status=g('test-clock-status');
  if(card)card.style.display=TEST_CLOCK_ENABLED&&CU?.role==='admin'?'block':'none';
  if(input&&!input.matches(':focus'))input.value=datetimeLocalValue(appNow());
  if(status)status.textContent=TEST_CLOCK_ACTIVE?'Mode actif : '+now():'Mode inactif : heure réelle';
}
async function loadTestClock(){
  if(!API_TOKEN)return;
  try{const result=await apiCall('GET','/test-clock');TEST_CLOCK_ENABLED=!!result.enabled;TEST_CLOCK_ACTIVE=!!result.active;TEST_CLOCK_OFFSET_MS=TEST_CLOCK_ACTIVE?new Date(result.now).getTime()-Date.now():0;renderTestClock();}
  catch(_){TEST_CLOCK_ENABLED=false;TEST_CLOCK_ACTIVE=false;TEST_CLOCK_OFFSET_MS=0;}
}
async function setTestClock(){
  const value=gv('test-clock-datetime');if(!value){toast('Choisissez une date et une heure','red');return;}
  try{const result=await apiCall('PUT','/test-clock',{datetime:new Date(value).toISOString()});TEST_CLOCK_ACTIVE=true;TEST_CLOCK_OFFSET_MS=new Date(result.now).getTime()-Date.now();renderTestClock();sg('tb-date',appNow().toLocaleDateString(LOCALE,{day:'numeric',month:'long',year:'numeric'}));setDates();toast('Horloge de test activée','amber');}
  catch(e){toast(e.message,'red');}
}
async function resetTestClock(){
  try{await apiCall('PUT','/test-clock',{reset:true});TEST_CLOCK_ACTIVE=false;TEST_CLOCK_OFFSET_MS=0;renderTestClock();sg('tb-date',appNow().toLocaleDateString(LOCALE,{day:'numeric',month:'long',year:'numeric'}));setDates();toast("Retour à l'heure réelle",'green');}
  catch(e){toast(e.message,'red');}
}
function saveParams(){
  ['nom','slogan','adresse','ville','web','tel','email','rccm','niu','mentions'].forEach(k=>{const el=g('p-'+k);if(el)db.settings[k]=el.value;});
  db.settings.tva=parseFloat(gv('p-tva'))||15;
  
  const col=g('p-color');if(col)db.settings.color=col.value;
  saveAll();
  updateHeaderPreview();
  // Met à jour la couleur d'accent de la barre du haut en direct
  document.documentElement.style.setProperty('--accent-color', db.settings.color||'#16a34a');
  renderSetupGuide();
  toast('Paramètres enregistrés ✓','green');
}
function exportData(){const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='kinta-backup-'+today()+'.json';a.click();toast('Données exportées','green');}
function resetAll(){db=JSON.parse(JSON.stringify(DEF));saveAll();renderDash();toast('Réinitialisé','red');}

function controlRecordCount(){
  return ['produits','clients','factures','mouvements','depenses','employes','fournisseurs','journal','commandes','retours','inventaires','reglements_clients']
    .reduce((n,k)=>n+(Array.isArray(db[k])?db[k].length:0),0);
}
async function renderControle(){
  const missingStock=(db.produits||[]).filter(p=>!Number.isFinite(Number(p.stk))||Number(p.stk)<0);
  const badAmounts=[...(db.factures||[]),...(db.mouvements||[]),...(db.depenses||[])].filter(x=>!Number.isFinite(Number(x.montant))||Number(x.montant)<0);
  const orphanReturns=(db.retours||[]).filter(r=>r.facture&&!db.factures.some(f=>f.id===r.facture||f.num===r.facture));
  const alerts=missingStock.length+badAmounts.length+orphanReturns.length;
  sg('ctrl-alerts',String(alerts));
  const sessions=g('ctrl-sessions');
  if(sessions)sessions.innerHTML='<tr><td colspan="8" class="control-no-data">Chargement des sessions…</td></tr>';
  try{
    const result=await apiCall('GET','/caisse/sessions?limit=50'),rows=result.sessions||[],activeRows=rows.filter(s=>s.statut==='ouverte');
    sg('ctrl-caisse',activeRows.length?String(activeRows.length)+' ouverte'+(activeRows.length>1?'s':''):'Fermée');
    sg('ctrl-caisse-sub',activeRows.length?activeRows.map(s=>s.utilisateur_nom).join(', '):'Aucune session active');
    if(sessions)sessions.innerHTML=rows.map(s=>{
      const opened=new Date(s.ouverte_le).toLocaleString(LOCALE);
      const variance=s.statut==='ouverte'?'—':`${Number(s.ecart)>0?'+':''}${money(Number(s.ecart)||0)}`;
      return `<tr><td class="bold">${s.utilisateur_nom||'Utilisateur'}</td><td class="mono">${opened}</td><td class="mono">${money(Number(s.fonds_initial)||0)}</td><td>${Number(s.nombre_ventes)||0}</td><td class="mono">${money(Number(s.total_ventes)||0)}</td><td class="mono" style="color:${Number(s.ecart)?'#ef4444':'inherit'}">${variance}</td><td><span class="badge ${s.statut==='ouverte'?'b-green':'b-gray'}">${s.statut==='ouverte'?'Ouverte':'Clôturée'}</span></td><td>${s.statut==='ouverte'?`<button class="btn btn-danger btn-xs" onclick="closeManagedCash('${s.id}')">Clôturer</button>`:s.rapport_z?`<button class="btn btn-outline btn-xs" onclick='showStoredCashZ(${JSON.stringify(s.rapport_z)})'>Rapport Z</button>`:'—'}</td></tr>`;
    }).join('')||'<tr><td colspan="8" class="control-no-data">Aucune session enregistrée</td></tr>';
  }catch(e){
    sg('ctrl-caisse','Indisponible');sg('ctrl-caisse-sub','Impossible de charger les sessions');
    if(sessions)sessions.innerHTML=`<tr><td colspan="8" class="control-no-data">${e.message}</td></tr>`;
  }
  await renderCommerceSupportRequests();
  try{
    const result=await apiCall('GET','/audit');
    controlAuditRows=result.entries.map(x=>({date:x.created_at,user:x.utilisateur||'Non renseigné',action:x.action,target:'Serveur',details:x.details||''}));
  }catch(e){controlAuditRows=[];toast(e.message,'red');}
  sg('ctrl-total',String(controlAuditRows.length));
  renderControlLog(controlAuditRows);
}
async function renderCommerceSupportRequests(){
  const tbody=g('ctrl-support-requests');if(!tbody||CU?.role!=='admin')return;
  try{const rows=(await apiCall('GET','/assistance-demandes')).demandes||[];tbody.innerHTML=rows.map(r=>`<tr><td class="bold">${esc(r.agent)}</td><td>${esc(r.motif)}</td><td class="mono">${new Date(String(r.demande_le).replace(' ','T')+'Z').toLocaleString(LOCALE)}</td><td><span class="badge ${r.statut==='approuvee'?'b-green':r.statut==='refusee'?'b-red':'b-amber'}">${esc(r.statut)}</span></td><td>${r.statut==='en_attente'?`<button class="btn btn-success btn-xs" onclick="decideSupportRequest('${esc(r.id)}','approuvee')">Approuver 30 min</button> <button class="btn btn-danger btn-xs" onclick="decideSupportRequest('${esc(r.id)}','refusee')">Refuser</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="5" class="control-no-data">Aucune demande d’assistance</td></tr>';}catch(e){tbody.innerHTML=`<tr><td colspan="5" class="control-no-data">${esc(e.message)}</td></tr>`;}
}
async function decideSupportRequest(id,statut){try{await apiCall('PATCH','/assistance-demandes/'+id,{statut});toast(statut==='approuvee'?'Accès approuvé pour 30 minutes':'Demande refusée',statut==='approuvee'?'green':'amber');renderCommerceSupportRequests();}catch(e){toast(e.message,'red');}}
function showStoredCashZ(raw){try{showCashZReport(typeof raw==='string'?JSON.parse(raw):raw);}catch(_){toast('Rapport Z illisible','red');}}
let controlAuditRows=[];
function renderControlLog(rows){
  const tb=g('ctrl-log');if(!tb)return;
  tb.innerHTML=rows.map(x=>`<tr><td class="mono">${esc(fmtDate(x.date)||'—')}</td><td>${esc(x.user)}</td><td class="bold">${esc(x.action)}</td><td>${esc(x.target)}</td><td>${esc(x.details)}</td></tr>`).join('')||`<tr><td colspan="5" class="control-no-data">Aucune action enregistrée</td></tr>`;
}
function filterControlLog(value){
  const q=String(value||'').trim().toLocaleLowerCase('fr');
  renderControlLog(q?controlAuditRows.filter(x=>Object.values(x).some(v=>String(v).toLocaleLowerCase('fr').includes(q))):controlAuditRows);
}
function exportControlStock(){
  const columns=['Référence','Produit','Catégorie','Stock','Stock minimum','Prix d\'achat (FCFA)','Prix de vente (FCFA)'];
  const rows=(db.produits||[]).map(p=>[p.ref||p.id,p.nom,p.cat,p.stk,p.min,toInput(p.pa),toInput(p.pv)]);
  const csv=[columns,...rows].map(row=>row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='kinta-stock-'+today()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),0);toast('Stock exporté','green');
}
function markControlBackup(){localStorage.setItem('kinta_last_backup',new Date().toISOString());}
async function saveControlNow(){if(await persistServer()){markControlBackup();renderControle();toast('Données sauvegardées','green');}}
function exportControlBackup(){markControlBackup();exportData();renderControle();}
function restoreControlBackup(input){
  const file=input.files&&input.files[0];if(!file)return;
  const reader=new FileReader();reader.onload=e=>{try{const data=JSON.parse(e.target.result);if(!data||typeof data!=='object'||!Array.isArray(data.produits)||!Array.isArray(data.factures))throw new Error();confirmDo('Remplacer les données actuelles par cette sauvegarde ?',()=>{db={...JSON.parse(JSON.stringify(DEF)),...data};saveAll();markControlBackup();renderControle();renderDash();toast('Sauvegarde restaurée','green');});}catch(err){toast('Fichier de sauvegarde invalide','red');}finally{input.value='';}};reader.readAsText(file);
}

/* ════════════════ RAPPORTS ════════════════ */
/* ════════════════════════════════════════════
   LOGO & PARAMS HELPERS
════════════════════════════════════════════ */
function handleLogoUpload(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { toast('Logo trop volumineux (max 2 MB)', 'red'); return; }
  const reader = new FileReader();
  reader.onload = (e) => {
    db.settings.logo = e.target.result; // base64
    const img = g('logo-preview'), ph = g('logo-placeholder');
    if (img) { img.src = e.target.result; img.style.display = 'block'; }
    if (ph)  ph.style.display = 'none';
    saveAll();
    updateHeaderPreview();
    toast('Logo enregistré ✓', 'green');
  };
  reader.readAsDataURL(file);
}

function removeLogo() {
  delete db.settings.logo;
  const img = g('logo-preview'), ph = g('logo-placeholder');
  if (img) { img.src = ''; img.style.display = 'none'; }
  if (ph)  ph.style.display = '';
  saveAll(); updateHeaderPreview(); toast('Logo supprimé', 'amber');
}

function updateHeaderPreview() {
  const s = db.settings;
  const col = s.color || '#16a34a';
  const prev = g('header-preview');
  if (!prev) return;
  prev.innerHTML = `
    <div style="display:flex;align-items:center;gap:16px;padding-bottom:12px;border-bottom:3px solid ${col};margin-bottom:8px">
      ${s.logo ? `<img src="${s.logo}" style="height:60px;width:auto;object-fit:contain;flex-shrink:0"/>` : `<div style="width:60px;height:60px;background:${col};border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:22px;font-weight:800;flex-shrink:0">${(s.nom||'K')[0]}</div>`}
      <div>
        <div style="font-size:20px;font-weight:800;color:#0f172a;letter-spacing:-.5px">${s.nom||'Nom de la société'}</div>
        ${s.slogan ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${s.slogan}</div>` : ''}
        <div style="font-size:11px;color:#94a3b8;margin-top:3px">${[s.adresse,s.tel,s.email].filter(Boolean).join(' · ')}</div>
        ${s.rccm ? `<div style="font-size:10px;color:#94a3b8">RCCM : ${s.rccm}${s.niu?' · NIU : '+s.niu:''}</div>` : ''}
      </div>
    </div>
    <div style="font-size:10px;color:#94a3b8;text-align:center">Aperçu de l'en-tête qui apparaît sur tous vos exports PDF</div>`;
}

/* ════════════════════════════════════════════
   EXPORT HTML→PDF PROFESSIONNEL
════════════════════════════════════════════ */
function buildExportHeader(title, subtitle, color) {
  const s = db.settings;
  const col = color || s.color || '#16a34a';
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:0 0 20px;border-bottom:3px solid ${col};margin-bottom:24px">
      <div style="display:flex;align-items:center;gap:18px">
        ${s.logo
          ? `<img src="${s.logo}" style="height:70px;width:auto;object-fit:contain"/>`
          : `<div style="width:70px;height:70px;background:${col};border-radius:14px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:28px;font-weight:900">${(s.nom||'K')[0]}</div>`
        }
        <div>
          <div style="font-size:24px;font-weight:900;color:#0f172a;letter-spacing:-.5px;line-height:1">${s.nom||'Kinta ERP'}</div>
          ${s.slogan ? `<div style="font-size:13px;color:#64748b;margin-top:3px">${s.slogan}</div>` : ''}
          <div style="font-size:12px;color:#94a3b8;margin-top:4px">${[s.adresse,s.ville].filter(Boolean).join(', ')}</div>
          <div style="font-size:12px;color:#94a3b8">${[s.tel,s.email].filter(Boolean).join(' · ')}</div>
          ${s.rccm ? `<div style="font-size:11px;color:#94a3b8">RCCM : ${s.rccm}${s.niu?' · NIU : '+s.niu:''}</div>` : ''}
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-size:22px;font-weight:800;color:${col}">${title}</div>
        <div style="font-size:13px;color:#64748b;margin-top:4px">${subtitle}</div>
        <div style="font-size:12px;color:#94a3b8;margin-top:3px">Généré le ${appNow().toLocaleDateString(LOCALE,{day:'numeric',month:'long',year:'numeric'})}</div>
        ${s.web ? `<div style="font-size:11px;color:#94a3b8">${s.web}</div>` : ''}
      </div>
    </div>`;
}

function buildExportFooter() {
  return `
    <div style="margin-top:40px;padding-top:16px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between">
      <div style="font-size:11px;color:#94a3b8">${db.settings.nom||''} · ${db.settings.adresse||''}</div>
      <div style="display:flex;align-items:center;gap:8px">
        <div style="width:20px;height:20px;background:#16a34a;border-radius:5px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;color:#fff">K</div>
        <div style="font-size:11px;color:#94a3b8">Édité avec <strong style="color:#16a34a">Kinta ERP</strong> · kinta-erp.com</div>
      </div>
      <div style="font-size:11px;color:#94a3b8">Page 1</div>
    </div>`;
}

function buildExportTable(cols, rows, color) {
  const col = color || db.settings.color || '#16a34a';
  const head = cols.map(c => `<th style="background:${col};color:#fff;padding:10px 12px;text-align:left;font-size:12px;font-weight:600;white-space:nowrap">${c}</th>`).join('');
  const body = rows.map((r, ri) => {
    const cells = r.map((cell, ci) => {
      const isNum = typeof cell === 'number' || (typeof cell === 'string' && /^[\d\s]+F?CFA$/.test(cell));
      const style = `padding:9px 12px;font-size:12.5px;border-bottom:1px solid #f1f5f9;${isNum?'text-align:right;font-weight:600':''}`;
      return `<td style="${style}">${cell}</td>`;
    }).join('');
    return `<tr style="background:${ri%2===0?'#fff':'#f9fafb'}">${cells}</tr>`;
  }).join('');
  return `<table style="width:100%;border-collapse:collapse;margin-bottom:20px"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

function buildKPICards(kpis, color) {
  const col = color || db.settings.color || '#16a34a';
  const cards = kpis.map(k => `
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;flex:1">
      <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">${k.label}</div>
      <div style="font-size:20px;font-weight:800;color:${k.color||'#0f172a'}">${k.value}</div>
      ${k.sub ? `<div style="font-size:11px;color:#64748b;margin-top:3px">${k.sub}</div>` : ''}
    </div>`).join('');
  return `<div style="display:flex;gap:10px;margin-bottom:24px">${cards}</div>`;
}

function openExportPDF(html, filename) {
  html = trHTML(html); filename = tr(filename);
  const full = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8"/>
<title>${filename}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Inter',sans-serif;font-size:13px;color:#0f172a;background:#fff;padding:32px 40px}
@media print{body{padding:20px}@page{margin:1.5cm;size:A4}}
</style>
</head>
<body>${html}</body>
</html>`;
  if (window.kintaAPI) {
    window.kintaAPI.printInvoice(full);
    return;
  }
  const w = window.open('', '_blank', 'width=900,height=700');
  w.document.write(full);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); }, 600);
}

/* ════════════════════════════════════════════
   NOUVEAU genReport — exports stylisés
════════════════════════════════════════════ */
function genReport(type,format='pdf') {
  const s = db.settings;
  const col = s.color || '#16a34a';
  let html = '', title = '', subtitle = '';

  /* ── VENTES ── */
  if (type === 'ventes') {
    title = 'Rapport de Ventes'; subtitle = 'Toutes les ventes enregistrées';
    const paid   = db.factures.filter(f => f.statut === 'Payée');
    const att    = db.factures.filter(f => f.statut !== 'Payée');
    const totalCA = db.factures.reduce((a,f) => a+f.montant, 0);
    const kpis = [
      {label:'Total ventes',    value: money(totalCA), color: col},
      {label:'Factures payées', value: String(paid.length), sub: money(paid.reduce((a,f)=>a+f.montant,0))},
      {label:'En attente',      value: String(att.length),  color:'#f59e0b', sub: money(att.reduce((a,f)=>a+f.montant,0))},
      {label:'Nombre total',    value: String(db.factures.length)},
    ];
    const rows = db.factures.map(f => [f.num, f.client, fmtDate(f.date), money(f.montant), f.mode||'—', f.statut==='Payée'?'✓ Payée':'En attente']);
    html = buildKPICards(kpis, col) + buildExportTable(['N° Ticket','Client','Date','Montant TTC','Mode paiement','Statut'], rows, col);
  }

  /* ── STOCK ── */
  else if (type === 'stock') {
    title = 'Inventaire & Stock'; subtitle = 'État complet du stock au '+appNow().toLocaleDateString(LOCALE);
    const val   = db.produits.reduce((a,p) => a+p.stk*p.pa, 0);
    const rupt  = db.produits.filter(p => p.stk === 0).length;
    const low   = db.produits.filter(p => p.stk > 0 && p.stk <= p.min).length;
    const kpis = [
      {label:'Valeur totale du stock', value: money(val), color: col},
      {label:'Produits en stock',      value: String(db.produits.filter(p=>p.stk>0).length)},
      {label:'Stock faible',           value: String(low), color:'#f59e0b'},
      {label:'Ruptures de stock',      value: String(rupt), color:'#ef4444'},
    ];
    const rows = db.produits.map(p => [
      p.nom, p.ref, p.cat,
      String(p.stk),
      String(p.min),
      money(p.pa),
      money(p.pv),
      money(p.stk*p.pa),
      p.stk===0?'Rupture':p.stk<=p.min?'Faible':'✓ OK',
    ]);
    html = buildKPICards(kpis, col) + buildExportTable(['Produit','Référence','Catégorie','Stock','Min.','Prix achat','Prix vente','Valeur stock','Statut'], rows, col);
  }

  /* ── TRÉSORERIE ── */
  else if (type === 'treso') {
    title = 'Rapport de Trésorerie'; subtitle = 'Historique complet des mouvements';
    const enc = db.mouvements.filter(m=>m.type==='in').reduce((a,m)=>a+m.montant,0);
    const dec = db.mouvements.filter(m=>m.type==='out').reduce((a,m)=>a+m.montant,0);
    const kpis = [
      {label:'Entrées totales',  value: money(enc), color: col},
      {label:'Sorties totales',  value: money(dec), color:'#ef4444'},
      {label:'Solde net',        value: money(enc-dec), color: enc>=dec?col:'#ef4444'},
      {label:'Nb transactions',  value: String(db.mouvements.length)},
    ];
    const rows = db.mouvements.map(m => [fmtDate(m.date), m.lib, `<span style="color:${m.type==='in'?'#16a34a':m.type==='out'?'#ef4444':'#2563eb'};font-weight:bold">${m.type==='in'?'↑ Entrée':m.type==='out'?'↓ Sortie':'↔ Transfert'}</span>`, money(m.montant), m.mode||'—']);
    html = buildKPICards(kpis, col) + buildExportTable(['Date','Description','Type','Montant','Mode'], rows, col);
  }

  /* ── RH ── */
  else if (type === 'rh') {
    title = 'Rapport Ressources Humaines'; subtitle = 'Personnel et charges salariales';
    const totSal = db.employes.reduce((a,e) => a+e.salaire, 0);
    const totCNSS = Math.round(totSal * 0.165);
    const kpis = [
      {label:'Effectif total',     value: String(db.employes.length)},
      {label:'Masse salariale',    value: money(totSal), color: col},
      {label:'CNSS patronal (16,5%)', value: money(totCNSS), color:'#f59e0b'},
      {label:'Présence moyenne',   value: db.employes.length ? Math.round(db.employes.reduce((a,e)=>a+e.pres,0)/db.employes.length)+'%' : '—'},
    ];
    const rows = db.employes.map(e => [e.prenom+' '+e.nom, e.poste, fmtDate(e.date), money(e.salaire), money(Math.round(e.salaire*0.165)), e.pres+'%', 'Actif']);
    html = buildKPICards(kpis, col) + buildExportTable(['Employé','Poste','Embauché le','Salaire brut','CNSS (16,5%)','Présence','Statut'], rows, col);
  }

  /* ── BILAN ── */
  else if (type === 'bilan') {
    title = 'Bilan Mensuel'; subtitle = appNow().toLocaleDateString(LOCALE,{month:'long',year:'numeric'});
    const rec = db.mouvements.filter(m=>m.type==='in').reduce((a,m)=>a+m.montant,0);
    const dep = db.mouvements.filter(m=>m.type==='out').reduce((a,m)=>a+m.montant,0);
    const stk = db.produits.reduce((a,p)=>a+p.stk*p.pa,0);
    const tva = Math.round(rec*0.18/1.18);
    const net = rec - dep;
    const kpis = [
      {label:'Chiffre d\'affaires', value: money(rec), color: col},
      {label:'Charges totales',     value: money(dep), color:'#ef4444'},
      {label:'Résultat net',        value: money(net), color: net>=0?col:'#ef4444'},
      {label:'TVA à reverser',      value: money(tva), color:'#a855f7'},
    ];
    const rows = [
      ['Recettes TTC (ventes encaissées)', money(rec), '70 — Ventes'],
      ['Achats marchandises', money(db.depenses.filter(d=>d.cat==='Achat de stock').reduce((a,d)=>a+d.montant,0)), '60 — Achats'],
      ['Loyer & charges', money(db.depenses.filter(d=>d.cat==='Loyer').reduce((a,d)=>a+d.montant,0)), '62 — Charges'],
      ['Masse salariale', money(db.employes.reduce((a,e)=>a+e.salaire,0)), '64 — Personnel'],
      ['CNSS patronal (16,5%)', money(Math.round(db.employes.reduce((a,e)=>a+e.salaire,0)*0.165)), '43 — CNSS'],
      ['TVA collectée (18%)', money(tva), '44 — TVA'],
      ['Valeur du stock', money(stk), '31 — Marchandises'],
      ['RÉSULTAT NET', money(net), ''],
    ];
    html = buildKPICards(kpis, col) + buildExportTable(['Indicateur','Montant','Compte OHADA'], rows, col);
  }

  /* ── JOURNAL ── */
  else if (type === 'journal') {
    title = 'Journal des Écritures Comptables'; subtitle = 'Enregistrements comptables OHADA';
    const allEcr = [
      ...db.factures.filter(f=>f.statut==='Payée').map(f=>({date:f.date,lib:f.num+' — '+f.client,compte:'70',type:'credit',montant:f.montant})),
      ...db.depenses.map(d=>({date:d.date,lib:d.lib,compte:'60',type:'debit',montant:d.montant})),
      ...(db.journal||[]),
    ].sort((a,b)=>b.date.localeCompare(a.date));
    const rows = allEcr.map(e => [fmtDate(e.date), e.lib, e.compte, e.type==='debit'?money(e.montant):'—', e.type==='credit'?money(e.montant):'—']);
    html = buildExportTable(['Date','Libellé','Compte','Débit','Crédit'], rows, col);
  }

  /* ── RETOURS ── */
  else if (type === 'retours') {
    title = 'Rapport des Retours'; subtitle = 'Retours clients et fournisseurs';
    const retours = db.retours || [];
    const rows = retours.map(r => [fmtDate(r.date), r.ticket||'—', r.nom, r.produit, String(r.qty), r.type, r.statut, r.motif, money(r.montant)]);
    html = buildExportTable(['Date','N° Ticket','Client/Fourn.','Produit','Qté','Type','Statut','Motif','Montant'], rows, col);
  }

  else { toast('Type de rapport non reconnu', 'red'); return; }

  const full = buildExportHeader(title, subtitle, col) + html + buildExportFooter();
  if(format==='excel'){downloadTreasuryExcel();return;}
  openExportPDF(full, 'kinta-'+type+'-'+today());
  toast('Rapport ouvert — utilisez Ctrl+P pour imprimer/enregistrer en PDF', 'green');
}

/* ════════════════ TABLE HELPERS ════════════════ */
function filterT(tbodyId,q,cols){document.getElementById(tbodyId)?.querySelectorAll('tr').forEach(row=>{const text=cols.map(c=>row.cells[c]?.textContent||'').join(' ').toLowerCase();row.style.display=text.includes(q.toLowerCase())?'':'none';});}
function emptyR(cols,msg='Aucun élément'){return `<tr><td colspan="${cols}" style="text-align:center;color:#94a3b8;padding:28px;font-size:13px">${msg}</td></tr>`;}

/* ════════════════ MODAL ════════════════ */
function openM(id){const el=g(id);if(el){el.classList.add('open');const f=el.querySelector('input,select,textarea');if(f)setTimeout(()=>f.focus(),80);}}
function closeM(id){const el=g(id);if(el)el.classList.remove('open');}
document.querySelectorAll('.modal-overlay,.confirm-wrap').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));

let _confirmCb=null;
function confirmDo(msg,cb){_confirmCb=cb;sg('confirm-msg',msg);g('confirm-ok').onclick=()=>{if(_confirmCb)_confirmCb();closeM('m-confirm');};openM('m-confirm');}

/* ════════════════ TOAST ════════════════ */
function toast(msg,type='green'){
  const t=document.createElement('div');t.className='toast t'+type[0];
  const dot=document.createElement('div'),label=document.createElement('span'),bar=document.createElement('div');dot.className='t-dot';bar.className='t-bar';label.textContent=String(msg);t.replaceChildren(dot,label,bar);
  t.onclick=()=>t.remove();g('toasts').appendChild(t);
  setTimeout(()=>{t.style.transition='opacity .3s,transform .3s';t.style.opacity='0';t.style.transform='translateX(15px)';setTimeout(()=>t.remove(),300);},3500);
}

/* ════════════════ CONFETTI ════════════════ */
function confetti(){const colors=['#16a34a','#4ade80','#dcfce7','#166534','#86efac'];for(let i=0;i<28;i++){const el=document.createElement('div');el.className='cf';el.style.cssText=`left:${20+Math.random()*60}%;top:0;background:${colors[Math.floor(Math.random()*colors.length)]};animation-delay:${Math.random()*.4}s;animation-duration:${.9+Math.random()*.7}s;width:${5+Math.random()*7}px;height:${5+Math.random()*7}px;border-radius:${Math.random()>.5?'50%':'2px'}`;document.body.appendChild(el);setTimeout(()=>el.remove(),1400);}}

/* ════════════════════════════════════════════
   DARK MODE
════════════════════════════════════════════ */
let isDark = localStorage.getItem('kinta_dark') === '1';
function applyTheme(){
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const btn = g('dark-toggle');
  if(btn) btn.innerHTML = icon(isDark ? 'sun' : 'moon') + `<span>${isDark ? 'Mode clair' : 'Mode sombre'}</span>`;
}
function toggleDark(){
  isDark = !isDark;
  localStorage.setItem('kinta_dark', isDark ? '1' : '0');
  applyTheme();
}
applyTheme();

/* ── Menu du profil (mode sombre, déconnexion) ── */
function closeProfileMenu(){
  const menu=g('profile-menu');if(!menu||menu.hidden)return;
  menu.hidden=true;g('profile-button')?.setAttribute('aria-expanded','false');
}
function toggleProfileMenu(event){
  event?.stopPropagation();const menu=g('profile-menu');if(!menu)return;
  menu.hidden=!menu.hidden;g('profile-button')?.setAttribute('aria-expanded',String(!menu.hidden));
  if(!menu.hidden)menu.querySelector('button')?.focus();
}
document.addEventListener('click',e=>{if(!g('profile-wrap')?.contains(e.target))closeProfileMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!g('profile-menu')?.hidden){closeProfileMenu();g('profile-button')?.focus();}});

/* ════════════════════════════════════════════
   PAGE TITLES — extended
════════════════════════════════════════════ */
PAGE_TITLES['retours'] = 'Retours';
PAGE_TITLES['comptabilite'] = 'Comptabilité';

/* ════════════════════════════════════════════
   CALCULATRICE
════════════════════════════════════════════ */
let calcState={display:'0',operand:null,operator:null,awaiting:false,justEq:false,expr:''};
const calcSymbol=op=>op==='/'?'÷':op==='*'?'×':op;
function calcCompute(a,op,b){
  if(op==='+')return a+b;if(op==='-')return a-b;if(op==='*')return a*b;if(op==='/')return b===0?NaN:a/b;return b;
}
function calcNumber(value){return String(Math.round(value*100000000)/100000000);}
function calcAct(k){
  let s=calcState;
  if(k==='C')calcState=s={display:'0',operand:null,operator:null,awaiting:false,justEq:false,expr:''};
  else if(/^\d+$/.test(k)||k==='.'){
    if(s.justEq){s.display='0';s.operand=null;s.operator=null;s.expr='';s.justEq=false;}
    if(k==='.'&&s.display.includes('.')&&!s.awaiting)return;
    if(s.awaiting){s.display=k==='.'?'0.':k.replace(/^0+(?=\d)/,'');s.awaiting=false;}
    else if(k==='.')s.display=s.display==='Erreur'?'0.':s.display+'.';
    else s.display=s.display==='0'||s.display==='Erreur'?k:s.display+k;
    s.expr=s.operator!==null?`${calcNumber(s.operand)} ${calcSymbol(s.operator)} ${s.display}`:s.display;
  }else if(['+','-','*','/'].includes(k)){
    const current=Number(s.display);
    if(!Number.isFinite(current))return calcAct('C');
    if(s.operator!==null&&!s.awaiting){const result=calcCompute(s.operand,s.operator,current);if(!Number.isFinite(result)){s.display='Erreur';s.expr='Division par zéro';s.operand=null;s.operator=null;s.awaiting=true;}else{s.display=calcNumber(result);s.operand=result;}}
    else s.operand=current;
    if(s.display!=='Erreur'){s.operator=k;s.awaiting=true;s.justEq=false;s.expr=`${calcNumber(s.operand)} ${calcSymbol(k)}`;}
  }else if(k==='='){
    if(s.operator!==null&&!s.awaiting){const current=Number(s.display),result=calcCompute(s.operand,s.operator,current);s.expr=`${calcNumber(s.operand)} ${calcSymbol(s.operator)} ${s.display} =`;s.display=Number.isFinite(result)?calcNumber(result):'Erreur';s.operand=null;s.operator=null;s.awaiting=true;s.justEq=true;}
  }else if(k==='±'){
    const value=Number(s.display);if(Number.isFinite(value)){s.display=calcNumber(-value);s.expr=s.operator!==null?`${calcNumber(s.operand)} ${calcSymbol(s.operator)} ${s.display}`:s.display;}
  }else if(k==='%'){
    const value=Number(s.display);if(Number.isFinite(value)){s.display=calcNumber(value/100);s.expr=s.operator!==null?`${calcNumber(s.operand)} ${calcSymbol(s.operator)} ${s.display}`:s.display;}
  }
  sg('calc-display',s.display);sg('calc-expr',s.expr);
}

/* ════════════════════════════════════════════
   RETOURS — data + render
════════════════════════════════════════════ */
if(!db.retours) db.retours = [
  {id:'R001',date:'2026-05-12',ticket:'TK-2026-00126',nom:'Dist. Bouanga & Fils',produit:'Huile végétale 5L',qty:2,type:'Client',statut:'Remboursé',motif:'Produit défectueux',montant:11000,notes:''},
  {id:'R002',date:'2026-05-10',ticket:'TK-2026-00121',nom:'Épicerie Maman Ngo',produit:'Sucre raffiné 50kg',qty:1,type:'Client',statut:'Échangé',motif:'Mauvais produit livré',montant:27000,notes:'Échange fait'},
];

function renderRetours(){
  const total = db.retours.filter(r=>r.statut==='Remboursé').reduce((a,r)=>a+Number(r.montant||0),0);
  const cli = db.retours.filter(r=>r.type==='Client').length;
  const fourn = db.retours.filter(r=>r.type==='Fournisseur').length;
  sg('ret-total',String(db.retours.length));sg('ret-cli',String(cli));sg('ret-fourn',String(fourn));sg('ret-rembourse',money(total));
  g('t-retours').innerHTML = db.retours.map((r,i)=>`<tr>
    <td class="mono">${esc(fmtDate(r.date))}</td>
    <td class="bold mono">${esc(r.ticket||'—')}</td>
    <td>${esc(r.produit)}</td>
    <td style="text-align:center;font-weight:600">${r.qty}</td>
    <td><span class="badge ${r.type==='Client'?'b-blue':'b-amber'}">${r.type}</span></td>
    <td><span class="badge ${r.statut==='Remboursé'?'b-green':r.statut==='Échangé'?'b-blue':r.statut==='Refusé'?'b-red':'b-amber'}">${r.statut}</span></td>
    <td style="font-size:12px;color:#64748b">${esc(r.motif)}</td>
    <td class="mono" style="color:#ef4444;font-weight:600">-${money(r.montant)}</td>
    <td><button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ce retour ?',()=>{db.retours.splice(${i},1);renderRetours();saveAll();})">Supprimer</button></td>
  </tr>`).join('')||emptyR(9,'Aucun retour enregistré');
}

let _retourTicket=null,_retourLookupTimer=null;
function openRetourModal(){
  _retourTicket=null;['ret-ticket','ret-nom','ret-notes'].forEach(id=>{if(g(id))g(id).value='';});
  if(g('ret-qty'))g('ret-qty').value='1';if(g('ret-montant'))g('ret-montant').value='0';
  if(g('ret-prod'))g('ret-prod').innerHTML='<option value="">Entrez d’abord le numéro du ticket</option>';openM('m-retour');
}
function scheduleRetourTicketLookup(){clearTimeout(_retourLookupTimer);_retourLookupTimer=setTimeout(loadRetourTicket,350);}
async function loadRetourTicket(){
  const ref=gv('ret-ticket').trim();_retourTicket=null;if(!ref)return;
  try{
    const result=await apiCall('GET','/retours/ticket/'+encodeURIComponent(ref));_retourTicket=result.ticket;
    g('ret-nom').value=_retourTicket.client_nom||'Client comptant';
    g('ret-prod').innerHTML=_retourTicket.lignes.map((l,i)=>`<option value="${i}">${esc(l.nom)} — acheté: ${esc(l.quantite)}, retournable: ${esc(l.quantite_disponible)}</option>`).join('');
    g('ret-qty').value='1';updateRetourAmount();toast('Ticket trouvé — informations chargées','green');
  }catch(e){g('ret-prod').innerHTML='<option value="">Ticket introuvable</option>';g('ret-montant').value='0';toast(e.message,'red');}
}
function updateRetourAmount(){
  const line=_retourTicket?.lignes?.[Number(gv('ret-prod'))],qty=Math.max(0,Number(gv('ret-qty'))||0);
  if(!line){g('ret-montant').value='0';return;}
  g('ret-qty').max=line.quantite_disponible;g('ret-montant').value=qty<=line.quantite_disponible?toInput(line.prix_net_unitaire*qty):0;
}
async function saveRetour(){
  const lineIndex=Number(gv('ret-prod')),line=_retourTicket?.lignes?.[lineIndex],qty=parseInt(gv('ret-qty'))||0;
  if(!_retourTicket||!line){toast('Entrez un numéro de ticket valide','red');return;}
  if(qty<1||qty>line.quantite_disponible){toast('Quantité supérieure à la quantité retournable','red');return;}
  const statut=gv('ret-action')||'En attente';
  try{
    const result=await apiCall('POST','/retours',{ticket_ref:_retourTicket.numero,ligne_index:lineIndex,quantite:qty,statut,motif:gv('ret-motif'),notes:gv('ret-notes')});
    if(result.version!==undefined)STATE_VERSION=Number(result.version)||STATE_VERSION;
    db=mergeServerState(result.state);renderRetours();closeM('m-retour');toast('Retour enregistré — '+money(result.retour.montant),'green');
  }catch(e){toast(e.message,'red');}
}

/* ════════════════════════════════════════════
   COMMANDES FOURNISSEURS
════════════════════════════════════════════ */
if(!db.commandes) db.commandes = [
  {id:'CMD001',num:'CMD-2026-001',fourn:'Diallo & Fils SARL',date:'2026-05-10',livraison:'2026-05-20',statut:'Reçue',montant:450000,notes:'',lignes:[{d:'Riz parfumé 25kg',q:30,pu:12000,t:360000},{d:'Huile végétale 5L',q:20,pu:4500,t:90000}]},
  {id:'CMD002',num:'CMD-2026-002',fourn:'Import-Export Nguema',date:'2026-05-08',livraison:'2026-05-25',statut:'Confirmée',montant:280000,notes:'Livraison urgente',lignes:[]},
];

function popFourn(id){const s=g(id);if(!s)return;const empty=document.createElement('option');empty.value='';empty.textContent='— Sélectionner —';s.replaceChildren(empty,...db.fournisseurs.map(f=>{const option=document.createElement('option');option.textContent=f.nom;return option;}));}
function switchFournTab(tab){
  ['liste'].forEach(t=>{
    const btn=g('ftab-'+t),cont=g('ftab-content-'+t);
    if(btn)btn.classList.toggle('on',t===tab);
    if(cont)cont.style.display=t===tab?'':'none';
  });
  if(tab==='liste')renderFourn();
}
function renderCommandes(){
  const tbody=g('t-ach-commandes');if(!tbody)return;
  tbody.innerHTML=db.commandes.map((c,i)=>`<tr>
    <td class="bold mono">${esc(c.num)}</td>
    <td>${esc(c.fourn)}</td>
    <td class="mono">${esc(fmtDate(c.date))}</td>
    <td class="mono">${esc(fmtDate(c.livraison)||'—')}</td>
    <td><span class="badge ${c.statut==='Reçue'?'b-green':c.statut==='Confirmée'?'b-blue':c.statut==='Envoyée'?'b-amber':c.statut==='Annulée'?'b-red':'b-gray'}">${c.statut}</span></td>
    <td class="mono" style="font-weight:600">${money(c.montant)}</td>
    <td><div style="display:flex;gap:5px">
      <button class="btn btn-outline btn-xs" onclick="previewCommande(${i})">${icon('eye')} Voir</button>
      ${c.statut!=='Reçue'&&c.statut!=='Annulée'?`<button class="btn btn-success btn-xs" onclick="openReceptionAchat(${i})">✓ Réceptionner</button>`:''}
      ${c.statut!=='Reçue'?`<button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ?',()=>{db.commandes.splice(${i},1);renderAchats();saveAll();})">×</button>`:''}
    </div></td>
  </tr>`).join('')||emptyR(7,'Aucune commande');
}
function saveCommande(statut){
  const fourn=gv('cmd-fourn');if(!fourn){toast('Fournisseur requis','red');return;}
  const ligs=getLignes('cmd-lignes','cmd-tot');const montant=ligs.reduce((a,l)=>a+l.t,0);
  const num='CMD-'+appNow().getFullYear()+'-'+String(db.commandes.length+1).padStart(3,'0');
  db.commandes.unshift({id:'CMD'+uid(),num,fourn,date:gv('cmd-date')||today(),livraison:gv('cmd-livraison'),statut,montant,notes:gv('cmd-notes'),lignes:ligs});
  // Met à jour la date de dernière commande du fournisseur
  const f=db.fournisseurs.find(x=>x.nom===fourn);if(f)f.derniere=today();
  renderCommandes();closeM('m-commande');clearLignes('cmd-lignes','cmd-tot');saveAll();
  toast(`Commande ${statut.toLowerCase()} — ${money(montant)}`,'green');
}
function recevoirCommande(i){
  openReceptionAchat(i);
}
function openPurchaseOrder(){
  ensureSaleProductOptions();popFourn('cmd-fourn');setDates();const date=g('cmd-date');if(date)date.value=today();openM('m-commande');
}
function switchAchatTab(tab){
  ['commandes','factures','mouvements'].forEach(name=>{
    g('achat-tab-'+name)?.classList.toggle('on',name===tab);
    const content=g('achat-content-'+name);if(content)content.style.display=name===tab?'':'none';
  });
  if(tab==='commandes')renderCommandes();else if(tab==='factures')renderFacturesAchats();else renderProductMovements();
}
function renderAchats(){
  db.achats=db.achats||[];db.commandes=db.commandes||[];
  const total=db.achats.reduce((sum,a)=>sum+Number(a.total||0),0);
  const paid=db.achats.reduce((sum,a)=>sum+Number(a.paye||0),0);
  sg('ach-total',money(total));sg('ach-paye',money(paid));sg('ach-dette',money(Math.max(0,total-paid)));
  sg('ach-attente',String(db.commandes.filter(c=>!['Reçue','Annulée'].includes(c.statut)).length));
  renderCommandes();renderFacturesAchats();
}
function renderFacturesAchats(){
  const tbody=g('t-ach-factures');if(!tbody)return;
  tbody.innerHTML=(db.achats||[]).map((a,i)=>{
    const due=Math.max(0,Number(a.total)-Number(a.paye));
    const status=due<=0?'Payée':Number(a.paye)>0?'Partiellement payée':'À payer';
    return `<tr><td class="mono bold">${esc(a.facture)}</td><td>${esc(a.fourn)}</td><td class="mono">${esc(fmtDate(a.date))}</td><td class="mono">${money(a.total)}</td><td class="mono green">${money(a.paye)}</td><td class="mono" style="color:${due?'#ef4444':'#16a34a'};font-weight:700">${money(due)}</td><td><span class="badge ${due<=0?'b-green':a.paye>0?'b-amber':'b-red'}">${status}</span></td><td>${due>0?`<button class="btn btn-green btn-xs" onclick="openPaiementAchat(${i})">Payer</button>`:'—'}</td></tr>`;
  }).join('')||emptyR(8,'Aucune facture fournisseur réceptionnée');
}
function openReceptionAchat(index){
  const c=db.commandes[index];if(!c||c.statut==='Reçue')return;
  if(!(c.lignes||[]).length){toast('Ajoutez au moins un article à la commande','red');return;}
  g('rec-cmd-index').value=index;g('rec-date').value=today();g('rec-facture').value='FAC-'+c.num;
  g('rec-frais').value='0';g('rec-paye').value='0';
  g('recap-reception').innerHTML=`<span>${icon('package')}</span><span><strong>${esc(c.num)}</strong> · ${esc(c.fourn)}<br>${c.lignes.length} article(s) · ${money(c.montant)}</span>`;
  updateReceptionTotal();openM('m-reception-achat');
}
function updateReceptionTotal(){
  const c=db.commandes[Number(gv('rec-cmd-index'))];if(!c)return;
  const total=Number(c.montant||0)+(Number(gv('rec-frais'))||0),paid=Number(gv('rec-paye'))||0,due=Math.max(0,total-paid);
  g('rec-paye').max=toInput(total);g('rec-solde').innerHTML=`<span>ℹ</span><span>Total comptabilisé : <strong>${money(total)}</strong> · Dette créée : <strong>${money(due)}</strong></span>`;
}
function addPurchaseJournal(date,lib,piece,compte,type,montant){
  if(montant<=0)return;db.journal=db.journal||[];db.journal.unshift({id:'J'+uid(),date,lib,piece,compte,type,montant});
}
function confirmReceptionAchat(){
  const index=Number(gv('rec-cmd-index')),c=db.commandes[index];if(!c||c.statut==='Reçue')return;
  const facture=gv('rec-facture').trim(),date=gv('rec-date')||today(),fees=Math.max(0,Number(gv('rec-frais'))||0);
  const total=Number(c.montant||0)+fees,paid=Math.max(0,Number(gv('rec-paye'))||0);
  if(!facture){toast('Numéro de facture requis','red');return;}if(paid>total){toast('Le paiement dépasse le total de la facture','red');return;}
  if((db.achats||[]).some(a=>a.facture===facture)){toast('Cette facture fournisseur existe déjà','red');return;}
  c.statut='Reçue';c.reception=date;c.facture=facture;
  (c.lignes||[]).forEach(line=>{const p=db.produits.find(x=>x.id===line.productId||x.nom===line.d);if(p){const oldQty=Number(p.stk||0),inQty=Number(line.q||0),oldCost=Number(p.pa||0),inCost=Number(line.pu||0);p.pa=(oldQty+inQty)>0?roundMoney((oldQty*oldCost+inQty*inCost)/(oldQty+inQty)):inCost;p.stk=oldQty+inQty;}});
  db.achats=db.achats||[];db.achats.unshift({id:'ACH'+uid(),commandeId:c.id,commande:c.num,facture,fourn:c.fourn,date,total,paye:paid,mode:gv('rec-mode'),frais:fees,paiements:paid?[{id:'PAY'+uid(),date,montant:paid,mode:gv('rec-mode')}]:[]});
  db.depenses.unshift({id:'D'+uid(),date,lib:'Achat de stock — '+facture,cat:'Achat de stock',montant:total,mode:paid>=total?gv('rec-mode'):'Crédit fournisseur'});
  if(paid>0)db.mouvements.unshift({id:'MV'+uid(),date,lib:'Paiement fournisseur '+facture+' — '+c.fourn,type:'out',montant:paid,mode:gv('rec-mode')});
  addPurchaseJournal(date,'Achat de stock '+facture,facture,'60','debit',total);
  addPurchaseJournal(date,'Paiement fournisseur '+facture,facture,'57','credit',paid);
  addPurchaseJournal(date,'Dette fournisseur '+facture,facture,'40','credit',total-paid);
  closeM('m-reception-achat');renderAchats();renderStock();renderTreso();renderComptabilite();saveAll();confetti();
  toast('Réception enregistrée : stock, finance et comptabilité actualisés','green');
}
function openPaiementAchat(index){
  const a=db.achats[index];if(!a)return;const due=Math.max(0,Number(a.total)-Number(a.paye));if(due<=0)return;
  g('pay-ach-index').value=index;g('pay-ach-montant').value=toInput(due);g('pay-ach-montant').max=toInput(due);g('pay-ach-date').value=today();
  g('pay-ach-recap').innerHTML=`<span>${icon('card')}</span><span>${esc(a.facture)} · ${esc(a.fourn)}<br>Reste dû : <strong>${money(due)}</strong></span>`;openM('m-paiement-achat');
}
function savePaiementAchat(){
  const index=Number(gv('pay-ach-index')),a=db.achats[index];if(!a)return;
  const due=Math.max(0,Number(a.total)-Number(a.paye)),amount=capTo(Number(gv('pay-ach-montant'))||0,due),date=gv('pay-ach-date')||today(),mode=gv('pay-ach-mode');
  if(amount<=0||amount>due){toast('Montant invalide ou supérieur à la dette','red');return;}
  a.paye=Number(a.paye||0)+amount;a.paiements=a.paiements||[];a.paiements.unshift({id:'PAY'+uid(),date,montant:amount,mode});
  db.mouvements.unshift({id:'MV'+uid(),date,lib:'Règlement fournisseur '+a.facture+' — '+a.fourn,type:'out',montant:amount,mode});
  addPurchaseJournal(date,'Règlement dette '+a.facture,a.facture,'40','debit',amount);addPurchaseJournal(date,'Sortie trésorerie '+a.facture,a.facture,'57','credit',amount);
  closeM('m-paiement-achat');renderAchats();renderTreso();renderComptabilite();saveAll();toast('Paiement fournisseur enregistré','green');
}
function previewCommande(i){
  const c=db.commandes[i];
  const rows=c.lignes.map(l=>`<tr><td>${esc(l.d)}</td><td style="text-align:center">${l.q}</td><td style="text-align:right">${amt(l.pu)}</td><td style="text-align:right">${amt(l.t)}</td></tr>`).join('')||'<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:10px">Pas de détail</td></tr>';
  g('inv-content').innerHTML=`<div class="inv-preview" id="printable-inv">
    <div class="inv-hdr">
      <div><div class="inv-co">${esc(db.settings.nom)}</div><div style="color:#64748b;font-size:12px">${esc(db.settings.adresse)}</div><div style="color:#64748b;font-size:12px">${esc(db.settings.tel)}</div></div>
      <div style="text-align:right"><div style="font-size:11px;color:#64748b;margin-bottom:4px">BON DE COMMANDE FOURNISSEUR</div><div class="inv-num-big">${c.num}</div><span class="inv-badge ${c.statut==='Reçue'?'inv-paid':'inv-pend'}">${c.statut}</span><div style="font-size:12px;color:#64748b;margin-top:6px">Date: ${esc(fmtDate(c.date))}</div><div style="font-size:12px;color:#64748b">Livraison prévue: ${esc(fmtDate(c.livraison)||'—')}</div></div>
    </div>
    <div style="background:#f8fafc;border-radius:8px;padding:12px 14px;margin-bottom:14px"><div style="font-size:11px;color:#9ca3af;margin-bottom:2px">FOURNISSEUR</div><div style="font-size:15px;font-weight:700">${esc(c.fourn)}</div></div>
    <table class="inv-table"><thead><tr><th>Désignation</th><th style="text-align:center">Qté</th><th style="text-align:right">Prix unit.</th><th style="text-align:right">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="inv-total-bar" style="margin-top:14px"><span>TOTAL COMMANDE</span><span>${money(c.montant)}</span></div>
    ${c.notes?`<div style="margin-top:12px;font-size:12px;color:#64748b"><strong>Notes :</strong> ${c.notes}</div>`:''}
  </div>`;
  openM('m-inv');
}

/* ════════════════════════════════════════════
   COMPTABILITÉ / JOURNAL
════════════════════════════════════════════ */
if(!db.journal) db.journal = [];

function renderComptabilite(){
  // L'onglet Journal est affiché par défaut
  const jcont=g('ctab-content-journal');
  if(jcont&&jcont.style.display==='none'){
    switchComptaTab('journal');
    return;
  }
  const ca=db.factures.filter(f=>f.statut==='Payée').reduce((a,f)=>a+f.montant,0);
  const charges=db.depenses.reduce((a,d)=>a+d.montant,0)+db.employes.reduce((a,e)=>a+e.salaire,0);
  const tva=Math.round(ca*0.18/1.18);
  const net=ca-charges;
  sg('cpt-ca',money(ca));sg('cpt-charges',money(charges));
  sg('cpt-net',money(net));const nel=g('cpt-net');if(nel)nel.style.color=net>=0?'#16a34a':'#ef4444';
  sg('cpt-tva',money(tva));
  // Comptes
  sg('cpt-70',money(ca));
  const achats=db.depenses.filter(d=>d.cat==='Achat de stock').reduce((a,d)=>a+d.montant,0);
  sg('cpt-60',money(achats));
  const loyer=db.depenses.filter(d=>d.cat==='Loyer').reduce((a,d)=>a+d.montant,0);
  sg('cpt-62',money(loyer));
  const sal=db.employes.reduce((a,e)=>a+e.salaire,0);
  sg('cpt-64',money(sal));
  sg('cpt-44c',money(tva));sg('cpt-44d',money(Math.round(achats*0.18/1.18)));
  sg('cpt-resultat',money(net));g('cpt-resultat')?.classList.toggle('amount-neg',net<0);
  // Bilan
  const treso=db.mouvements.filter(m=>m.type==='in').reduce((a,m)=>a+m.montant,0)-db.mouvements.filter(m=>m.type==='out').reduce((a,m)=>a+m.montant,0);
  const stk=db.produits.reduce((a,p)=>a+p.stk*p.pa,0);
  const creances=db.clients.reduce((sum,c)=>sum+Number(c.solde||0),0);
  const actif=treso+stk+creances;
  sg('bilan-tresorerie',money(treso));sg('bilan-stock',money(stk));sg('bilan-creances',money(creances));sg('bilan-actif-total',money(actif));
  const debts=(db.achats||[]).reduce((sum,a)=>sum+Math.max(0,Number(a.total||0)-Number(a.paye||0)),0);
  sg('bilan-resultat',money(net));sg('bilan-dettes',money(debts));sg('bilan-tva-p',money(tva));sg('bilan-passif-total','À rapprocher');
  // Journal
  const allEcr=buildAllEcritures();
  g('t-journal').innerHTML=allEcr.slice(0,15).map((e,i)=>`<tr>
    <td class="mono">${esc(fmtDate(e.date))}</td><td class="bold">${esc(e.lib)}</td>
    <td><span class="badge b-gray">${esc(e.compte)}</span></td>
    <td class="mono" style="color:${e.type==='debit'?'#ef4444':'#64748b'}">${e.type==='debit'?money(e.montant):'—'}</td>
    <td class="mono" style="color:${e.type==='credit'?'#16a34a':'#64748b'}">${e.type==='credit'?money(e.montant):'—'}</td>
  </tr>`).join('')||emptyR(5,'Aucune écriture');
}

function saveEcriture(){
  const lib=gv('ecr-lib').trim(),mont=parseFloat(gv('ecr-montant'))||0;
  if(!lib||!Number.isFinite(mont)||mont<=0){toast('Libellé et montant positif requis','red');return;}
  db.journal.unshift({id:'ECR'+uid(),date:gv('ecr-date')||today(),lib,piece:gv('ecr-piece'),compte:gv('ecr-compte'),type:gv('ecr-type'),montant:mont});
  renderComptabilite();closeM('m-ecriture');saveAll();toast('Écriture enregistrée','green');
  ['ecr-lib','ecr-piece','ecr-montant'].forEach(id=>{const e=g(id);if(e)e.value='';});
}

/* ════════════════════════════════════════════
   FOURNISSEURS — updated renderFourn
════════════════════════════════════════════ */
// Remplace renderFourn pour inclure le total des achats
function renderFourn(){
  g('t-fourn').innerHTML=db.fournisseurs.map((f,i)=>{
    const totalAchats=db.commandes.filter(c=>c.fourn===f.nom&&c.statut==='Reçue').reduce((a,c)=>a+c.montant,0);
    return `<tr>
      <td class="bold">${esc(f.nom)}</td>
      <td class="mono">${esc(f.tel)}</td>
      <td><span class="badge b-gray">${esc(f.cat)}</span></td>
      <td class="mono">${esc(fmtDate(f.derniere))}</td>
      <td class="mono" style="color:#16a34a">${totalAchats>0?money(totalAchats):'—'}</td>
      <td><div style="display:flex;gap:5px">
        <button class="btn btn-green btn-xs" onclick="openM('m-commande');popFourn('cmd-fourn');setTimeout(()=>{const s=g('cmd-fourn');if(s){for(let o of s.options){if(o.text==='${f.nom}'){s.value=o.value;break;}}}},50)">Commander</button>
        <button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ?',()=>{db.fournisseurs.splice(${i},1);renderFourn();saveAll();})">×</button>
      </div></td>
    </tr>`;
  }).join('')||emptyR(6,'Aucun fournisseur');
}

/* Initialisation visuelle indépendante de la navigation. */
document.addEventListener('DOMContentLoaded', ()=>{
  applyTheme();
});

// Navigation unifiée : conserve les modules existants derrière une seule entrée.
function switchUnified(page,parent){
  nav(page,null);
  document.querySelectorAll('.sb-item').forEach(n=>n.classList.remove('on'));
  const item=document.querySelector('.sb-item[data-p="'+parent+'"]');
  if(item)item.classList.add('on');
  sg('pg-title',parent==='rapports'?'Rapports':'Trésorerie');
}

function navAdmin(section,el){
  nav('parametres',el);
  if(section!=='utilisateurs')return;
  sg('pg-title','Utilisateurs');
  setTimeout(()=>{
    const title=[...document.querySelectorAll('#page-parametres .card-title')]
      .find(e=>e.textContent.includes('Gestion des utilisateurs'));
    if(title)title.closest('.card').scrollIntoView({behavior:'smooth',block:'start'});
  },50);
}

/* ════════════════════════════════════════════
   RAPPORT — extend genReport for journal
════════════════════════════════════════════ */
const _origGenReport = genReport;
window.genReport = function(type){
  if(type==='journal'){
    const csv=tr('Date,Libellé,Compte,Débit,Crédit')+'\n'+db.journal.map(e=>`"${e.date}","${e.lib}","${e.compte}",${e.type==='debit'?toInput(e.montant):0},${e.type==='credit'?toInput(e.montant):0}`).join('\n');
    const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='kinta-journal-'+today()+'.csv';a.click();
    toast('Journal exporté','green');return;
  }
  _origGenReport(type);
};

/* ════════════════════════════════════════════
   INIT APP — patch to init new data + dark
════════════════════════════════════════════ */
const _origInitApp = initApp;
window.initApp = async function(){
  await _origInitApp();
  // Crée les nouveaux tableaux de données
  if(!db.retours)db.retours=[];
  if(!db.commandes)db.commandes=[];
  if(!db.journal)db.journal=[];
  // Apply dark mode
  applyTheme();
  checkRecurrentes();
  // Renseigne la date dans les nouvelles fenêtres
  const rd=g('ret-date');if(rd)rd.value=today();
  const cd=g('cmd-date');if(cd)cd.value=today();
  const ed=g('ecr-date');if(ed)ed.value=today();
};


/* ════════════════════════════════════════════
   PAGINATION UNIVERSELLE
════════════════════════════════════════════ */
const PAGE_SIZE = 15;
let currentPage = {};

function paginate(tbodyId, allRows, page) {
  const total = allRows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  page = Math.max(1, Math.min(page, pages));
  currentPage[tbodyId] = page;
  const start = (page-1)*PAGE_SIZE;
  const visible = allRows.slice(start, start+PAGE_SIZE);
  const tbody = g(tbodyId);
  if(!tbody) return;
  tbody.innerHTML = visible.join('');
  // Render pagination bar
  const wrap = g(tbodyId+'-pager');
  if(!wrap) return;
  if(total <= PAGE_SIZE){ wrap.innerHTML=''; return; }
  let btns = '';
  const prev = page>1 ? `<button class="pg-btn" onclick="goPage('${tbodyId}',${page-1})">‹ Préc.</button>` : `<button class="pg-btn" disabled>‹ Préc.</button>`;
  const next = page<pages ? `<button class="pg-btn" onclick="goPage('${tbodyId}',${page+1})">Suiv. ›</button>` : `<button class="pg-btn" disabled>Suiv. ›</button>`;
  for(let p=1;p<=pages;p++){
    if(p===1||p===pages||Math.abs(p-page)<=1){
      btns+=`<button class="pg-btn${p===page?' pg-on':''}" onclick="goPage('${tbodyId}',${p})">${p}</button>`;
    } else if(Math.abs(p-page)===2){
      btns+='<span style="color:#94a3b8;padding:0 4px">…</span>';
    }
  }
  wrap.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0 0;border-top:1px solid #f1f5f9">
    <div style="font-size:12px;color:#64748b">Affichage ${start+1}–${Math.min(start+PAGE_SIZE,total)} sur ${total}</div>
    <div style="display:flex;align-items:center;gap:4px">${prev}${btns}${next}</div>
  </div>`;
}

function goPage(tbodyId, page) {
  // Réaffiche la page : retrouve la fonction de rendu de ce tableau
  const renderMap = {
    't-ventes': renderVentes,'t-prods': renderProds,'t-stock': renderStock,
    't-cli': renderCli,'t-treso': renderTreso,'t-dep': renderDep,
    't-emp': renderEmp,'t-fourn': renderFourn,'t-retours': renderRetours,
    't-ach-commandes': renderCommandes,'t-ach-factures': renderFacturesAchats,'t-journal': renderComptabilite,
  };
  currentPage[tbodyId] = page;
  if(renderMap[tbodyId]) renderMap[tbodyId]();
}

// Helper: build paginated tbody + pager wrapper
function renderPaginatedTable(tbodyId, rowsHtml, emptyMsg='Aucun élément', cols=5) {
  const tbody = g(tbodyId);
  const pager = g(tbodyId+'-pager');
  if(!tbody) return;
  if(rowsHtml.length===0){
    tbody.innerHTML = emptyR(cols, emptyMsg);
    if(pager) pager.innerHTML='';
    return;
  }
  const page = currentPage[tbodyId]||1;
  paginate(tbodyId, rowsHtml, page);
}


/* ════════════════════════════════════════════
   TRI COLONNES
════════════════════════════════════════════ */
let sortState = {}; // {tbodyId: {col, asc}}

function sortTable(tbodyId, col) {
  const prev = sortState[tbodyId] || {};
  const asc = prev.col === col ? !prev.asc : true;
  sortState[tbodyId] = {col, asc};
  // Met à jour les flèches d'en-tête
  const tbl = g(tbodyId)?.closest('table');
  if(tbl) tbl.querySelectorAll('th').forEach((th,i)=>{
    th.querySelector('.sort-arrow')?.remove();
    if(i===col){
      const sp=document.createElement('span');
      sp.className='sort-arrow';
      sp.style.cssText='margin-left:4px;font-size:10px;color:#16a34a';
      sp.textContent=asc?'▲':'▼';
      th.appendChild(sp);
    }
  });
  // Sort rows
  const rows = Array.from(g(tbodyId)?.querySelectorAll('tr')||[]);
  rows.sort((a,b)=>{
    const A=(a.cells[col]?.textContent||'').trim().replace(/[\s,]/g,'');
    const B=(b.cells[col]?.textContent||'').trim().replace(/[\s,]/g,'');
    const nA=parseFloat(A), nB=parseFloat(B);
    if(!isNaN(nA)&&!isNaN(nB)) return asc?nA-nB:nB-nA;
    return asc?A.localeCompare(B,'fr'):B.localeCompare(A,'fr');
  });
  const tbody=g(tbodyId);
  if(tbody) rows.forEach(r=>tbody.appendChild(r));
}

// Rend les en-têtes de tableau triables — à appeler après chaque rendu
function makeSortable(tbodyId) {
  const tbody = g(tbodyId);
  if(!tbody) return;
  const ths = tbody.closest('table')?.querySelectorAll('thead th');
  if(!ths) return;
  ths.forEach((th,i)=>{
    th.style.cursor='pointer';
    th.onclick = ()=>sortTable(tbodyId, i);
  });
}


/* ════════════════════════════════════════════
   HISTORIQUE CLIENT
════════════════════════════════════════════ */
function showClientHistory(i){
  const cli=db.clients[i];
  sg('cli-hist-title','Historique — '+cli.nom);
  const facs=db.factures.filter(f=>f.client===cli.nom);
  const payments=(db.reglements_clients||[]).filter(r=>r.clientId===cli.id);
  const total=facs.reduce((a,f)=>a+f.montant,0);
  const paid=facs.filter(f=>f.statut==='Payée');
  g('cli-hist-kpis').innerHTML=`
    <div class="km"><div class="km-label">Total achats</div><div class="km-val" style="color:#16a34a">${money(total)}</div></div>
    <div class="km"><div class="km-label">Factures payées</div><div class="km-val">${paid.length}/${facs.length}</div></div>
    <div class="km"><div class="km-label">Solde dû</div><div class="km-val" style="color:${cli.solde>0?'#ef4444':'#16a34a'}">${money(cli.solde)}</div></div>
  `;
  const rows=[
    ...facs.map(f=>({date:f.date,html:`<tr>
      <td class="mono">${esc(fmtDate(f.date))}</td>
      <td class="bold mono">${esc(f.num)}</td>
      <td class="mono" style="font-weight:600">${money(f.montant)}</td>
      <td>${esc(f.mode||'—')}</td>
      <td><span class="badge ${f.statut==='Payée'?'b-green':f.statut==='Annulée'?'b-red':'b-amber'}">${esc(f.statut)}</span></td>
    </tr>`})),
    ...payments.map(r=>({date:r.date,html:`<tr><td class="mono">${esc(fmtDate(r.date))}</td><td class="bold mono">${esc(r.ref)}</td><td class="mono" style="font-weight:600;color:#16a34a">${money(r.montant)}</td><td>${esc(r.mode)}</td><td><span class="badge b-green">Règlement</span></td></tr>`}))
  ].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  g('t-cli-hist').innerHTML=rows.map(r=>r.html).join('')||`<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:20px">Aucune opération pour ce client</td></tr>`;
  openM('m-cli-hist');
}


/* ════════════════════════════════════════════
   HISTORIQUE MOUVEMENTS PRODUIT
════════════════════════════════════════════ */
function showProdHistory(i){
  const p=db.produits[i];
  sg('prod-hist-title','Mouvements — '+p.nom);
  // Build movements from factures (sorties) + commandes reçues (entrées)
  const sorties=[];
  db.factures.filter(f=>f.statut==='Payée').forEach(f=>{
    (f.lignes||[]).forEach(l=>{
      if(l.d===p.nom||l.desc===p.nom){
        sorties.push({date:f.date,type:'Sortie',qty:-(l.q||l.qte||0),ref:f.num,color:'#ef4444'});
      }
    });
  });
  const entrees=[];
  (db.commandes||[]).filter(cmd=>cmd.statut==='Reçue').forEach(cmd=>{
    (cmd.lignes||[]).forEach(l=>{
      if(l.d===p.nom){
        entrees.push({date:cmd.date,type:'Entrée',qty:+(l.q||0),ref:cmd.num,color:'#16a34a'});
      }
    });
  });
  const all=[...entrees,...sorties].sort((a,b)=>b.date.localeCompare(a.date));
  const totalE=entrees.reduce((a,m)=>a+m.qty,0);
  const totalS=Math.abs(sorties.reduce((a,m)=>a+m.qty,0));
  g('prod-hist-kpis').innerHTML=`
    <div class="km"><div class="km-label">Stock actuel</div><div class="km-val" style="color:${p.stk===0?'#ef4444':p.stk<=p.min?'#f59e0b':'#16a34a'}">${p.stk}</div></div>
    <div class="km"><div class="km-label">Stock minimum</div><div class="km-val">${p.min}</div></div>
    <div class="km"><div class="km-label">Total entrées</div><div class="km-val" style="color:#16a34a">+${totalE}</div></div>
    <div class="km"><div class="km-label">Total sorties</div><div class="km-val" style="color:#ef4444">-${totalS}</div></div>
  `;
  let runningStock=p.stk;
  g('t-prod-hist').innerHTML=all.length
    ?all.map(m=>{const stk=runningStock;runningStock-=m.qty;return`<tr>
      <td class="mono">${esc(fmtDate(m.date))}</td>
      <td><span class="badge ${m.type==='Entrée'?'b-green':'b-red'}">${m.type}</span></td>
      <td style="font-weight:700;color:${m.color}">${m.qty>0?'+':''}${m.qty}</td>
      <td class="mono" style="font-size:11px;color:#64748b">${esc(m.ref)}</td>
      <td class="mono">${stk}</td>
    </tr>`;}).join('')
    :`<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:20px">Aucun mouvement enregistré</td></tr>`;
  openM('m-prod-hist');
}


/* ════════════════════════════════════════════
   IMPORT CSV PRODUITS
════════════════════════════════════════════ */
let _csvParsed = [];

function downloadCSVTemplate(){
  const csv='nom,reference,categorie,stock,stock_min,prix_achat,prix_vente\nRiz parfumé 25kg,RIZ-001,Alimentation,100,20,12000,15000\nHuile végétale 5L,HUI-002,Alimentation,50,20,4500,5500';
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='modele-produits-kinta.csv';a.click();
  toast('Modèle téléchargé','green');
}

function previewCSV(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=(e)=>{
    const lines=e.target.result.split('\n').map(l=>l.trim()).filter(Boolean);
    if(lines.length<2){toast('Fichier CSV vide ou invalide','red');return;}
    const headers=lines[0].split(',').map(h=>h.trim().replace(/"/g,''));
    _csvParsed=[];
    for(let i=1;i<lines.length;i++){
      const vals=lines[i].split(',').map(v=>v.trim().replace(/"/g,''));
      if(vals.length<3)continue;
      _csvParsed.push({
        nom:vals[0]||'',ref:vals[1]||'REF-'+uid(),cat:categoryKey(vals[2])||'Autre',
        stk:parseInt(vals[3])||0,min:parseInt(vals[4])||10,
        pa:toBase(parseFloat(vals[5])||0),pv:toBase(parseFloat(vals[6])||0),bc:'',scat:'',lot:'',exp:''
      });
    }
    sg('csv-count',String(_csvParsed.length));
    const prevTable=g('csv-prev-table');
    if(prevTable){
      const head='<tr style="background:#f8fafc">'+['Nom','Réf','Catégorie','Stock','Min','Achat','Vente'].map(h=>`<th style="padding:6px 8px;border-bottom:1px solid #e2e8f0;font-size:11px;color:#64748b">${h}</th>`).join('')+'</tr>';
      const rows=_csvParsed.slice(0,10).map(p=>`<tr><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px">${p.nom}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px">${p.ref}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px">${p.cat}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:right">${p.stk}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:right">${p.min}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:right">${amt(p.pa)}</td><td style="padding:5px 8px;border-bottom:1px solid #f1f5f9;font-size:11px;text-align:right">${amt(p.pv)}</td></tr>`).join('');
      prevTable.innerHTML=head+rows+(_csvParsed.length>10?`<tr><td colspan="7" style="padding:5px 8px;font-size:11px;color:#94a3b8;text-align:center">...et ${_csvParsed.length-10} autres</td></tr>`:'');
    }
    g('csv-preview').style.display='block';
    const btn=g('csv-import-btn');if(btn)btn.disabled=_csvParsed.length===0;
  };
  reader.readAsText(file,'UTF-8');
}

function importCSV(){
  if(!_csvParsed.length){toast('Aucun produit à importer','red');return;}
  let added=0,updated=0;
  _csvParsed.forEach(p=>{
    const existing=db.produits.find(x=>x.ref===p.ref||x.nom===p.nom);
    if(existing){Object.assign(existing,p);updated++;}
    else{db.produits.push({id:'P'+uid(),...p});added++;}
  });
  renderProds();renderStock();buildCats();buildPOS();saveAll();
  closeM('m-import-csv');_csvParsed=[];
  const fi=g('csv-file');if(fi)fi.value='';
  g('csv-preview').style.display='none';
  const btn=g('csv-import-btn');if(btn)btn.disabled=true;
  toast(`Import réussi : ${added} ajouté(s), ${updated} mis à jour`,'green');
}


/* ════════════════════════════════════════════
   COMPTABILITÉ — ONGLETS + BALANCE + GRAND LIVRE + TVA
════════════════════════════════════════════ */
function switchComptaTab(tab){
  ['journal','balance','grandlivre','tva','bilan'].forEach(t=>{
    const btn=g('ctab-'+t),cont=g('ctab-content-'+t);
    if(btn)btn.classList.toggle('on',t===tab);
    if(cont)cont.style.display=t===tab?'':'none';
  });
  if(tab==='balance')renderBalance();
  else if(tab==='grandlivre')renderGrandLivre();
  else if(tab==='tva')renderTVA();
  else if(tab==='bilan')renderComptabilite();
  else renderComptabilite();
}

function buildAllEcritures(){
  const ecr=[];
  // Ventes
  db.factures.filter(f=>['Payée','À crédit'].includes(f.statut)).forEach(f=>{
    const rate=Number(f.tva??db.settings.tva??18)/100;
    const tva=Math.round(f.montant*rate/(1+rate));
    const account=f.mode==='Crédit'?'41':f.mode?.includes('Mobile')?'58':/banque|virement|carte/i.test(f.mode||'')?'52':'57';
    ecr.push({date:f.date,lib:f.num+' — '+f.client,compte:'70',intitule:'Ventes',type:'credit',montant:f.montant-tva});
    ecr.push({date:f.date,lib:f.num+' — encaissement ou créance',compte:account,type:'debit',montant:f.montant});
    ecr.push({date:f.date,lib:'TVA — '+f.num,compte:'44c',intitule:'TVA collectée',type:'credit',montant:tva});
  });
  // Achats
  db.depenses.forEach(d=>{
    if(d.cat==='Achat de stock'&&(db.achats||[]).some(a=>d.lib==='Achat de stock — '+a.facture))return;
    const cpt=d.cat==='Achat de stock'?'60':d.cat==='Loyer'?'62':d.cat==='Transport'?'63':d.cat==='Salaires'?'64':'61';
    ecr.push({date:d.date,lib:d.lib,compte:cpt,intitule:d.cat,type:'debit',montant:d.montant});
    ecr.push({date:d.date,lib:d.lib+' — caisse',compte:'57',intitule:'Caisse',type:'credit',montant:d.montant});
  });
  // Salaries are recorded when a payroll expense or journal entry is posted.
  // Manual entries
  (db.journal||[]).forEach(e=>ecr.push(e));
  return ecr.sort((a,b)=>b.date.localeCompare(a.date));
}

function renderBalance(){
  const ecr=buildAllEcritures();
  const comptes={
    '57':{intitule:'Caisse'},
    '52':{intitule:'Banque'},
    '70':{intitule:'Ventes de marchandises'},
    '60':{intitule:"Achats de marchandises"},
    '61':{intitule:"Charges d'exploitation"},
    '62':{intitule:'Loyer & charges locatives'},
    '63':{intitule:'Transport & déplacement'},
    '64':{intitule:'Charges de personnel'},
    '43':{intitule:'CNSS patronal'},
    '44c':{intitule:'TVA collectée'},
    '44d':{intitule:'TVA déductible'},
    '40':{intitule:'Dettes fournisseurs'},
    '41':{intitule:'Créances clients'},
  };
  // Somme par compte
  Object.keys(comptes).forEach(k=>{comptes[k].debit=0;comptes[k].credit=0;});
  ecr.forEach(e=>{
    const cpt=comptes[e.compte];
    if(!cpt){comptes[e.compte]={intitule:e.compte,debit:0,credit:0};}
    if(e.type==='debit')comptes[e.compte].debit+=e.montant;
    else comptes[e.compte].credit+=e.montant;
  });
  const rows=Object.entries(comptes).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>{
    const sd=Math.max(0,v.debit-v.credit);
    const sc=Math.max(0,v.credit-v.debit);
    return `<tr>
      <td><span class="badge b-gray">${k}</span></td>
      <td class="bold">${v.intitule}</td>
      <td class="mono">${v.debit>0?money(v.debit):'—'}</td>
      <td class="mono">${v.credit>0?money(v.credit):'—'}</td>
      <td class="mono" style="color:#ef4444">${sd>0?money(sd):'—'}</td>
      <td class="mono" style="color:#16a34a">${sc>0?money(sc):'—'}</td>
    </tr>`;
  });
  const tbody=g('t-balance');
  if(tbody)tbody.innerHTML=rows.join('')||'<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:20px">Aucune écriture</td></tr>';
}

function renderGrandLivre(){
  const ecr=buildAllEcritures();
  const filter=gv('gl-compte-filter')||'';
  const filtered=filter?ecr.filter(e=>e.compte===filter||e.compte.startsWith(filter)):ecr;
  let cumul=0;
  const rows=filtered.map(e=>{
    cumul+=e.type==='debit'?e.montant:-e.montant;
    return `<tr>
      <td class="mono">${esc(fmtDate(e.date))}</td>
      <td><span class="badge b-gray">${esc(e.compte)}</span></td>
      <td class="bold">${esc(e.lib)}</td>
      <td class="mono" style="color:#ef4444">${e.type==='debit'?money(e.montant):'—'}</td>
      <td class="mono" style="color:#16a34a">${e.type==='credit'?money(e.montant):'—'}</td>
      <td class="mono" style="font-weight:700;color:${cumul>=0?'#16a34a':'#ef4444'}">${money(Math.abs(cumul))} ${cumul>=0?'D':'C'}</td>
    </tr>`;
  });
  const tbody=g('t-grandlivre');
  if(tbody)tbody.innerHTML=rows.join('')||'<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:20px">Aucune écriture pour ce compte</td></tr>';
}

function renderTVA(){
  const ca=db.factures.filter(f=>f.statut==='Payée').reduce((a,f)=>a+f.montant,0);
  const tvaRate=db.settings.tva??18;
  const tvaC=Math.round(ca*tvaRate/100/(1+tvaRate/100));
  const achats=db.depenses.filter(d=>d.cat==='Achat de stock').reduce((a,d)=>a+d.montant,0);
  const tvaD=Math.round(achats*tvaRate/100/(1+tvaRate/100));
  const nette=Math.max(0,tvaC-tvaD);
  sg('tva-collectee',money(tvaC));sg('tva-deductible',money(tvaD));sg('tva-nette',money(nette));
}

/* ════════════════════════════════════════════
   PATCH genReport — Add balance, grandlivre, tva
════════════════════════════════════════════ */
const __origGenReport = genReport;
window.genReport = function(type){
  const s=db.settings, col=s.color||'#16a34a';
  if(type==='balance'){
    const ecr=buildAllEcritures();
    const comptes={};
    ecr.forEach(e=>{
      if(!comptes[e.compte])comptes[e.compte]={intitule:e.intitule||e.compte,debit:0,credit:0};
      if(e.type==='debit')comptes[e.compte].debit+=e.montant;
      else comptes[e.compte].credit+=e.montant;
    });
    const rows=Object.entries(comptes).sort().map(([k,v])=>{
      const sd=Math.max(0,v.debit-v.credit),sc=Math.max(0,v.credit-v.debit);
      return [k,v.intitule,v.debit>0?money(v.debit):'—',v.credit>0?money(v.credit):'—',sd>0?money(sd):'—',sc>0?money(sc):'—'];
    });
    const html=buildExportHeader('Balance des Comptes','OHADA — '+appNow().toLocaleDateString(LOCALE,{month:'long',year:'numeric'}),col)+buildExportTable(['Compte','Intitulé','Débit','Crédit','Solde débiteur','Solde créditeur'],rows,col)+buildExportFooter();
    openExportPDF(html,'kinta-balance-'+today());
    toast('Balance — Ctrl+P pour imprimer/PDF','green');return;
  }
  if(type==='grandlivre'){
    const ecr=buildAllEcritures();
    let cumul=0;
    const rows=ecr.map(e=>{cumul+=e.type==='debit'?e.montant:-e.montant;return[fmtDate(e.date),e.compte,e.lib,e.type==='debit'?money(e.montant):'—',e.type==='credit'?money(e.montant):'—',money(Math.abs(cumul))+' '+(cumul>=0?'D':'C')];});
    const html=buildExportHeader('Grand Livre','Journal général des écritures',col)+buildExportTable(['Date','Compte','Libellé','Débit','Crédit','Solde cumulé'],rows,col)+buildExportFooter();
    openExportPDF(html,'kinta-grand-livre-'+today());
    toast('Grand Livre — Ctrl+P pour imprimer/PDF','green');return;
  }
  if(type==='tva'){
    const ca=db.factures.filter(f=>f.statut==='Payée').reduce((a,f)=>a+f.montant,0);
    const tvaRate=db.settings.tva??18;
    const tvaC=Math.round(ca*tvaRate/100/(1+tvaRate/100));
    const achats=db.depenses.filter(d=>d.cat==='Achat de stock').reduce((a,d)=>a+d.montant,0);
    const tvaD=Math.round(achats*tvaRate/100/(1+tvaRate/100));
    const nette=Math.max(0,tvaC-tvaD);
    const mois=appNow().toLocaleDateString(LOCALE,{month:'long',year:'numeric'});
    const kpis=[{label:'TVA collectée',value:money(tvaC),color:col},{label:'TVA déductible',value:money(tvaD),color:'#3b82f6'},{label:'TVA nette à reverser',value:money(nette),color:'#a855f7'}];
    const rows=[['Base HT ventes',money(Math.round(ca-tvaC)),money(tvaC)],['Base HT achats',money(Math.round(achats-tvaD)),money(tvaD)],['TVA NETTE À REVERSER','',money(nette)]];
    const html=buildExportHeader('Déclaration TVA','Période : '+mois+' · DGI Congo',col)+buildKPICards(kpis,col)+buildExportTable(['Rubrique','Base HT','TVA ('+tvaRate+'%)'],rows,col)+'<div class="ab-amber" style="padding:12px;border-radius:8px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:13px;margin-top:16px">À reverser avant le 15 du mois prochain à la DGI Congo Brazzaville.</div>'+buildExportFooter();
    openExportPDF(html,'kinta-tva-'+today());
    toast('Déclaration TVA — Ctrl+P pour PDF','green');return;
  }
  __origGenReport(type);
};

/* ════════════════════════════════════════════
   PATCH 11 — FICHE DE PAIE PDF
════════════════════════════════════════════ */
function genFichePaie(i){
  const e=db.employes[i];const s=db.settings;const col=s.color||'#16a34a';
  const brut=e.salaire;const cnss=Math.round(brut*0.165);const net=brut-cnss;
  const mois=appNow().toLocaleDateString(LOCALE,{month:'long',year:'numeric'});
  const html=buildExportHeader('Bulletin de Paie','Période : '+mois,col)+`
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin-bottom:20px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div><div style="font-size:11px;color:#94a3b8;margin-bottom:3px">EMPLOYÉ</div><div style="font-size:16px;font-weight:700">${e.prenom} ${e.nom}</div><div style="font-size:13px;color:#64748b">${e.poste}</div><div style="font-size:12px;color:#94a3b8">Embauché le ${esc(fmtDate(e.date))}</div></div>
      <div style="text-align:right"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px">EMPLOYEUR</div><div style="font-size:14px;font-weight:700">${s.nom||'—'}</div><div style="font-size:12px;color:#64748b">${s.adresse||''}</div><div style="font-size:12px;color:#94a3b8">RCCM : ${s.rccm||'—'}</div></div>
    </div>
    `+buildExportTable(['Rubrique','Base','Taux','Montant'],[
    ['Salaire brut de base',money(brut),'—',money(brut)],
    ['CNSS patronal (part employeur)',money(brut),'16,5%','-'+money(cnss)],
    ['','','',''],
    ['NET À PAYER','','',money(net)],
  ],col)+`
    <div style="background:${col};color:#fff;padding:16px;border-radius:10px;display:flex;justify-content:space-between;align-items:center;margin-top:20px">
      <div style="font-size:14px;font-weight:600">Net à payer</div>
      <div style="font-size:24px;font-weight:900">${money(net)}</div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:30px;padding-top:20px;border-top:1px solid #e2e8f0">
      <div><div style="font-size:11px;color:#94a3b8;margin-bottom:40px">Signature employeur</div><div style="border-top:1px solid #374151;font-size:11px;color:#374151;padding-top:5px">${s.nom||'Employeur'}</div></div>
      <div><div style="font-size:11px;color:#94a3b8;margin-bottom:40px">Signature employé</div><div style="border-top:1px solid #374151;font-size:11px;color:#374151;padding-top:5px">${e.prenom} ${e.nom}</div></div>
    </div>`+buildExportFooter();
  openExportPDF(html,'fiche-paie-'+e.nom+'-'+today());
  toast('Bulletin de paie — Ctrl+P pour PDF','green');
}


/* ════════════════════════════════════════════
   GESTION UTILISATEURS DYNAMIQUE
════════════════════════════════════════════ */
function getUsers(){
  return db.settings.users || [];
}
async function loadUsersServer(){
  if(!API_TOKEN||CU?.role!=='admin')return;
  try{const result=await apiCall('GET','/users');db.settings.users=result.users||[];renderUsers();renderSetupGuide();}catch(e){toast(e.message,'amber');}
}
async function deleteRemoteUser(id){
  try{await apiCall('DELETE','/users/'+encodeURIComponent(id));await loadUsersServer();toast('Utilisateur désactivé','amber');}
  catch(e){toast(e.message,'red');}
}
function renderUsers(){
  const users=getUsers();
  const tbody=g('t-users');if(!tbody)return;
  const roleLabels={admin:'Administrateur',caissier:'Caissier',vendeur:'Vendeur',comptable:'Comptable'};
  const roleBadges={admin:'b-blue',caissier:'b-green',vendeur:'b-amber',comptable:'b-purple'};
  tbody.innerHTML=users.map((u,i)=>`<tr>
    <td class="bold">${u.login}</td>
    <td><span class="badge ${roleBadges[u.role]||'b-gray'}">${roleLabels[u.role]||u.role}</span></td>
    <td><span class="badge ${u.role==='admin'?'b-green':'b-amber'}">${u.role==='admin'?'Complet':'Limité'}</span></td>
    <td><div style="display:flex;gap:5px">
      ${CU&&CU.username===u.login?`<button class="btn btn-outline btn-xs" onclick="openM('m-chg-mdp')">${icon('key')} MDP</button>`:''}
      ${CU&&CU.username!==u.login?`<button class="btn btn-danger btn-xs" onclick="confirmDo('Désactiver utilisateur ${u.login} ?',()=>deleteRemoteUser('${u.id}'))">×</button>`:''}
    </div></td>
  </tr>`).join('');
}
async function saveUser(){
  const login=gv('u-login').trim(),pass=gv('u-pass'),role=gv('u-role');
  if(!login||!pass||pass.length<8){toast('Login et mot de passe (min 8 car.) requis','red');return;}
  try{await apiCall('POST','/users',{login,password:pass,role,nom:login});closeM('m-user');await loadUsersServer();
    ['u-login','u-pass'].forEach(id=>{const e=g(id);if(e)e.value='';});renderSetupGuide();toast('Utilisateur enregistré — étape terminée ✓','green');}
  catch(e){toast(e.message,'red');}
}
async function changeMDP(){
  const old=gv('mdp-old'),nw=gv('mdp-new'),conf=gv('mdp-conf');
  if(!CU){toast('Non connecté','red');return;}
  if(nw.length<8){toast('Nouveau MDP trop court (min 8 car.)','red');return;}
  if(nw!==conf){toast('Les mots de passe ne correspondent pas','red');return;}
  try{await apiCall('POST','/auth/change-password',{old_password:old,new_password:nw});closeM('m-chg-mdp');
    ['mdp-old','mdp-new','mdp-conf'].forEach(id=>{const e=g(id);if(e)e.value='';});toast('Mot de passe changé ✓','green');}
  catch(e){toast(e.message,'red');}
}

// Authentification serveur : aucun mot de passe n'est conservé dans le navigateur.
window.login = async function(){
  const u=gv('au').trim(), p=gv('ap');
  const err=g('auth-err');
  const button=document.querySelector('.auth-btn');
  if(!u||!p){err.textContent='Identifiant et mot de passe requis.';err.style.display='block';return;}
  try{
    if(button){button.disabled=true;button.textContent='Connexion…';}
    const result=await apiCall('POST','/auth/login',{login:u,password:p});
    API_TOKEN=result.token;sessionStorage.setItem(TOKEN_KEY,API_TOKEN);
    const user=result.user;
    CU={id:user.id,username:user.login,role:user.role,label:user.nom||user.login,initials:(user.nom||user.login||'U')[0].toUpperCase()};
    err.style.display='none';g('auth-screen').style.display='none';g('app').style.display='flex';
    resetSessionTimer();await initApp();
  }catch(e){
    err.textContent=e.message;err.style.display='block';
    const inp=g('au');if(inp){inp.style.borderColor='#ef4444';setTimeout(()=>inp.style.borderColor='',1500);}
  }finally{if(button){button.disabled=false;button.textContent='Se connecter';}}
};

function toggleMobileMenu(){document.body.classList.toggle('sidebar-open');}
function closeMobileMenu(){document.body.classList.remove('sidebar-open');}
/* Menu latéral : sur ordinateur, il se réduit à une colonne d'icônes (préférence mémorisée sur ce poste) ;
   sur téléphone, il s'ouvre par-dessus la page. */
const SIDEBAR_KEY='kinta_menu_reduit';
function setSidebarCollapsed(collapsed){
  document.body.classList.toggle('sidebar-collapsed',collapsed);
  const b=document.querySelector('.sb-collapse');
  if(b){const label=collapsed?'Agrandir le menu':'Réduire le menu';b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-expanded',String(!collapsed));}
  document.querySelector('.sb-logo')?.setAttribute('aria-expanded',String(!collapsed));
  document.getElementById('sidebar-tooltip')?.classList.remove('visible');
  try{localStorage.setItem(SIDEBAR_KEY,collapsed?'1':'0');}catch(_){}
}
function toggleSidebar(){
  if(window.innerWidth<=900){toggleMobileMenu();return;}
  setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
}
// The tooltip is outside the scrolling sidebar so it cannot be clipped.
const sidebarTooltip=document.createElement('div');
sidebarTooltip.id='sidebar-tooltip';
sidebarTooltip.className='sidebar-tooltip';
sidebarTooltip.setAttribute('role','tooltip');
document.body.appendChild(sidebarTooltip);
function hideSidebarTooltip(){sidebarTooltip.classList.remove('visible');}
document.querySelectorAll('.sb-item').forEach(item=>{
  const label=item.textContent.replace(/\s+/g,' ').replace(/\s\d+$/,'').trim();
  item.removeAttribute('title');
  item.setAttribute('aria-label',label);
  item.setAttribute('role','button');
  item.tabIndex=0;
  const show=()=>{
    if(window.innerWidth<=900||!document.body.classList.contains('sidebar-collapsed'))return;
    const rect=item.getBoundingClientRect();
    sidebarTooltip.textContent=label;
    sidebarTooltip.style.left=(rect.right+14)+'px';
    sidebarTooltip.style.top=Math.max(24,Math.min(window.innerHeight-24,rect.top+rect.height/2))+'px';
    sidebarTooltip.classList.add('visible');
  };
  item.addEventListener('mouseenter',show);
  item.addEventListener('mouseleave',hideSidebarTooltip);
  item.addEventListener('focus',show);
  item.addEventListener('blur',hideSidebarTooltip);
  item.addEventListener('click',hideSidebarTooltip);
  item.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();item.click();}
    if(event.key==='Escape')hideSidebarTooltip();
  });
});
document.querySelector('.sidebar')?.addEventListener('scroll',hideSidebarTooltip,{passive:true});
window.addEventListener('resize',hideSidebarTooltip);
try{if(localStorage.getItem(SIDEBAR_KEY)==='1')setSidebarCollapsed(true);}catch(_){}
async function refreshApp(){
  const button=document.querySelector('[onclick="refreshApp()"]');
  if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
  try{
    if(await persistServer())location.reload();
    else confirmDo('Exporter les modifications locales et recharger les données du serveur ?',()=>{exportData();setTimeout(()=>location.reload(),300);});
  }
  finally{if(button){button.disabled=false;button.removeAttribute('aria-busy');}}
}
function togglePasswordVisibility(){
  const input=g('ap'),button=document.querySelector('.password-toggle');if(!input||!button)return;
  const visible=input.type==='text';input.type=visible?'password':'text';
  button.classList.toggle('visible',!visible);button.setAttribute('aria-pressed',String(!visible));
  button.setAttribute('aria-label',visible?'Afficher le mot de passe':'Masquer le mot de passe');
  button.title=visible?'Afficher le mot de passe':'Masquer le mot de passe';input.focus();
}

/* ════════════════════════════════════════════
   MESSAGERIE INTERNE
════════════════════════════════════════════ */
let messageContact='general',messageAttachment=null,messageUsers=[];
const msgEsc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const msgInitials=value=>String(value||'?').trim().split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toUpperCase();
function openMessenger(){
  if(!canAccessPage('messagerie')){toast('Messagerie réservée au gérant, aux caissiers et aux comptables','red');return;}
  openM('m-messagerie');loadMessenger();setTimeout(()=>g('msg-content')?.focus(),150);
}
function messageDate(value){
  if(!value)return '';
  const date=new Date(String(value).replace(' ','T')+(String(value).includes('Z')?'':'Z'));
  return Number.isNaN(date.getTime())?String(value):date.toLocaleString(LOCALE,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
}
async function loadMessageUnread(){
  if(!API_TOKEN||!canAccessPage('messagerie'))return;
  try{const result=await apiCall('GET','/messagerie/utilisateurs'),badge=g('msg-nav-badge'),count=Number(result.total_non_lus||0);if(badge){badge.textContent=count>99?'99+':String(count);badge.style.display=count?'inline-flex':'none';}}
  catch(_){}
}
async function loadMessenger(refresh=false){
  if(!API_TOKEN||!canAccessPage('messagerie'))return;
  try{
    const result=await apiCall('GET','/messagerie/utilisateurs');messageUsers=result.utilisateurs||[];
    const general=g('msg-unread-general');if(general){general.textContent=result.general_non_lus||'';general.style.display=result.general_non_lus?'inline-block':'none';}
    const list=g('msg-contact-list');if(list)list.innerHTML=messageUsers.map(user=>`<button class="messenger-contact ${messageContact===user.id?'on':''}" type="button" onclick="selectMessageContact('${user.id}',this)"><span class="messenger-avatar">${msgEsc(msgInitials(user.nom||user.login))}</span><span><strong>${msgEsc(user.nom||user.login)}</strong><small>${msgEsc(user.role)}</small></span><b style="display:${Number(user.non_lus)?'block':'none'}">${Number(user.non_lus)||''}</b></button>`).join('')||'<div class="messenger-empty">Aucun autre utilisateur actif.</div>';
    const badge=g('msg-nav-badge'),count=Number(result.total_non_lus||0);if(badge){badge.textContent=count>99?'99+':String(count);badge.style.display=count?'inline-flex':'none';}
    document.querySelectorAll('.messenger-contact').forEach(button=>button.classList.remove('on'));
    if(messageContact==='general')g('msg-contact-general')?.classList.add('on');
    else [...document.querySelectorAll('#msg-contact-list .messenger-contact')].find(button=>button.getAttribute('onclick')?.includes(messageContact))?.classList.add('on');
    await loadMessages(refresh);
  }catch(e){toast('Messagerie : '+e.message,'red');}
}
async function selectMessageContact(contact,button){
  messageContact=contact;document.querySelectorAll('.messenger-contact').forEach(item=>item.classList.remove('on'));button?.classList.add('on');
  const user=messageUsers.find(item=>item.id===contact),title=user?(user.nom||user.login):'Canal général';
  sg('msg-chat-title',title);sg('msg-chat-subtitle',user?('Conversation privée · '+user.role):'Visible par toute l’équipe');sg('msg-chat-avatar',user?msgInitials(title):'#');
  g('msg-chat-avatar')?.classList.toggle('general',!user);
  try{await apiCall('PATCH','/messagerie/lire',{contact});}catch(_){}
  await loadMessages();await loadMessageUnread();
}
async function loadMessages(preserveScroll=false){
  const box=g('msg-messages');if(!box)return;
  try{
    const result=await apiCall('GET','/messagerie/messages?contact='+encodeURIComponent(messageContact)),messages=result.messages||[],nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<80;
    box.innerHTML=messages.map(message=>{
      const mine=message.expediteur_id===CU?.id||message.expediteur_login===CU?.username,body=msgEsc(message.contenu).replace(/\n/g,'<br>');
      const attachment=message.piece_data?`<a class="message-file-link" href="${message.piece_data}" download="${msgEsc(message.piece_nom||'piece-jointe')}">${icon('clip')} ${msgEsc(message.piece_nom||'Pièce jointe')}</a>`:'';
      return `<div class="message-row ${mine?'mine':''}"><article class="message-bubble ${message.epingle?'pinned':''}">${messageContact==='general'?`<div class="message-author">${msgEsc(message.expediteur_nom||message.expediteur_login)}</div>`:''}<div>${body}</div>${message.ticket_ref?`<span class="message-ticket">${icon('receipt')} ${msgEsc(message.ticket_ref)}</span>`:''}${attachment}<div class="message-meta"><span>${message.epingle?icon('pin')+' ':''}${messageDate(message.created_at)}</span>${mine&&messageContact!=='general'?`<span>${Number(message.lectures)?'✓✓ Lu':'✓ Envoyé'}</span>`:''}</div><div class="message-actions">${CU?.role==='admin'?`<button type="button" onclick="toggleMessagePin('${message.id}',${message.epingle?0:1})">${message.epingle?'Désépingler':'Épingler'}</button>`:''}<button type="button" onclick="archiveMessage('${message.id}')">Archiver</button></div></article></div>`;
    }).join('')||'<div class="messenger-empty">Aucun message. Commencez la conversation.</div>';
    if(!preserveScroll||nearBottom)box.scrollTop=box.scrollHeight;
    await apiCall('PATCH','/messagerie/lire',{contact:messageContact});
  }catch(e){box.innerHTML='<div class="messenger-empty">'+msgEsc(e.message)+'</div>';}
}
function prepareMessageAttachment(input){
  const file=input.files?.[0];if(!file){messageAttachment=null;return;}
  if(file.size>1024*1024){toast('La pièce jointe ne doit pas dépasser 1 Mo','red');input.value='';return;}
  const reader=new FileReader();reader.onload=()=>{messageAttachment={nom:file.name,type:file.type,data:reader.result};const preview=g('msg-attachment-preview');if(preview){preview.style.display='block';preview.innerHTML=icon('clip')+' '+msgEsc(file.name)+' <button type="button" onclick="clearMessageAttachment()">Retirer</button>';}};reader.readAsDataURL(file);
}
function clearMessageAttachment(){messageAttachment=null;const input=g('msg-file');if(input)input.value='';const preview=g('msg-attachment-preview');if(preview){preview.style.display='none';preview.innerHTML='';}}
async function sendMessage(event){
  event?.preventDefault?.();const contenu=gv('msg-content').trim(),button=g('msg-send');if(!contenu&&!messageAttachment){toast('Écrivez un message ou joignez un fichier','amber');return;}
  if(button)button.disabled=true;
  try{await apiCall('POST','/messagerie/messages',{contenu,destinataire_id:messageContact==='general'?null:messageContact,ticket_ref:gv('msg-ticket-ref').trim(),piece:messageAttachment});g('msg-content').value='';g('msg-ticket-ref').value='';clearMessageAttachment();await loadMessages();}
  catch(e){toast(e.message,'red');}finally{if(button)button.disabled=false;g('msg-content')?.focus();}
}
async function archiveMessage(id){try{await apiCall('PATCH','/messagerie/messages/'+encodeURIComponent(id)+'/archiver',{});await loadMessages();toast('Message archivé pour vous','green');}catch(e){toast(e.message,'red');}}
async function toggleMessagePin(id,epingle){try{await apiCall('PATCH','/messagerie/messages/'+encodeURIComponent(id)+'/epingler',{epingle:!!epingle});await loadMessages();}catch(e){toast(e.message,'red');}}

if(location.protocol==='file:'){
  window.addEventListener('DOMContentLoaded',()=>{
    const err=g('auth-err');if(err){err.textContent='Kinta doit être ouvert sur http://localhost:3000. Lancez d’abord le backend.';err.style.display='block';}
  });
}

if('serviceWorker' in navigator&&location.protocol!=='file:'){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/service-worker.js').catch(()=>{}));
}

// Complète initApp pour afficher les utilisateurs
const __origInitApp2 = initApp;
window.initApp = async function(){
  await loadTestClock();
  await __origInitApp2();
  applyRolePermissions();
  if(CU?.role==='caissier')nav('caisse',document.querySelector('.sb-item[data-p="caisse"]'));
  else if(!canAccessPage('dashboard'))nav(ROLE_ACCESS[CU?.role]?.[0]||'dashboard');
  await loadCashSession();
  await loadUsersServer();
  await loadMessageUnread();
  if(!window._kintaMessagePoll)window._kintaMessagePoll=setInterval(()=>{
    loadMessageUnread();
    if(g('m-messagerie')?.classList.contains('open'))loadMessages(true);
  },15000);
  // Ajoute le bouton « Changer le mot de passe » dans la barre du haut
};

async function restoreSession(){
  if(!API_TOKEN)return;
  try{
    const result=await apiCall('GET','/auth/me'),user=result.user;
    CU={id:user.id,username:user.login,role:user.role,label:user.nom||user.login,initials:(user.nom||user.login||'U')[0].toUpperCase()};
    g('auth-screen').style.display='none';g('app').style.display='flex';resetSessionTimer();await initApp();
  }catch(_){API_TOKEN='';sessionStorage.removeItem(TOKEN_KEY);}
}
window.addEventListener('DOMContentLoaded',()=>{configureAuthScreen();restoreSession();});


/* ════════════════════════════════════════════
   CONGÉS & ABSENCES
════════════════════════════════════════════ */
if(!db.conges)db.conges=[];

function switchEmpTab(tab){
  ['employes','conges'].forEach(t=>{
    const btn=g('etab-'+t),cont=g('etab-content-'+t);
    if(btn)btn.classList.toggle('on',t===tab);
    if(cont)cont.style.display=t===tab?'':'none';
  });
  if(tab==='conges')renderConges();
  else renderEmp();
}

function renderConges(){
  if(!db.conges)db.conges=[];
  // Remplit la liste des employés
  const sel=g('cg-emp');
  if(sel)sel.innerHTML=db.employes.map(e=>`<option value="${esc(e.prenom+' '+e.nom)}">${esc(e.prenom+' '+e.nom)}</option>`).join('');
  const totalJours=db.conges.filter(cg=>cg.statut==='Approuvé').reduce((a,cg)=>{
    const d1=new Date(cg.debut),d2=new Date(cg.fin);
    return a+Math.max(0,Math.ceil((d2-d1)/(1000*60*60*24))+1);
  },0);
  const pending=db.conges.filter(cg=>cg.statut==='En attente').length;
  sg('cg-total',String(db.conges.length));sg('cg-jours',String(totalJours));sg('cg-pending',String(pending));
  g('t-conges').innerHTML=db.conges.map((cg,i)=>{
    const d1=new Date(cg.debut),d2=new Date(cg.fin);
    const jours=Math.max(0,Math.ceil((d2-d1)/(1000*60*60*24))+1);
    const emp=db.employes.find(e=>e.prenom+' '+e.nom===cg.emp);
    return `<tr>
      <td class="bold">${esc(cg.emp)}</td>
      <td style="font-size:12px;color:#64748b">${esc(emp?emp.poste:'—')}</td>
      <td><span class="badge b-blue">${esc(cg.type)}</span></td>
      <td class="mono">${esc(fmtDate(cg.debut))}</td>
      <td class="mono">${esc(fmtDate(cg.fin))}</td>
      <td><span class="badge ${cg.statut==='Approuvé'?'b-green':cg.statut==='Refusé'?'b-red':'b-amber'}">${cg.statut}</span></td>
      <td style="text-align:center;font-weight:600">${jours} j</td>
      <td><div style="display:flex;gap:5px">
        ${cg.statut==='En attente'?`<button class="btn btn-success btn-xs" onclick="approuverConge(${i})">✓</button><button class="btn btn-danger btn-xs" onclick="refuserConge(${i})">✕</button>`:''}
        <button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ?',()=>{db.conges.splice(${i},1);renderConges();saveAll();})" title="Supprimer" aria-label="Supprimer">${icon('trash')}</button>
      </div></td>
    </tr>`;
  }).join('')||'<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:20px">Aucun congé enregistré</td></tr>';
}

function saveConge(){
  const emp=gv('cg-emp'),debut=gv('cg-debut'),fin=gv('cg-fin');
  if(!emp||!debut||!fin){toast('Employé, dates de début et fin requises','red');return;}
  if(new Date(fin)<new Date(debut)){toast('La date de fin doit être après la date de début','red');return;}
  db.conges.unshift({id:'CG'+uid(),emp,type:gv('cg-type'),debut,fin,statut:gv('cg-statut'),motif:gv('cg-motif')});
  // Met à jour la présence si le congé est approuvé
  if(gv('cg-statut')==='Approuvé'){
    const e=db.employes.find(x=>x.prenom+' '+x.nom===emp);
    const d1=new Date(debut),d2=new Date(fin);
    const jours=Math.ceil((d2-d1)/(1000*60*60*24))+1;
    if(e&&e.pres>0)e.pres=Math.max(0,e.pres-Math.round(jours/30*100));
  }
  renderConges();closeM('m-conge');saveAll();toast('Congé enregistré','green');
  ['cg-debut','cg-fin','cg-motif'].forEach(id=>{const e=g(id);if(e)e.value='';});
}
function approuverConge(i){db.conges[i].statut='Approuvé';renderConges();saveAll();toast('Congé approuvé','green');}
function refuserConge(i){db.conges[i].statut='Refusé';renderConges();saveAll();toast('Congé refusé','amber');}


/* ════════════════════════════════════════════
   ANNULATION DE VENTE
════════════════════════════════════════════ */
function annulerVente(i){
  if(CU?.role!=='admin')return;
  confirmDo('Annuler cette vente ? Le stock sera remis à jour si possible.', ()=>{
    const f=db.factures[i];
    if(f.statut==='Annulée')return;
    if(f.sessionId&&f.statut==='Payée'){toast('Utilisez le module Retours pour rembourser un ticket de caisse','amber');return;}
    const ancien=f.statut;
    if(f.mode==='Crédit'){toast('Les ventes à crédit doivent être régularisées via les règlements clients','amber');return;}
    f.statut='Annulée';
    // Remettre en stock les lignes
    if(f.stockDebited||f.sessionId)(f.lignes||[]).forEach(l=>{
      const p=db.produits.find(x=>x.id===l.productId||x.nom===(l.d||l.desc));
      if(p) p.stk+=(l.q||l.qte||0);
    });
    // Si était payée → créer avoir en sortie tréso
    if(ancien==='Payée'){
      db.mouvements.unshift({id:'MV'+uid(),date:today(),lib:'Avoir — annulation '+f.num,type:'out',montant:f.montant,mode:f.mode||'Espèces',user:CU.label});
    }
    renderVentes();renderStock();updateKPIs();updateAlerts();saveAll();
    toast('Vente '+f.num+' annulée — stock remis à jour','amber');
  });
}

/* ════════════════════════════════════════════
   KINTA v6.2 — CORRECTIFS MODULES
════════════════════════════════════════════ */
let _editingClient=-1, _payingClient=-1, _editingMouvement=-1, _rapportPeriode='mois';

function ensureV62Modals(){
  if(g('m-client-edit'))return;
  document.body.insertAdjacentHTML('beforeend', `
  <div class="modal-overlay" id="m-client-edit"><div class="modal">
    <div class="modal-hdr"><div class="modal-title">Modifier le client</div><button class="modal-close" onclick="closeM('m-client-edit')">×</button></div>
    <div class="fg"><label class="fl">Nom *</label><input class="fi" id="ce-nom"></div>
    <div class="frow"><div class="fg"><label class="fl">Téléphone</label><input class="fi" id="ce-tel"></div><div class="fg"><label class="fl">Email</label><input class="fi" id="ce-email" type="email"></div></div>
    <div class="frow"><div class="fg"><label class="fl">Ville</label><input class="fi" id="ce-ville"></div><div class="fg"><label class="fl">Type</label><select class="fs" id="ce-type"><option>Détaillant</option><option>Grossiste</option><option>Particulier</option></select></div></div>
    <div class="frow"><div class="fg"><label class="fl">Ligne de crédit (FCFA)</label><input class="fi" id="ce-credit" type="number" min="0"></div><div class="fg"><label class="fl">Solde dû (règlements uniquement)</label><input class="fi" id="ce-solde" type="number" min="0" readonly></div></div>
    <div class="fg"><label class="fl">Adresse</label><textarea class="fi" id="ce-adr" rows="2"></textarea></div>
    <div class="modal-ftr"><button class="btn btn-outline" onclick="closeM('m-client-edit')">Annuler</button><button class="btn btn-green" onclick="saveClientEdit()">Enregistrer</button></div>
  </div></div>
  <div class="modal-overlay" id="m-client-payment"><div class="modal">
    <div class="modal-hdr"><div class="modal-title" id="client-payment-title">Encaisser un règlement</div><button class="modal-close" onclick="closeM('m-client-payment')">×</button></div>
    <div class="alert-box ab-green"><span>✓</span><div><div style="font-weight:600">Solde dû</div><div id="client-payment-balance">${money(0)}</div></div></div>
    <div class="frow"><div class="fg"><label class="fl">Montant reçu (FCFA) *</label><input class="fi" id="client-payment-amount" type="number" min="1"></div><div class="fg"><label class="fl">Date</label><input class="fi" id="client-payment-date" type="date"></div></div>
    <div class="fg"><label class="fl">Mode de paiement</label><select class="fs" id="client-payment-mode"><option>Espèces</option><option>Mobile Money (MTN)</option><option>Mobile Money (Airtel)</option><option>Virement</option></select></div>
    <div class="fg"><label class="fl">Note</label><input class="fi" id="client-payment-note" placeholder="Référence ou commentaire facultatif"></div>
    <div class="modal-ftr"><button class="btn btn-outline" onclick="closeM('m-client-payment')">Annuler</button><button class="btn btn-green" onclick="saveClientPayment()">Encaisser</button></div>
  </div></div>
  <div class="modal-overlay" id="m-rapport-periode"><div class="modal">
    <div class="modal-hdr"><div class="modal-title">Période personnalisée</div><button class="modal-close" onclick="closeM('m-rapport-periode')">×</button></div>
    <div class="frow"><div class="fg"><label class="fl">Du</label><input class="fi" type="date" id="rp-du"></div><div class="fg"><label class="fl">Au</label><input class="fi" type="date" id="rp-au"></div></div>
    <div class="modal-ftr"><button class="btn btn-outline" onclick="closeM('m-rapport-periode')">Annuler</button><button class="btn btn-green" onclick="applyCustomPeriod()">Appliquer</button></div>
  </div></div>`);
}

function editClient(i){
  ensureV62Modals();const c=db.clients[i];if(!c)return;_editingClient=i;
  ['nom','tel','email','ville','type','credit','solde','adr'].forEach(k=>{const el=g('ce-'+k);if(el)el.value=k==='credit'||k==='solde'?toInput(c[k]||0):c[k]??'';});
  openM('m-client-edit');
}
function saveClientEdit(){
  const c=db.clients[_editingClient], nom=gv('ce-nom').trim();
  if(!c||!nom){toast('Le nom du client est requis','red');return;}
  const oldName=c.nom;
  Object.assign(c,{nom,tel:gv('ce-tel'),email:gv('ce-email'),ville:gv('ce-ville')||'Brazzaville',type:gv('ce-type'),credit:Math.max(0,parseFloat(gv('ce-credit'))||0),solde:Math.max(0,parseFloat(gv('ce-solde'))||0),adr:gv('ce-adr')});
  db.factures.forEach(f=>{if(f.client===oldName)f.client=nom;});
  saveAll();renderCli();buildPOS();closeM('m-client-edit');toast('Client modifié avec succès','green');
}

function openClientPayment(i){
  ensureV62Modals();const c=db.clients[i];if(!c||Number(c.solde)<=0){toast('Ce client n’a aucun solde dû','blue');return;}
  _payingClient=i;sg('client-payment-title','Règlement — '+c.nom);sg('client-payment-balance',money(c.solde));
  const amount=g('client-payment-amount');amount.value=toInput(c.solde);amount.max=toInput(c.solde);
  g('client-payment-date').value=today();g('client-payment-mode').value='Espèces';g('client-payment-note').value='';openM('m-client-payment');
}
function saveClientPayment(){
  const c=db.clients[_payingClient],amount=capTo(roundMoney(Number(gv('client-payment-amount'))),Number(c?.solde)||0),date=gv('client-payment-date')||today(),mode=gv('client-payment-mode')||'Espèces';
  if(!c||!Number.isFinite(amount)||amount<=0){toast('Saisissez un montant valide','red');return;}
  if(amount>Number(c.solde)){toast('Le montant dépasse le solde dû','red');return;}
  const ref='RCL-'+today().replace(/-/g,'')+'-'+uid();
  db.reglements_clients=db.reglements_clients||[];db.journal=db.journal||[];
  db.reglements_clients.unshift({id:'RCL'+uid(),ref,date,clientId:c.id,client:c.nom,montant:amount,mode,note:gv('client-payment-note'),user:CU?.label||'Utilisateur'});
  c.solde=Math.max(0,Number(c.solde)-amount);
  let remaining=amount;
  db.factures.filter(f=>f.clientId===c.id&&f.statut==='À crédit').slice().reverse().forEach(f=>{const applied=Math.min(remaining,Number(f.resteDu)||0);f.resteDu-=applied;remaining-=applied;if(f.resteDu===0)f.statut='Payée';});
  db.mouvements.unshift({id:'MV'+uid(),date,lib:'Règlement client '+c.nom,type:'in',montant:amount,mode,ref,clientId:c.id});
  db.journal.unshift({id:'J'+uid(),date,lib:'Règlement client '+c.nom,compte:'41',intitule:'Créances clients',type:'credit',montant:amount,piece:ref});
  db.journal.unshift({id:'J'+uid(),date,lib:'Règlement client '+c.nom,compte:'57',intitule:'Caisse',type:'debit',montant:amount,piece:ref});
  saveAll();renderCli();updateAlerts();closeM('m-client-payment');toast('Règlement de '+money(amount)+' encaissé','green');
}

window.renderCli=function(){
  const rows=db.clients.map((c,i)=>{const pct=c.credit?Math.min(100,Math.round(c.solde/c.credit*100)):0;const pc=pct>=80?'#ef4444':pct>=50?'#f59e0b':'#16a34a';return `<tr>
    <td class="bold">${esc(c.nom)}</td><td class="mono">${esc(c.tel||'—')}</td><td>${esc(c.email||'—')}</td><td>${esc(c.ville||'—')}</td><td><span class="badge b-blue">${esc(c.type||'—')}</span></td>
    <td class="mono" style="color:${c.solde>0?'#ef4444':'#64748b'}">${c.solde>0?money(c.solde):'—'}</td>
    <td><div style="min-width:90px"><div class="prog"><div class="prog-f" style="width:${pct}%;background:${pc}"></div></div><div style="font-size:10px;color:#94a3b8;margin-top:2px">${fmt(Math.max(0,c.credit-c.solde))} disponibles / ${money(c.credit)}</div></div></td>
    <td><div style="display:flex;gap:5px;flex-wrap:wrap">${c.solde>0?`<button class="btn btn-green btn-xs" onclick="openClientPayment(${i})">Encaisser</button>`:''}<button class="btn btn-outline btn-xs" onclick="editClient(${i})">Modifier</button><button class="btn btn-outline btn-xs" onclick="showClientHistory(${i})">Historique</button><button class="btn btn-danger btn-xs" onclick="confirmDo('Supprimer ce client ?',()=>{db.clients.splice(${i},1);renderCli();saveAll();})">×</button></div></td></tr>`;});
  setTimeout(()=>makeSortable('t-cli'),50);renderPaginatedTable('t-cli',rows,'Aucun client',8);
};

function openTreasuryOperation(kind,i=-1){
  const m=i>=0?db.mouvements[i]:null;
  if(m?.mobileReference){toast('Ce mouvement Mobile Money est synchronisé et verrouillé','amber');return;}
  _editingMouvement=i;openM('m-mouv');
  setMvT(kind==='out'?'out':kind==='transfer'?'transfer':m?.type||'in');
  g('mv-date').value=m?.date||today();g('mv-mont').value=m?toInput(m.montant):'';g('mv-lib').value=m?.lib||(kind==='transfer'?'Transfert entre comptes':'');g('mv-mode').value=m?.mode||'Espèces';
  g('mv-account').value=m?.account||treasuryAccountFromMode(m?.mode);
  g('mv-source').value=m?.sourceAccount||'caisse';g('mv-destination').value=m?.destinationAccount||'mtn';
  const title=g('m-mouv')?.querySelector('.modal-title');if(title)title.textContent=i>=0?'Modifier l’opération':kind==='transfer'?'Nouveau transfert':'Nouvelle opération';
}
window.setMvT=function(t){
  g('mv-type').value=t;const i=g('mv-in'),o=g('mv-out');
  i.className=t==='in'?'btn btn-success':'btn btn-outline';o.className=t==='out'?'btn btn-danger':'btn btn-outline';
  if(g('mv-transfer-wrap'))g('mv-transfer-wrap').style.display=t==='transfer'?'flex':'none';
  if(g('mv-account-wrap'))g('mv-account-wrap').style.display=t==='transfer'?'none':'block';
  if(g('mv-mode-wrap'))g('mv-mode-wrap').style.display=t==='transfer'?'none':'block';
};
window.saveMouv=function(){
  const lib=gv('mv-lib').trim(),mont=parseFloat(gv('mv-mont'))||0,type=gv('mv-type');
  if(!lib||mont<=0){toast('Description et montant requis','red');return;}
  const source=gv('mv-source'),destination=gv('mv-destination'),account=gv('mv-account');
  if(type==='transfer'&&source===destination){toast('Choisissez deux comptes différents','red');return;}
  const balances=treasuryBalances(_editingMouvement);
  const debitAccount=type==='transfer'?source:(type==='out'?account:null);
  if(debitAccount&&balances[debitAccount]<mont){toast('Solde insuffisant sur '+treasuryAccountLabel(debitAccount),'red');return;}
  const data={id:_editingMouvement>=0?db.mouvements[_editingMouvement].id:'MV'+uid(),date:gv('mv-date')||today(),lib,type,montant:mont,mode:type==='transfer'?'Transfert interne':gv('mv-mode'),account:type==='transfer'?undefined:account,sourceAccount:type==='transfer'?source:undefined,destinationAccount:type==='transfer'?destination:undefined};
  if(_editingMouvement>=0)db.mouvements[_editingMouvement]=data;else db.mouvements.unshift(data);
  _editingMouvement=-1;saveAll();renderTreso();closeM('m-mouv');['mv-lib','mv-mont'].forEach(id=>g(id).value='');toast('Opération enregistrée','green');
};
function deleteMouvement(i){
  if(db.mouvements[i]?.mobileReference){toast('Ce mouvement Mobile Money est synchronisé et verrouillé','amber');return;}
  confirmDo('Supprimer cette opération ?',()=>{db.mouvements.splice(i,1);saveAll();renderTreso();toast('Opération supprimée','amber');});
}

function treasuryAccountFromMode(mode){const value=String(mode||'').toLowerCase();return value.includes('airtel')?'airtel':value.includes('mtn')?'mtn':value.includes('mobile')?'mobile':value.includes('virement')||value.includes('banque')?'banque':'caisse';}
function syncTreasuryAccountFromMode(){if(g('mv-account'))g('mv-account').value=treasuryAccountFromMode(gv('mv-mode'));}
function treasuryAccountLabel(account){return ({mobile:'Mobile Money à reclasser',mtn:'MTN Mobile Money',airtel:'Airtel Money',banque:'Banque',caisse:'Caisse principale'})[account]||'Compte inconnu';}
function treasuryMovementAccounts(m){
  if(m.type==='transfer'){
    let source=m.sourceAccount,destination=m.destinationAccount;
    if(!source||!destination){const text=String(m.lib||'').toLowerCase();source='caisse';destination=text.includes('banque')?'banque':'mobile';}
    return {source,destination};
  }
  const inferred=treasuryAccountFromMode(m.mode);
  return {account:m.account==='mobile'&&['mtn','airtel'].includes(inferred)?inferred:m.account||inferred};
}
function treasuryBalances(excludeIndex=-1){
  const balances={caisse:0,mobile:0,mtn:0,airtel:0,banque:0};
  db.mouvements.forEach((m,i)=>{if(i===excludeIndex)return;const amount=Number(m.montant)||0,a=treasuryMovementAccounts(m);
    if(m.type==='in')balances[a.account]=(balances[a.account]||0)+amount;else if(m.type==='out')balances[a.account]=(balances[a.account]||0)-amount;else if(m.type==='transfer'){balances[a.source]=(balances[a.source]||0)-amount;balances[a.destination]=(balances[a.destination]||0)+amount;}
  });return balances;
}
function openTreasuryOptions(){const b=treasuryBalances();g('treso-options-balances').innerHTML=`<span>${icon('wallet')}</span><span>${Object.entries(b).filter(([key,value])=>key!=='mobile'||value!==0).map(([key,value])=>'<strong>'+treasuryAccountLabel(key)+' :</strong> '+money(value)).join('<br>')}</span>`;openM('m-treso-options');}

async function closeManagedCash(id){
  try{
    const result=await apiCall('GET','/caisse/sessions?limit=200');
    const session=result.sessions.find(s=>s.id===id&&s.statut==='ouverte');
    if(!session){toast('Cette caisse est déjà fermée','amber');renderControle();return;}
    closingCashSession=session;
    const theoretical=Number(session.fonds_initial)+Number(session.ventes_especes);
    g('cash-counted').value=toInput(theoretical);
    g('cash-close-recap').innerHTML=`<span>${esc(session.utilisateur_nom)} · ${session.nombre_ventes} vente(s)<br>Espèces théoriques : <strong>${money(theoretical)}</strong></span>`;
    openM('m-caisse-close');
  }catch(e){toast(e.message,'red');}
}

function accountTransactions(account){
  return db.mouvements.flatMap(m=>{
    const a=treasuryMovementAccounts(m);
    if(m.type==='transfer'){
      if(a.source!==account&&a.destination!==account)return [];
      return [{...m,type:a.source===account?'out':'in',lib:(m.lib||'Transfert')+' — '+treasuryAccountLabel(a.source)+' → '+treasuryAccountLabel(a.destination)}];
    }
    return a.account===account?[m]:[];
  }).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function openAccountHistory(account){
  if(!['caisse','mobile','mtn','airtel','banque'].includes(account))return;
  let modal=g('m-account-history');
  if(!modal){modal=document.createElement('div');modal.id='m-account-history';modal.className='modal-overlay';modal.innerHTML='<div class="modal" style="max-width:850px"><div class="modal-hdr"><div class="modal-title" id="account-history-title"></div><button class="modal-close" onclick="closeM(\'m-account-history\')">×</button></div><div id="account-history-content"></div></div>';document.body.appendChild(modal);}
  sg('account-history-title','Historique — '+treasuryAccountLabel(account));
  const rows=accountTransactions(account).map(m=>[esc(fmtDate(m.date)),esc(m.lib),`<span style="color:${m.type==='in'?'#16a34a':'#ef4444'}">${m.type==='in'?'Entrée':'Sortie'}</span>`,money(m.montant),esc(m.mode||'—')]);
  g('account-history-content').innerHTML=`<p>Solde comptable : <strong class="${treasuryBalances()[account]<0?'amount-neg':''}">${money(treasuryBalances()[account])}</strong></p><div style="max-height:60vh;overflow:auto">${rows.length?buildExportTable(['Date','Description','Type','Montant','Mode'],rows):'<p>Aucune transaction sur ce compte.</p>'}</div>`;
  openM('m-account-history');
}
function downloadTreasuryExcel(){
  const xmlEscape=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
  const cell=(value,style='',number=false)=>`<Cell${style?' ss:StyleID="'+style+'"':''}><Data ss:Type="${number?'Number':'String'}">${xmlEscape(value)}</Data></Cell>`;
  const rows=db.mouvements.map(m=>{const a=treasuryMovementAccounts(m);return '<Row>'+cell(m.date)+cell(m.lib)+cell(tr(m.type==='in'?'Entrée':m.type==='out'?'Sortie':'Transfert'),m.type)+cell(Number(toInput(m.montant))||0,'',true)+cell(m.type==='transfer'?treasuryAccountLabel(a.source)+' → '+treasuryAccountLabel(a.destination):treasuryAccountLabel(a.account))+cell(m.mode)+'</Row>';}).join('');
  const xml='<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="in"><Font ss:Color="#16A34A" ss:Bold="1"/></Style><Style ss:ID="out"><Font ss:Color="#EF4444" ss:Bold="1"/></Style><Style ss:ID="transfer"><Font ss:Color="#2563EB"/></Style></Styles><Worksheet ss:Name="'+tr('Trésorerie')+'"><Table><Row>'+['Date','Description','Type','Montant','Compte','Mode'].map(v=>cell(tr(v)+(v==='Montant'?' ('+curSym()+')':''))).join('')+'</Row>'+rows+'</Table></Worksheet></Workbook>';
  const url=URL.createObjectURL(new Blob([xml],{type:'application/vnd.ms-excel;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='kinta-tresorerie-'+today()+'.xml';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

window.renderTreso=function(){
  const month=today().slice(0,7),monthly=db.mouvements.filter(m=>String(m.date||'').startsWith(month));
  const enc=monthly.filter(m=>m.type==='in').reduce((a,m)=>a+Number(m.montant||0),0),dec=monthly.filter(m=>m.type==='out').reduce((a,m)=>a+Number(m.montant||0),0),balances=treasuryBalances(),sol=Object.values(balances).reduce((sum,value)=>sum+value,0);
  // Un solde négatif s'affiche toujours en rouge ; « Solde actuel » du résumé reste vert seulement s'il est positif ou nul.
  const setBalance=(id,value,greenIfPositive=false)=>{sg(id,money(value));const el=g(id);if(el){el.classList.toggle('amount-neg',value<0);el.classList.toggle('amount-pos',greenIfPositive&&value>=0);}};
  setBalance('tr-solde',sol);setBalance('tr-dispo',sol);setBalance('tr-solde2',sol,true);
  ['tr-enc','tr-enc2','tr-total-enc'].forEach(id=>sg(id,money(enc)));['tr-dec','tr-dec2','tr-total-dec'].forEach(id=>sg(id,money(dec)));
  sg('tr-creances',money(db.clients.reduce((total,c)=>total+Number(c.solde||0),0)));
  setBalance('cpt-caisse',balances.caisse);setBalance('cpt-mobile',balances.mobile);setBalance('cpt-mtn',balances.mtn);setBalance('cpt-airtel',balances.airtel);setBalance('cpt-banque',balances.banque);
  if(g('legacy-mobile-wallet'))g('legacy-mobile-wallet').hidden=!accountTransactions('mobile').length;
  if(typeof renderMobileWalletCards==='function')renderMobileWalletCards();
  const cashWarning=g('cpt-caisse-warning');if(cashWarning)cashWarning.hidden=balances.caisse>=0;
  setBalance('tr-opening',sol-enc+dec);sg('tr-month-title','Résumé du mois ('+appNow().toLocaleDateString(LOCALE,{month:'long',year:'numeric'})+')');sg('tr-updated','Mis à jour à '+appNow().toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit'}));
  const tb=g('t-treso');if(tb)tb.innerHTML=db.mouvements.map((m,i)=>{const a=treasuryMovementAccounts(m),account=m.type==='transfer'?treasuryAccountLabel(a.source)+' → '+treasuryAccountLabel(a.destination):treasuryAccountLabel(a.account);return `<tr><td class="mono">${esc(fmtDate(m.date))}</td><td class="bold">${esc(m.lib)}</td><td><span class="badge ${m.type==='in'?'b-green':m.type==='out'?'b-red':'b-blue'}">${m.type==='in'?'Entrée':m.type==='out'?'Sortie':'Transfert'}</span></td><td>${account}</td><td>${m.type==='transfer'?'Compte interne':'Opération'}</td><td class="mono" style="font-weight:600;color:${m.type==='in'?'#16a34a':m.type==='out'?'#ef4444':'#3b82f6'}">${m.type==='in'?'+':m.type==='out'?'-':'↔ '}${money(m.montant)}</td><td>${esc(m.mode||'Espèces')}</td><td><div style="display:flex;gap:5px"><button class="btn btn-outline btn-xs" onclick="openTreasuryOperation('${m.type}',${i})">Modifier</button><button class="btn btn-danger btn-xs" onclick="deleteMouvement(${i})">×</button></div></td></tr>`;}).join('')||emptyR(8,'Aucune opération');
  setTimeout(()=>renderTresoDonut(),60);
};

function periodBounds(p){
  const now=appNow(),start=new Date(now),end=new Date(now);start.setHours(0,0,0,0);end.setHours(23,59,59,999);
  if(p==='hier'){start.setDate(start.getDate()-1);end.setDate(end.getDate()-1);} else if(p==='7j')start.setDate(start.getDate()-6);else if(p==='30j')start.setDate(start.getDate()-29);else if(p==='mois')start.setDate(1);else if(p==='mois-d'){start.setMonth(start.getMonth()-1,1);end.setDate(0);} else if(p==='custom'){start.setTime(new Date(gv('rp-du')+'T00:00:00').getTime());end.setTime(new Date(gv('rp-au')+'T23:59:59').getTime());}
  return [start,end];
}
window.setPeriod=function(p,btn){
  document.querySelectorAll('#page-rapports .period-tabs .ptab').forEach(b=>b.classList.remove('on'));if(btn)btn.classList.add('on');
  if(p==='custom'){ensureV62Modals();g('rp-du').value=today();g('rp-au').value=today();openM('m-rapport-periode');return;}_rapportPeriode=p;renderRapports();
};
function applyCustomPeriod(){if(!gv('rp-du')||!gv('rp-au')||gv('rp-du')>gv('rp-au')){toast('Période invalide','red');return;}_rapportPeriode='custom';closeM('m-rapport-periode');renderRapports();}
function reportMetrics(from,to){
  return salesMetrics(db.factures.filter(f=>{const d=new Date(f.date+'T12:00:00');return d>=from&&d<=to&&f.statut!=='Annulée';}));
}
function salesMetrics(factures){
  const paid=factures.filter(f=>f.statut==='Payée');
  const total=factures.reduce((sum,f)=>sum+Number(f.montant||0),0),enc=paid.reduce((sum,f)=>sum+Number(f.montant||0),0);let cout=0;
  factures.forEach(f=>(f.lignes||[]).forEach(l=>{const p=db.produits.find(x=>x.id===l.productId||x.nom===(l.d||l.desc));cout+=Number(l.unitCost??p?.pa??0)*Number(l.q||l.qte||0);}));
  return {factures,total,enc,benef:total-cout,count:factures.length,panier:factures.length?Math.round(total/factures.length):0};
}
function previousReportBounds(from,to){const duration=to.getTime()-from.getTime()+1,previousTo=new Date(from.getTime()-1),previousFrom=new Date(previousTo.getTime()-duration+1);return [previousFrom,previousTo];}
function reportPeriodLabel(from,to){return from.toLocaleDateString(LOCALE)+' – '+to.toLocaleDateString(LOCALE);}
function setReportDifference(id,value,suffix=null){const el=g(id);if(!el)return;el.textContent=(value>0?'+':'')+(suffix===null?money(value):fmt(value)+suffix);el.style.color=value>0?'#16a34a':value<0?'#ef4444':'#64748b';}
function showOlderReportMonths(){ensureV62Modals();const end=appNow(),start=new Date(end);start.setMonth(start.getMonth()-11,1);g('rp-du').value=start.toISOString().slice(0,10);g('rp-au').value=end.toISOString().slice(0,10);_rapportPeriode='custom';document.querySelectorAll('#page-rapports .period-tabs .ptab').forEach(b=>b.classList.remove('on'));renderRapports();}
window.renderRapports=function(){
  const [du,au]=periodBounds(_rapportPeriode),[prevDu,prevAu]=previousReportBounds(du,au),current=reportMetrics(du,au),previous=reportMetrics(prevDu,prevAu);
  sg('rp-total',money(current.total));sg('rp-enc',money(current.enc));sg('rp-benef',money(current.benef));sg('rp-count',String(current.count));sg('rp-panier',money(current.panier));
  sg('rp-compare-title',reportPeriodLabel(du,au)+' vs '+reportPeriodLabel(prevDu,prevAu));
  const noComparison=current.count===0&&previous.count===0;if(g('rp-compare-empty'))g('rp-compare-empty').style.display=noComparison?'block':'none';if(g('rp-compare-stats'))g('rp-compare-stats').style.display=noComparison?'none':'block';
  if(!noComparison){setReportDifference('rp-diff-total',current.total-previous.total);setReportDifference('rp-diff-enc',current.enc-previous.enc);setReportDifference('rp-diff-benef',current.benef-previous.benef);setReportDifference('rp-diff-count',current.count-previous.count,'');setReportDifference('rp-diff-panier',current.panier-previous.panier);}
  const row=(label,m,status)=>`<tr><td class="bold">${label}</td><td class="mono">${amt(m.total)}</td><td class="mono">${amt(m.enc)}</td><td class="mono green">${amt(m.benef)}</td><td>${m.count}</td><td class="mono">${fmt(m.panier)}</td><td><span class="badge ${status==='Sélectionnée'?'b-green':'b-gray'}">${status}</span></td></tr>`;
  const tb=g('t-rapport-detail');if(tb)tb.innerHTML=noComparison?emptyR(7,'Aucune vente enregistrée pour ces périodes'):row(reportPeriodLabel(du,au),current,'Sélectionnée')+row(reportPeriodLabel(prevDu,prevAu),previous,'Comparaison');
  if(rapportChart){rapportChart.destroy();rapportChart=null;}const cv=g('rapport-chart'),chartEmpty=g('rp-chart-empty');if(cv)cv.style.display=noComparison?'none':'block';if(chartEmpty)chartEmpty.style.display=noComparison?'flex':'none';if(cv&&!noComparison)rapportChart=new Chart(cv.getContext('2d'),{type:'bar',data:{labels:['Total ventes','Encaissements','Bénéfice brut'],datasets:[{label:'Période sélectionnée',data:[current.total,current.enc,current.benef],backgroundColor:'#16a34a',borderRadius:4},{label:'Période précédente',data:[previous.total,previous.enc,previous.benef],backgroundColor:'#cbd5e1',borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true}},scales:{y:{beginAtZero:true,ticks:{callback:v=>amt(v)}}}}});
};

window.renderEmp=function(){
  const tot=db.employes.reduce((a,e)=>a+e.salaire,0),avg=db.employes.length?Math.round(db.employes.reduce((a,e)=>a+e.pres,0)/db.employes.length):0;sg('e-cnt',String(db.employes.length));sg('e-sal',amt(tot));sg('e-pres',avg+'%');
  const rows=db.employes.map((e,i)=>`<tr><td class="mono bold">${esc(e.id||'E'+String(i+1).padStart(4,'0'))}</td><td class="bold">${esc(e.prenom+' '+e.nom)}</td><td class="mono">${esc(e.tel||'—')}</td><td>${esc(e.poste||'—')}</td><td class="mono">${esc(fmtDate(e.date))}</td><td class="mono">${money(e.salaire)}</td><td class="mono">${money(Math.round(e.salaire*.165))}</td><td>${e.pres}%</td><td><span class="badge b-green">Actif</span></td><td><div style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn btn-outline btn-xs" onclick="genFichePaie(${i})">Paie</button><button class="btn btn-outline btn-xs" onclick="openEmployeeModal(${i})">Modifier</button><button class="btn btn-danger btn-xs" onclick="deleteEmployee(${i})">Supprimer</button></div></td></tr>`);
  renderPaginatedTable('t-emp',rows,'Aucun employé',10);
};

function renderBilanV62(){
  renderComptabilite();const ids=['bilan-tresorerie','bilan-stock','bilan-creances','bilan-actif-total','bilan-resultat','bilan-dettes','bilan-tva-p','bilan-passif-total'];
  ids.forEach(id=>{const els=document.querySelectorAll('#'+id);if(els.length>1)for(let i=1;i<els.length;i++)els[i].textContent=els[0].textContent;});
}
const _switchComptaV62=switchComptaTab;window.switchComptaTab=function(tab){_switchComptaV62(tab);if(tab==='bilan')renderBilanV62();};
document.addEventListener('DOMContentLoaded',()=>{
  ensureV62Modals();
  document.querySelectorAll('#page-tresorerie [onclick="openM(\'m-mouv\')"]').forEach((el,i)=>el.setAttribute('onclick',i===1?"openTreasuryOperation('transfer')":"openTreasuryOperation('in')"));
});
