'use strict';

const express = require('express');
const { v4: uuid } = require('uuid');
const { all, get, run, transaction } = require('../../database/schema');
const { adminOnly } = require('../middleware/auth');
const { configurationFor, readProviderBalance } = require('../mobile-money/providers');

const providers = ['mtn', 'airtel'];
const names = { mtn: 'MTN Mobile Money', airtel: 'Airtel Money' };
const kinds = {
  receive: ['in', 'Réception'],
  send: ['out', 'Envoi'],
  deposit: ['in', 'Dépôt'],
  withdrawal: ['out', 'Retrait'],
  fee: ['out', 'Frais']
};
const simulationEnabled = () => process.env.ALLOW_MOBILE_MONEY_SIMULATION === 'true';

function movementAccount(movement) {
  const mode = String(movement.mode || '').toLowerCase();
  if (movement.account && movement.account !== 'mobile') return movement.account;
  if (mode.includes('airtel')) return 'airtel';
  if (mode.includes('mtn')) return 'mtn';
  if (movement.account === 'mobile' || mode.includes('mobile')) return 'mobile';
  if (/virement|banque/.test(mode)) return 'banque';
  return 'caisse';
}

function bookBalance(state, account) {
  return (state.mouvements || []).reduce((balance, movement) => {
    const amount = Number(movement.montant) || 0;
    if (movement.type === 'transfer') {
      const source = movement.sourceAccount || 'caisse';
      const destination = movement.destinationAccount || (/banque/i.test(movement.lib || '') ? 'banque' : 'mobile');
      return balance + (destination === account ? amount : 0) - (source === account ? amount : 0);
    }
    if (movementAccount(movement) !== account) return balance;
    return balance + (movement.type === 'in' ? amount : movement.type === 'out' ? -amount : 0);
  }, 0);
}

function readState(boutiqueId) {
  const row = get('SELECT data,version FROM app_state WHERE boutique_id=?', [boutiqueId]);
  return row ? { state: JSON.parse(row.data), version: row.version } : null;
}

function updateState(boutiqueId, state) {
  run("UPDATE app_state SET data=?,version=version+1,updated_at=datetime('now') WHERE boutique_id=?", [JSON.stringify(state), boutiqueId]);
}

function audit(req, action, details) {
  run('INSERT INTO audit_log (id,boutique_id,user_id,action,details) VALUES (?,?,?,?,?)',
    [uuid(), req.user.boutiqueId, req.user.id, action, JSON.stringify(details)]);
}

function amountValid(amount, allowZero = false) {
  return Number.isSafeInteger(amount) && amount >= (allowZero ? 0 : 1);
}

function walletInfo(boutiqueId, provider, state) {
  const wallet = get('SELECT * FROM mobile_wallets WHERE boutique_id=? AND provider=?', [boutiqueId, provider]);
  const provisioned = simulationEnabled() ? null : configurationFor(boutiqueId, provider);
  return {
    provider,
    mode: wallet?.mode || 'manual',
    phone: wallet?.phone || '',
    balance: wallet?.balance ?? null,
    synced_at: wallet?.synced_at || null,
    book_balance: bookBalance(state, provider),
    api_available: !simulationEnabled() && !!provisioned,
    events: all('SELECT reference,kind,amount,fee,counterparty,occurred_at,balance_after,movement_id FROM mobile_wallet_events WHERE boutique_id=? AND provider=? ORDER BY rowid DESC LIMIT 100', [boutiqueId, provider])
  };
}

function resultFor(boutiqueId) {
  const current = readState(boutiqueId) || { state: {}, version: 0 };
  return {
    ...current,
    simulation_enabled: simulationEnabled(),
    wallets: providers.map(provider => walletInfo(boutiqueId, provider, current.state))
  };
}

function createMovement(req, provider, reference, date, type, amount, label, counterAccount) {
  const movement = {
    id: uuid(), date: date.slice(0, 10), occurredAt: date,
    lib: label + ' - ' + names[provider], type, montant: amount,
    mode: names[provider], account: provider,
    mobileProvider: provider, mobileReference: reference, user: req.user.nom
  };
  if (counterAccount) {
    movement.type = 'transfer';
    movement.sourceAccount = type === 'in' ? counterAccount : provider;
    movement.destinationAccount = type === 'in' ? provider : counterAccount;
    delete movement.account;
  }
  return movement;
}

