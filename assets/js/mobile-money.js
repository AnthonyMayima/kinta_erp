'use strict';

const walletNames = { mtn: 'MTN Mobile Money', airtel: 'Airtel Money' };
const walletPortals = {
  mtn: 'https://developer-af.momo.africa/',
  airtel: 'https://developers.airtel.cg/home'
};
const walletKindLabels = { opening: 'Solde initial', receive: 'Réception', send: 'Envoi', deposit: 'Dépôt', withdrawal: 'Retrait', fee: 'Frais' };
let mobileWallets = {};
let walletSimulationEnabled = false;
let selectedWallet = 'mtn';
let walletBusy = false;
let walletRefresh = null;
let automaticWalletRead = false;

function walletStatus(wallet) {
  if (!wallet || wallet.mode === 'manual') return 'Non connecté';
  if (wallet.mode === 'simulation') return 'Simulation · ' + wallet.phone;
  return (wallet.balance === null ? 'En attente de vérification' : 'Compte API · ' + wallet.phone);
}

function walletTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(LOCALE) : '—';
}

function renderMobileWalletCards() {
  if (CU?.role !== 'admin') return;
  const balances = treasuryBalances();
  let available = Object.values(balances).reduce((total, balance) => total + balance, 0);
  for (const provider of Object.keys(walletNames)) {
    const wallet = mobileWallets[provider];
    const book = balances[provider];
    const connected = wallet && wallet.mode !== 'manual' && wallet.balance !== null;
    sg('settings-' + provider + '-status', walletStatus(wallet));
    sg('cpt-' + provider, money(connected ? wallet.balance : book));
    const cardStatus = connected
      ? (wallet.mode === 'simulation' ? 'Solde simulé' : 'Solde opérateur') + ' · ' + walletTimestamp(wallet.synced_at)
      : 'Solde comptable · ' + walletStatus(wallet);
    sg('cpt-' + provider + '-status', cardStatus + (connected && wallet.balance !== book ? ' · Écart ' + money(wallet.balance - book) : ''));
    g('cpt-' + provider)?.classList.toggle('amount-neg', (connected ? wallet.balance : book) < 0);
    if (connected) available += wallet.balance - book;
  }
  sg('tr-dispo', money(available));
  g('tr-dispo')?.classList.toggle('amount-neg', available < 0);
}

function acceptWalletResult(result, applyState = false) {
  mobileWallets = Object.fromEntries(result.wallets.map(wallet => [wallet.provider, wallet]));
  walletSimulationEnabled = result.simulation_enabled;
  if (applyState && result.state) {
    const users = db.settings.users;
    db = mergeServerState(result.state);
    if (users) db.settings.users = users;
    STATE_VERSION = Number(result.version);
    lastSavedState = JSON.stringify(safeState());
    try { localStorage.setItem(userStoreKey(), lastSavedState); } catch (_) {}
    if (g('page-tresorerie')?.classList.contains('on')) renderTreso();
    updateKPIs();
  }
  renderMobileWalletCards();
}

async function loadMobileWallets() {
  if (!API_TOKEN || CU?.role !== 'admin') return false;
  if (walletRefresh) return walletRefresh;
  walletRefresh = (async () => {
    try {
      const result = await apiCall('GET', '/mobile-money');
      if (!walletBusy && !pendingSave && result.version !== STATE_VERSION && JSON.stringify(safeState()) === lastSavedState) {
        const current = await apiCall('GET', '/state');
        if (!walletBusy && !pendingSave && JSON.stringify(safeState()) === lastSavedState) {
          acceptWalletResult({ ...result, state: current.state, version: current.version }, true);
          return true;
        }
      }
      acceptWalletResult(result);
      return true;
    } catch (_) {
      return false;
    }
  })();
  try { return await walletRefresh; } finally { walletRefresh = null; }
}

function walletReference() {
  return 'SIM-' + (globalThis.crypto?.randomUUID?.() || uid() + Date.now());
}

