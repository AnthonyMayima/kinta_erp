'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const port = 43127;
const baseUrl = `http://127.0.0.1:${port}`;
const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'kinta-test-'));
const dbPath = path.join(testDirectory, 'test.db');
let server;

async function request(endpoint, options = {}) {
  const response = await fetch(baseUrl + endpoint, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json();
  return { response, data };
}

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(baseUrl + '/health');
      if (response.ok) return;
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Le serveur de test ne démarre pas');
}

test.before(async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      DB_PATH: dbPath,
      NODE_ENV: 'test',
      ALLOW_BOUTIQUE_REGISTRATION: 'true',
      ALLOW_TEST_CLOCK: 'true',
      ALLOW_MOBILE_MONEY_SIMULATION: 'true',
      JWT_SECRET: 'kinta-integration-test-secret'
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  await waitForServer();
});

test('synchronise séparément les portefeuilles et rapproche les ventes sans doublon', async () => {
  const registered = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ boutique_nom: 'Test Mobile Money', admin_login: 'wallet-admin', admin_password: 'wallet-1234' })
  });
  assert.equal(registered.response.status, 200);
  const headers = { Authorization: 'Bearer ' + registered.data.token };
  const put = (endpoint, body) => request(endpoint, { method: 'PUT', headers, body: JSON.stringify(body) });
  const post = (endpoint, body) => request(endpoint, { method: 'POST', headers, body: JSON.stringify(body) });
  const wallets = '/api/mobile-money';
  const initial = await request('/api/state', { headers });
  const state = initial.data.state;
  state.produits.push({ id: 'MOBILE-ITEM', nom: 'Produit', stk: 10, pv: 5000, pa: 2000 });
  state.mouvements.push({ id: 'CASH-OPEN', type: 'in', montant: 100000, mode: 'Espèces', date: '2026-02-01' });
  const saved = await put('/api/state', { state, base_version: initial.data.version });
  let version = saved.data.version;
  const connected = await put(wallets + '/mtn', { phone: '+242061234567', mode: 'simulation', initialBalance: 150000, base_version: version });
  assert.equal(connected.response.status, 200);
  version = connected.data.version;
  const airtel = await put(wallets + '/airtel', { phone: '+242051234567', mode: 'simulation', initialBalance: 20000, base_version: version });
  assert.equal(airtel.response.status, 200);
  version = airtel.data.version;
  const receive = { kind: 'receive', amount: 25000, fee: 0, reference: 'MTN-001', base_version: version };
  const received = await post(wallets + '/mtn/simulate', receive);
  assert.equal(received.response.status, 200);
  assert.equal(received.data.wallets[0].balance, 175000);
  assert.equal(received.data.wallets[0].book_balance, 175000);
  assert.equal(received.data.wallets[1].balance, 20000);
  const repeated = await post(wallets + '/mtn/simulate', receive);
  assert.equal(repeated.data.duplicate, true);
  assert.equal(repeated.data.version, received.data.version);
  assert.equal(repeated.data.state.mouvements.length, received.data.state.mouvements.length);
  const changed = await post(wallets + '/mtn/simulate', { ...receive, amount: 1 });
  assert.equal(changed.response.status, 409);
  version = received.data.version;
  const sent = await post(wallets + '/mtn/simulate', { kind: 'send', amount: 10000, fee: 500, reference: 'MTN-002', base_version: version });
  assert.equal(sent.data.wallets[0].balance, 164500);
  version = sent.data.version;
  const deposited = await post(wallets + '/mtn/simulate', { kind: 'deposit', amount: 50000, counterAccount: 'caisse', reference: 'MTN-003', base_version: version });
  assert.equal(deposited.data.wallets[0].balance, 214500);
  assert.equal(deposited.data.state.mouvements[0].type, 'transfer');
  version = deposited.data.version;
  const withdrawn = await post(wallets + '/mtn/simulate', { kind: 'withdrawal', amount: 15000, counterAccount: 'caisse', reference: 'MTN-004', base_version: version });
  assert.equal(withdrawn.data.wallets[0].balance, 199500);
  version = withdrawn.data.version;
  assert.equal((await post(wallets + '/mtn/simulate', { kind: 'send', amount: 9999999, reference: 'MTN-005', base_version: version })).response.status, 409);
  assert.equal((await post('/api/caisse/ouvrir', { fonds_initial: 0 })).response.status, 200);
  const sale = await post('/api/caisse/ventes', { mode: 'Mobile Money (MTN)', lignes: [{ produit_id: 'MOBILE-ITEM', quantite: 1 }] });
  assert.equal(sale.response.status, 200);
  assert.equal(sale.data.session.ventes_mobile, 5000);
  const saleMovement = sale.data.state.mouvements[0].id;
  const matched = await post(wallets + '/mtn/simulate', { kind: 'receive', amount: 5000, reference: 'MTN-006', matchMovementId: saleMovement, base_version: sale.data.version });
  assert.equal(matched.response.status, 200);
  assert.equal(matched.data.state.mouvements.length, sale.data.state.mouvements.length);
  assert.equal(matched.data.wallets[0].balance, 204500);
  assert.equal(matched.data.wallets[0].book_balance, 204500);
  const deleteAttempt = matched.data.state;
  deleteAttempt.mouvements = deleteAttempt.mouvements.filter(movement => movement.id !== saleMovement);
  assert.equal((await put('/api/state', { state: deleteAttempt, base_version: matched.data.version })).response.status, 409);
  const other = await request('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ boutique_nom: 'Autre boutique', admin_login: 'other-wallet-admin', admin_password: 'other-1234' })
  });
  const otherWallets = await request(wallets, { headers: { Authorization: 'Bearer ' + other.data.token } });
  assert.equal(otherWallets.data.wallets[0].balance, null);
  assert.equal(otherWallets.data.wallets[0].events.length, 0);
  const cashier = await post('/api/users', { login: 'wallet-cashier', password: 'cashier-1234', role: 'caissier' });
  assert.equal(cashier.response.status, 200);
  const login = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ login: 'wallet-cashier', password: 'cashier-1234' }) });
  assert.equal((await request(wallets, { headers: { Authorization: 'Bearer ' + login.data.token } })).response.status, 403);
});