function protectedMovementsUnchanged(boutiqueId, current, incoming) {
  const ids = new Set(all('SELECT movement_id,fee_movement_id FROM mobile_wallet_events WHERE boutique_id=?', [boutiqueId])
    .flatMap(row => [row.movement_id, row.fee_movement_id]).filter(Boolean));
  if (!ids.size) return true;
  const before = new Map((current.mouvements || []).map(movement => [movement.id, movement]));
  const after = new Map((incoming.mouvements || []).map(movement => [movement.id, movement]));
  return [...ids].every(id => before.has(id) && after.has(id) &&
    JSON.stringify(before.get(id)) === JSON.stringify(after.get(id)));
}

function createRouter(appNow) {
  const router = express.Router();
  router.use(adminOnly);
  router.param('provider', (req, res, next, provider) => {
    if (!providers.includes(provider)) return res.status(404).json({ error: 'Opérateur inconnu' });
    next();
  });

  router.get('/', (req, res) => {
    const result = resultFor(req.user.boutiqueId);
    res.json({ wallets: result.wallets, simulation_enabled: result.simulation_enabled, version: result.version });
  });

  router.put('/:provider', (req, res) => {
    const { provider } = req.params;
    const { mode, phone, initialBalance } = req.body;
    const boutiqueId = req.user.boutiqueId;
    if (!['simulation', 'api'].includes(mode) || typeof phone !== 'string' || !/^\+242\d{9}$/.test(phone))
      return res.status(400).json({ error: 'Mode ou numéro invalide (format +242 suivi de 9 chiffres)' });
    if (mode === 'simulation' && !simulationEnabled())
      return res.status(403).json({ error: 'Simulation réservée au serveur de test' });
    if (mode === 'api') {
      if (simulationEnabled()) return res.status(403).json({ error: 'Le serveur de test utilise uniquement des comptes simulés' });
      const config = configurationFor(boutiqueId, provider);
      if (!config || config.phone !== phone)
        return res.status(400).json({ error: 'Identifiants API absents ou numéro non autorisé dans la configuration serveur' });
    }
    const previous = get('SELECT * FROM mobile_wallets WHERE boutique_id=? AND provider=?', [boutiqueId, provider]);
    if (previous?.mode === mode && previous.phone === phone) return res.json(resultFor(boutiqueId));
    if (previous && previous.mode !== 'manual')
      return res.status(409).json({ error: 'Compte déjà configuré. Déconnectez-le avant de le remplacer.' });
    if (previous?.phone && previous.phone !== phone &&
        get('SELECT reference FROM mobile_wallet_events WHERE boutique_id=? AND provider=? LIMIT 1', [boutiqueId, provider]))
      return res.status(409).json({ error: 'Ce portefeuille contient un historique lié à un autre numéro' });
    const current = readState(boutiqueId);
    if (!current) return res.status(409).json({ error: 'Initialisez les données de la boutique' });
    if (req.body.base_version !== current.version) return res.status(409).json({ error: 'Actualisez les données avant de connecter un compte', code: 'STATE_CONFLICT' });
    const balance = mode === 'simulation' ? initialBalance : null;
    if (mode === 'simulation' && !amountValid(balance, true))
      return res.status(400).json({ error: 'Solde initial invalide' });
    if (mode === 'simulation' && !Number.isSafeInteger(balance - bookBalance(current.state, provider)))
      return res.status(400).json({ error: 'Solde comptable invalide, vérifiez les mouvements existants' });
    const date = appNow(req).toISOString();
    transaction(() => {
      run('INSERT INTO mobile_wallets (boutique_id,provider,phone,mode,balance,synced_at) VALUES (?,?,?,?,?,?) ON CONFLICT(boutique_id,provider) DO UPDATE SET phone=excluded.phone,mode=excluded.mode,balance=excluded.balance,synced_at=excluded.synced_at',
        [boutiqueId, provider, phone, mode, balance, mode === 'simulation' ? date : null]);
      if (mode === 'simulation') {
        const difference = balance - bookBalance(current.state, provider);
        if (difference) {
          const reference = 'OPEN-' + uuid();
          const movement = createMovement(req, provider, reference, date, difference > 0 ? 'in' : 'out', Math.abs(difference), 'Ajustement du solde initial simulé');
          current.state.mouvements = [movement, ...(current.state.mouvements || [])];
          run('INSERT INTO mobile_wallet_events (boutique_id,provider,reference,kind,amount,occurred_at,balance_after,movement_id) VALUES (?,?,?,?,?,?,?,?)',
            [boutiqueId, provider, reference, 'opening', Math.abs(difference), date, balance, movement.id]);
          updateState(boutiqueId, current.state);
        }
      }
      audit(req, 'MOBILE_COMPTE_CONNECTE', { provider, mode });
    });
    res.json(resultFor(boutiqueId));
  });

  router.post('/:provider/disconnect', (req, res) => {
    const boutiqueId = req.user.boutiqueId;
    transaction(() => {
      run("UPDATE mobile_wallets SET mode='manual',balance=NULL,synced_at=NULL WHERE boutique_id=? AND provider=?", [boutiqueId, req.params.provider]);
      audit(req, 'MOBILE_COMPTE_DECONNECTE', { provider: req.params.provider });
    });
    res.json({ wallets: resultFor(boutiqueId).wallets, simulation_enabled: simulationEnabled() });
  });

  router.post('/:provider/sync', async (req, res) => {
    const { provider } = req.params;
    const boutiqueId = req.user.boutiqueId;
    const wallet = get('SELECT * FROM mobile_wallets WHERE boutique_id=? AND provider=?', [boutiqueId, provider]);
    if (!wallet || wallet.mode === 'manual') return res.status(409).json({ error: 'Compte non connecté' });
    if (wallet.mode === 'simulation') {
      if (!simulationEnabled()) return res.status(403).json({ error: 'Simulation désactivée' });
      run('UPDATE mobile_wallets SET synced_at=? WHERE boutique_id=? AND provider=?', [appNow(req).toISOString(), boutiqueId, provider]);
      return res.json({ wallets: resultFor(boutiqueId).wallets, simulation_enabled: true });
    }
    if (simulationEnabled()) return res.status(403).json({ error: 'Connexion réelle désactivée sur le serveur de test' });
    const config = configurationFor(boutiqueId, provider);
    if (!config || config.phone !== wallet.phone) return res.status(409).json({ error: 'Identifiants API non configurés' });
    try {
      const balance = await readProviderBalance(provider, config);
      const latest = get('SELECT mode,phone FROM mobile_wallets WHERE boutique_id=? AND provider=?', [boutiqueId, provider]);
      if (latest?.mode !== 'api' || latest.phone !== wallet.phone)
        return res.status(409).json({ error: 'La connexion a changé pendant la synchronisation' });
      run('UPDATE mobile_wallets SET balance=?,synced_at=? WHERE boutique_id=? AND provider=?', [balance, new Date().toISOString(), boutiqueId, provider]);
      res.json({ wallets: resultFor(boutiqueId).wallets, simulation_enabled: false });
    } catch (_) {
      res.status(502).json({ error: 'Impossible de lire le solde de cet opérateur. Vérifiez les accès API et réessayez.' });
    }
  });

  router.post('/:provider/simulate', (req, res) => {
    if (!simulationEnabled()) return res.status(403).json({ error: 'Simulation réservée au serveur de test' });
    const { provider } = req.params;
    const boutiqueId = req.user.boutiqueId;
    const wallet = get('SELECT * FROM mobile_wallets WHERE boutique_id=? AND provider=?', [boutiqueId, provider]);
    if (wallet?.mode !== 'simulation' || !amountValid(wallet.balance, true)) return res.status(409).json({ error: 'Connectez un compte simulé' });
    const { kind, amount, fee = 0, reference, counterparty = '', matchMovementId = '', counterAccount = '' } = req.body;
    if (typeof kind !== 'string' || !Object.hasOwn(kinds, kind) || !amountValid(amount) || !amountValid(fee, true) ||
        typeof reference !== 'string' || !/^[A-Za-z0-9_-]{1,100}$/.test(reference) || reference.startsWith('OPEN-') ||
        typeof counterparty !== 'string' || counterparty.length > 100 ||
        typeof matchMovementId !== 'string' ||
        (counterAccount && (!['caisse', 'banque'].includes(counterAccount) || !['deposit', 'withdrawal'].includes(kind))) ||
        (matchMovementId && counterAccount))
      return res.status(400).json({ error: 'Données de transaction invalides' });
    const previous = get('SELECT * FROM mobile_wallet_events WHERE boutique_id=? AND provider=? AND reference=?', [boutiqueId, provider, reference]);
    if (previous) {
      const linked = readState(boutiqueId)?.state.mouvements?.find(movement => movement.id === previous.movement_id);
      const linkedCounter = linked?.type === 'transfer' ? (kinds[kind][0] === 'in' ? linked.sourceAccount : linked.destinationAccount) : '';
      if (previous.kind !== kind || previous.amount !== amount || previous.fee !== fee || previous.counterparty !== counterparty ||
          linkedCounter !== counterAccount ||
          (matchMovementId && previous.movement_id !== matchMovementId))
        return res.status(409).json({ error: 'Référence déjà utilisée pour une autre opération' });
      return res.json({ ...resultFor(boutiqueId), duplicate: true });
    }
    const current = readState(boutiqueId);
    if (!current) return res.status(409).json({ error: 'Données de la boutique indisponibles' });
    if (req.body.base_version !== current.version) return res.status(409).json({ error: 'Actualisez les données avant de synchroniser', code: 'STATE_CONFLICT' });
    const [direction, label] = kinds[kind];
    const balance = wallet.balance + (direction === 'in' ? amount : -amount) - fee;
    if (!amountValid(balance, true)) return res.status(409).json({ error: 'Solde Mobile Money insuffisant' });
    if (counterAccount && direction === 'in' && bookBalance(current.state, counterAccount) < amount)
      return res.status(409).json({ error: 'Solde du compte source insuffisant' });
    const date = appNow(req).toISOString();
    const movements = current.state.mouvements || [];
    let movement = movements.find(item => item.id === matchMovementId);
    if (matchMovementId) {
      const matched = get('SELECT reference FROM mobile_wallet_events WHERE boutique_id=? AND (movement_id=? OR fee_movement_id=?)', [boutiqueId, matchMovementId, matchMovementId]);
      if (!movement || matched || movementAccount(movement) !== provider || movement.type !== direction || Number(movement.montant) !== amount)
        return res.status(409).json({ error: 'Mouvement incompatible ou déjà rapproché' });
      movement.mobileProvider = provider;
      movement.mobileReference = reference;
    } else {
      movement = createMovement(req, provider, reference, date, direction, amount, label, counterAccount);
      movements.unshift(movement);
    }
    let feeMovement = null;
    if (fee) {
      feeMovement = createMovement(req, provider, reference, date, 'out', fee, 'Frais de transaction');
      movements.unshift(feeMovement);
    }
    current.state.mouvements = movements;
    transaction(() => {
      run('INSERT INTO mobile_wallet_events (boutique_id,provider,reference,kind,amount,fee,counterparty,occurred_at,balance_after,movement_id,fee_movement_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        [boutiqueId, provider, reference, kind, amount, fee, counterparty, date, balance, movement.id, feeMovement?.id || null]);
      run('UPDATE mobile_wallets SET balance=?,synced_at=? WHERE boutique_id=? AND provider=?', [balance, date, boutiqueId, provider]);
      updateState(boutiqueId, current.state);
      audit(req, 'MOBILE_TRANSACTION_SIMULEE', { provider, reference, kind, amount, fee, matched: !!matchMovementId });
    });
    res.json(resultFor(boutiqueId));
  });
  return router;
}

module.exports = { createRouter, protectedMovementsUnchanged };