function renderWalletPanel(resetForm = false) {
  const wallet = mobileWallets[selectedWallet];
  if (!wallet) return;
  const connected = wallet.mode !== 'manual';
  const book = treasuryBalances()[selectedWallet];
  sg('wallet-title', walletNames[selectedWallet]);
  sg('wallet-panel-status', walletStatus(wallet) + (wallet.synced_at ? ' · Dernière lecture : ' + walletTimestamp(wallet.synced_at) : ''));
  sg('wallet-provider-balance', wallet.balance === null ? '—' : money(wallet.balance));
  sg('wallet-book-balance', money(book));
  sg('wallet-difference', wallet.balance === null ? '—' : money(wallet.balance - book));
  g('wallet-difference').classList.toggle('amount-neg', wallet.balance !== null && wallet.balance !== book);
  g('wallet-connect-form').hidden = connected;
  g('wallet-connected-actions').hidden = !connected;
  g('wallet-simulation-form').hidden = wallet.mode !== 'simulation' || !walletSimulationEnabled;
  g('wallet-initial').closest('.fg').hidden = !walletSimulationEnabled;
  g('wallet-initial').disabled = !walletSimulationEnabled;
  g('wallet-connect-button').disabled = !walletSimulationEnabled && !wallet.api_available;
  g('wallet-connect-button').textContent = walletSimulationEnabled ? 'Connecter en simulation' : 'Connecter le compte API';
  g('wallet-portal').href = walletPortals[selectedWallet];
  sg('wallet-config-note', walletSimulationEnabled
    ? 'Compte fictif · aucun mouvement d’argent réel.'
    : wallet.api_available ? 'Identifiants API configurés sur le serveur.' : 'Accès opérateur requis. Identifiants à configurer sur le serveur.');
  if (resetForm) {
    g('wallet-phone').value = wallet.phone || '';
    g('wallet-initial').value = String(Math.max(0, book));
    g('wallet-kind').value = 'receive';
    g('wallet-amount').value = '';
    g('wallet-fee').value = '0';
    g('wallet-counterparty').value = '';
    g('wallet-reference').value = walletReference();
    g('wallet-counter-account').value = '';
  }
  g('wallet-event-rows').innerHTML = wallet.events.map(event => {
    const sign = ['send', 'withdrawal', 'fee'].includes(event.kind) ? '-' : event.kind === 'opening' ? '' : '+';
    const color = sign === '-' ? 'amount-neg' : sign === '+' ? 'amount-pos' : '';
    return '<tr><td>' + esc(walletTimestamp(event.occurred_at)) + '<small class="wallet-event-ref">' + esc(event.reference) + '</small></td>' +
      '<td>' + esc(walletKindLabels[event.kind] || event.kind) + (event.counterparty ? '<small class="wallet-event-ref">' + esc(event.counterparty) + '</small>' : '') + '</td>' +
      '<td class="mono ' + color + '">' + sign + money(event.amount) + '</td><td class="mono">' + money(event.fee) + '</td><td class="mono">' + money(event.balance_after) + '</td></tr>';
  }).join('') || emptyR(5, 'Aucune transaction synchronisée');
  updateWalletMatchOptions();
}

async function openMobileWallet(provider) {
  if (CU?.role !== 'admin' || !Object.hasOwn(walletNames, provider) || walletBusy || automaticWalletRead) return;
  selectedWallet = provider;
  if (!await loadMobileWallets()) {
    toast('Impossible de charger les comptes Mobile Money', 'red');
    return;
  }
  renderWalletPanel(true);
  openM('m-mobile-wallet');
}

function updateWalletMatchOptions() {
  const select = g('wallet-match');
  if (!select) return;
  const kind = g('wallet-kind').value;
  const internal = ['deposit', 'withdrawal'].includes(kind);
  g('wallet-counter-wrap').hidden = !internal;
  if (!internal) g('wallet-counter-account').value = '';
  const selected = select.value;
  const amount = Number(g('wallet-amount').value);
  const direction = ['receive', 'deposit'].includes(kind) ? 'in' : 'out';
  const matched = new Set((mobileWallets[selectedWallet]?.events || []).map(event => event.movement_id));
  const candidates = (db.mouvements || []).filter(movement =>
    movement.type === direction && Number(movement.montant) === amount &&
    treasuryMovementAccounts(movement).account === selectedWallet &&
    !movement.mobileReference && !matched.has(movement.id));
  select.replaceChildren(new Option('Créer un nouveau mouvement', ''), ...candidates.map(movement =>
    new Option(fmtDate(movement.date) + ' · ' + movement.lib + ' · ' + money(movement.montant), movement.id)));
  if (candidates.some(movement => movement.id === selected)) select.value = selected;
}