test.after(() => {
  if (server) server.kill();
  try { fs.rmSync(testDirectory,{recursive:true,force:true}); } catch (_) {}
});

test('protège les parcours critiques de création, synchronisation et caisse', async () => {
  const weak = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ boutique_nom: 'Test', admin_login: 'admin', admin_password: '123456' })
  });
  assert.equal(weak.response.status, 400);

  const registered = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ boutique_nom: 'Boutique Test', admin_login: 'admin', admin_password: 'test-1234' })
  });
  assert.equal(registered.response.status, 200);
  const headers = { Authorization: `Bearer ${registered.data.token}` };

  const clock = await request('/api/test-clock', {
    method: 'PUT', headers,
    body: JSON.stringify({ datetime: '2026-02-14T10:30:00.000Z' })
  });
  assert.equal(clock.response.status, 200);
  assert.equal(clock.data.active, true);
  assert.match(clock.data.now, /^2026-02-14T10:30:/);

  const initial = await request('/api/state', { headers });
  assert.equal(initial.data.version, 0);
  const state = initial.data.state;
  state.produits.push({ id: 'P-TEST', nom: 'Produit test', stk: 5, pv: 1000, pa: 600 });
  state.clients.push({id:'C-TEST',nom:'Client crédit',solde:0,credit:1500});

  const saved = await request('/api/state', {
    method: 'PUT', headers,
    body: JSON.stringify({ state, base_version: 0 })
  });
  assert.equal(saved.response.status, 200);
  assert.equal(saved.data.version, 1);

  const stale = await request('/api/state', {
    method: 'PUT', headers,
    body: JSON.stringify({ state, base_version: 0 })
  });
  assert.equal(stale.response.status, 409);
  assert.equal(stale.data.code, 'STATE_CONFLICT');
  assert.equal((await request('/api/state',{method:'PUT',headers,body:JSON.stringify({state})})).response.status,400);

  const opened = await request('/api/caisse/ouvrir', {
    method: 'POST', headers, body: JSON.stringify({ fonds_initial: 5000 })
  });
  assert.equal(opened.response.status, 200);

  const excessiveDiscount = await request('/api/caisse/ventes', {
    method: 'POST', headers,
    body: JSON.stringify({ remise: 1001, lignes: [{ produit_id: 'P-TEST', quantite: 1 }] })
  });
  assert.equal(excessiveDiscount.response.status, 400);

  const sell=body=>request('/api/caisse/ventes',{method:'POST',headers,body:JSON.stringify({lignes:[{produit_id:'P-TEST',quantite:1}],...body})});
  assert.equal((await sell({lignes:[{produit_id:'P-TEST',quantite:3},{produit_id:'P-TEST',quantite:3}]})).response.status,409);
  assert.equal((await sell({mode:'Crédit'})).response.status,400);
  const credit=await sell({mode:'Crédit',client_id:'C-TEST'});
  assert.equal(credit.response.status,200);
  assert.equal(credit.data.ticket.statut,'À crédit');
  assert.equal(credit.data.ticket.caissier,'admin');
  assert.equal(credit.data.state.clients.find(c=>c.id==='C-TEST').solde,1000);
  assert.equal(credit.data.state.mouvements.length,state.mouvements.length);
  assert.equal(credit.data.session.ventes_especes,0);
  assert.equal(credit.data.state.produits.find(p=>p.id==='P-TEST').stk,4);
  assert.equal((await sell({mode:'Crédit',client_id:'C-TEST'})).response.status,409);
  const user=await request('/api/users',{method:'POST',headers,body:JSON.stringify({login:'cashier-test',password:'cashier-1234',role:'caissier',nom:'Caisse secondaire'})});
  assert.equal(user.response.status,200);
  const login=await request('/api/auth/login',{method:'POST',body:JSON.stringify({login:'cashier-test',password:'cashier-1234'})});
  assert.equal(login.response.status,200);
  const cashierHeaders={Authorization:`Bearer ${login.data.token}`};
  const second=await request('/api/caisse/ouvrir',{method:'POST',headers:cashierHeaders,body:JSON.stringify({fonds_initial:200})});
  assert.equal(second.response.status,200);
  const cashBody=JSON.stringify({request_id:'cash-test-1',mode:'Espèces',lignes:[{produit_id:'P-TEST',quantite:1}]});
  const cashSale=await request('/api/caisse/ventes',{method:'POST',headers:cashierHeaders,body:cashBody});
  assert.equal(cashSale.data.ticket.caissier,'Caisse secondaire');
  assert.notEqual(cashSale.data.ticket.sessionId,credit.data.ticket.sessionId);
  assert.equal(cashSale.data.state.produits[0].pa,undefined);
  assert.equal(cashSale.data.ticket.lignes[0].unitCost,undefined);
  assert.equal(cashSale.data.state.employes,undefined);
  const retry=await request('/api/caisse/ventes',{method:'POST',headers:cashierHeaders,body:cashBody});
  assert.equal(retry.data.ticket.id,cashSale.data.ticket.id);
  assert.equal(retry.data.session.nombre_ventes,1);
  assert.equal(retry.data.state.produits[0].stk,3);
  assert.equal(retry.data.ticket.lignes[0].unitCost,undefined);
  assert.equal((await request('/api/state',{method:'PUT',headers:cashierHeaders,body:JSON.stringify({state,base_version:retry.data.version})})).response.status,403);
  assert.equal((await request('/api/employes',{headers:cashierHeaders})).response.status,403);
  const denied=await request('/api/caisse/cloturer',{method:'POST',headers:cashierHeaders,body:JSON.stringify({session_id:opened.data.session.id,especes_comptees:5000})});
  assert.equal(denied.response.status,403);
  const closed=await request('/api/caisse/cloturer',{method:'POST',headers,body:JSON.stringify({session_id:second.data.session.id,especes_comptees:1200})});
  assert.equal(closed.response.status,200);
  assert.equal(closed.data.rapport_z.caissier,'Caisse secondaire');
  assert.equal(closed.data.rapport_z.ecart,0);
  const own=await request('/api/caisse/session',{headers});
  assert.equal(own.data.session.id,opened.data.session.id);
  const persisted=await request('/api/state',{headers});
  assert.equal(persisted.data.state.clients.find(c=>c.id==='C-TEST').solde,1000);

  const resetClock = await request('/api/test-clock', {
    method: 'PUT', headers, body: JSON.stringify({ reset: true })
  });
  assert.equal(resetClock.data.active, false);
  assert.equal((await request('/api/test-clock',{headers})).data.active,false);
});
