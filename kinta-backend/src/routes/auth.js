'use strict';

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { run, get, all, transaction } = require('../../database/schema');
const { generateToken, authMiddleware } = require('../middleware/auth');

const today = () => new Date().toISOString().split('T')[0];

router.get('/config', (req,res) => res.json({
  registration_enabled: process.env.ALLOW_BOUTIQUE_REGISTRATION === 'true',
  test_clock_enabled: process.env.ALLOW_TEST_CLOCK === 'true'
}));

// POST /api/auth/register — Créer nouvelle boutique
router.post('/register', async (req, res) => {
  if(process.env.ALLOW_BOUTIQUE_REGISTRATION !== 'true')
    return res.status(403).json({error:'Création de boutique désactivée sur ce serveur'});
  const { boutique_nom, boutique_adresse, boutique_ville, admin_login, admin_password, admin_nom } = req.body;
  if (!boutique_nom || !admin_login || !admin_password)
    return res.status(400).json({ error: 'Nom boutique, identifiant et mot de passe requis' });
  if (admin_password.length < 8)
    return res.status(400).json({ error: 'Mot de passe trop court (min 8 caractères)' });
  try {
    const boutiqueId = uuidv4(), adminId = uuidv4();
    const hash = await bcrypt.hash(admin_password, 12);
    const start=new Date(),end=new Date(start);end.setDate(end.getDate()+90);
    const emptyState={
      settings:{nom:boutique_nom,adresse:boutique_adresse||'',ville:boutique_ville||'',tel:'',email:'',rccm:'',niu:'',devise:'XAF',tva:18,mentions:''},
      clients:[],produits:[],fournisseurs:[],factures:[],mouvements:[],depenses:[],employes:[],
      pos_day:{count:0,ca:0,cash:0,mm:0},inventaires:[],reglements_clients:[],admin_notifications:[],
      conges:[],journal:[],commandes:[],achats:[],retours:[]
    };
    transaction(()=>{
      run('INSERT INTO boutiques (id,nom,adresse,ville,tva,devise,couleur) VALUES (?,?,?,?,18,"XAF","#16a34a")',
          [boutiqueId, boutique_nom, boutique_adresse||'', boutique_ville||'Brazzaville']);
      run('INSERT INTO utilisateurs (id,boutique_id,login,password_hash,role,nom) VALUES (?,?,?,?,"admin",?)',
          [adminId, boutiqueId, admin_login, hash, admin_nom||admin_login]);
      run('INSERT INTO abonnements (boutique_id,formule,statut,debut,fin,prix_mensuel,limite_utilisateurs) VALUES (?,?,?,?,?,?,?)',
          [boutiqueId,'test','actif',start.toISOString(),end.toISOString(),0,5]);
      run('INSERT INTO app_state (boutique_id,data) VALUES (?,?)',[boutiqueId,JSON.stringify(emptyState)]);
    });
    const token = generateToken({ userId: adminId, boutiqueId, role: 'admin' });
    res.json({ success: true, token, user: { id: adminId, login: admin_login, role: 'admin', nom: admin_nom||admin_login, boutiqueId, boutiqueNom: boutique_nom } });
  } catch(e) {
    if (e.message?.includes('UNIQUE')) return res.status(409).json({ error: 'Identifiant déjà utilisé dans cette boutique' });
    console.error(e); res.status(500).json({ error: 'Erreur serveur: ' + e.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { login, password, boutique_id } = req.body;
  if (!login || !password) return res.status(400).json({ error: 'Identifiant et mot de passe requis' });
  try {
    let user;
    if (boutique_id) {
      user = get('SELECT u.*, b.nom as boutique_nom FROM utilisateurs u JOIN boutiques b ON u.boutique_id=b.id WHERE u.login=? AND u.boutique_id=? AND u.actif=1', [login, boutique_id]);
    } else {
      user = get('SELECT u.*, b.nom as boutique_nom FROM utilisateurs u JOIN boutiques b ON u.boutique_id=b.id WHERE u.login=? AND u.actif=1', [login]);
    }
    if (!user) return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
    const subscription=get('SELECT * FROM abonnements WHERE boutique_id=?',[user.boutique_id]);
    if(subscription?.statut==='suspendu')return res.status(403).json({error:'Commerce suspendu. Contactez Kinta.'});
    if(subscription&&new Date(subscription.fin)<new Date())return res.status(402).json({error:'Abonnement expiré. Renouvelez votre formule Kinta.'});
    const token = generateToken({ userId: user.id, boutiqueId: user.boutique_id, role: user.role });
    res.json({ success: true, token, user: { id: user.id, login: user.login, role: user.role, nom: user.nom||user.login, boutiqueId: user.boutique_id, boutiqueNom: user.boutique_nom }, abonnement:subscription });
  } catch(e) { console.error(e); res.status(500).json({ error: 'Erreur serveur' }); }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const boutique = get('SELECT * FROM boutiques WHERE id = ?', [req.user.boutiqueId]);
  res.json({ user: req.user, boutique });
});

// POST /api/auth/change-password
router.post('/change-password', authMiddleware, async (req, res) => {
  const { old_password, new_password } = req.body;
  if (!old_password || !new_password || new_password.length < 8)
    return res.status(400).json({ error: 'Ancien et nouveau MDP requis (min 8 car.)' });
  const user = get('SELECT * FROM utilisateurs WHERE id = ?', [req.user.id]);
  const ok = await bcrypt.compare(old_password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Ancien mot de passe incorrect' });
  const hash = await bcrypt.hash(new_password, 12);
  run('UPDATE utilisateurs SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ success: true, message: 'Mot de passe changé avec succès' });
});

// GET /api/auth/boutiques — liste pour choix à la connexion
router.get('/boutiques', (req, res) => {
  const boutiques = all('SELECT id, nom, ville FROM boutiques ORDER BY nom');
  res.json({ boutiques });
});

module.exports = router;