async function walletAction(action, { applyState = false, resetForm = false, flush = false } = {}) {
  if (walletBusy || automaticWalletRead) {
    toast('Une synchronisation est en cours', 'amber');
    return false;
  }
  walletBusy = true;
  const buttons = [...g('m-mobile-wallet').querySelectorAll('button:not(.modal-close)')];
  const previouslyDisabled = buttons.map(button => button.disabled);
  buttons.forEach(button => { button.disabled = true; });
  try {
    if (flush && !await persistServer()) return false;
    const result = await action();
    acceptWalletResult(result, applyState);
    buttons.forEach((button, index) => { button.disabled = previouslyDisabled[index]; });
    renderWalletPanel(resetForm);
    return true;
  } catch (error) {
    toast(error.message, 'red');
    return false;
  } finally {
    walletBusy = false;
    buttons.forEach((button, index) => { button.disabled = previouslyDisabled[index]; });
    g('wallet-connect-button').disabled = !walletSimulationEnabled && !mobileWallets[selectedWallet]?.api_available;
  }
}

async function connectMobileWallet(event) {
  event.preventDefault();
  const phone = g('wallet-phone').value.trim().replace(/\s/g, '');
  const initialBalance = Number(g('wallet-initial').value);
  const mode = walletSimulationEnabled ? 'simulation' : 'api';
  if (await walletAction(() => apiCall('PUT', '/mobile-money/' + selectedWallet, { phone, initialBalance, mode, base_version: STATE_VERSION }), { applyState: true, resetForm: true, flush: true })) {
    toast(mode === 'simulation' ? 'Compte simulé connecté' : 'Compte configuré. Vérifiez le solde.', 'green');
    if (mode === 'api') await syncMobileWallet();
  }
}

async function syncMobileWallet() {
  if (await walletAction(() => apiCall('POST', '/mobile-money/' + selectedWallet + '/sync', {}))) {
    toast('Solde actualisé', 'green');
  }
}

function disconnectMobileWallet() {
  confirmDo('Déconnecter ce compte ? Les mouvements enregistrés seront conservés.', async () => {
    if (await walletAction(() => apiCall('POST', '/mobile-money/' + selectedWallet + '/disconnect', {}), { resetForm: true }))
      toast('Compte déconnecté', 'green');
  });
}

async function simulateMobileWallet(event) {
  event.preventDefault();
  const payload = {
    kind: g('wallet-kind').value,
    amount: Number(g('wallet-amount').value),
    fee: Number(g('wallet-fee').value),
    reference: g('wallet-reference').value.trim(),
    counterparty: g('wallet-counterparty').value.trim(),
    matchMovementId: g('wallet-match').value,
    counterAccount: g('wallet-counter-wrap').hidden ? '' : g('wallet-counter-account').value
  };
  if (payload.matchMovementId && payload.counterAccount) {
    toast('Choisissez un rapprochement ou une contrepartie interne', 'red');
    return;
  }
  if (await walletAction(() => apiCall('POST', '/mobile-money/' + selectedWallet + '/simulate', { ...payload, base_version: STATE_VERSION }), { applyState: true, resetForm: true, flush: true }))
    toast('Transaction simulée synchronisée', 'green');
}

// Read the latest wallet snapshots when the admin opens a relevant page.
document.querySelectorAll('.sb-item[data-p="tresorerie"],.sb-item[data-p="parametres"]').forEach(item => {
  item.addEventListener('click', () => { loadMobileWallets(); });
});

const walletPageObserver = new MutationObserver(() => {
  if (!walletBusy && CU?.role === 'admin' &&
      (g('page-tresorerie')?.classList.contains('on') || g('page-parametres')?.classList.contains('on'))) {
    loadMobileWallets();
  }
});
for (const id of ['page-tresorerie', 'page-parametres']) {
  if (g(id)) walletPageObserver.observe(g(id), { attributes: true, attributeFilter: ['class'] });
}

setInterval(async () => {
  if (automaticWalletRead || walletBusy || CU?.role !== 'admin' || !API_TOKEN || document.hidden) return;
  if (!g('page-tresorerie')?.classList.contains('on') && !g('page-parametres')?.classList.contains('on')) return;
  automaticWalletRead = true;
  try {
    if (!await loadMobileWallets()) return;
    for (const wallet of Object.values(mobileWallets)) {
        if (wallet.mode !== 'api') continue;
      try { acceptWalletResult(await apiCall('POST', '/mobile-money/' + wallet.provider + '/sync', {})); }
      catch (_) { /* Retain the last confirmed balance and timestamp. */ }
    }
  } finally { automaticWalletRead = false; }
}, 60000);
