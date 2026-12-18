'use strict';

// Credentials are provisioned on the server, separately for each shop.
function configurationFor(boutiqueId, provider, env = process.env) {
  let accounts;
  try {
    accounts = JSON.parse(env.KINTA_MOBILE_MONEY_ACCOUNTS || '{}');
  } catch (_) {
    throw new Error('Configuration des comptes Mobile Money invalide');
  }
  if (!accounts || !Object.hasOwn(accounts, boutiqueId)) return null;
  const account = accounts[boutiqueId]?.[provider];
  if (!account || typeof account.phone !== 'string') return null;
  const required = provider === 'mtn'
    ? ['apiUser', 'apiKey', 'subscriptionKey', 'targetEnvironment']
    : ['clientId', 'clientSecret'];
  return required.every(key => typeof account[key] === 'string' && account[key].trim()) ? account : null;
}

async function requestJson(fetcher, url, options) {
  const response = await fetcher(url, {
    ...options,
    signal: AbortSignal.timeout(12000),
    redirect: 'error'
  });
  if (!response.ok) throw new Error('L’opérateur a refusé la requête (HTTP ' + response.status + ')');
  return response.json();
}

function validateBalance(amount, currency) {
  const balance = Number(amount);
  if (amount === null || amount === undefined || amount === '' ||
      !Number.isSafeInteger(balance) || balance < 0 || currency !== 'XAF') {
    throw new Error('Solde ou devise non valide. Un compte en FCFA (XAF) est requis.');
  }
  return balance;
}

async function readMtnBalance(account, fetcher = fetch) {
  const base = 'https://momoapi.momo.africa';
  const product = account.product === 'disbursement' ? 'disbursement' : 'collection';
  const subscription = { 'Ocp-Apim-Subscription-Key': account.subscriptionKey };
  const token = await requestJson(fetcher, base + '/' + product + '/token/', {
    method: 'POST',
    headers: {
      ...subscription,
      Authorization: 'Basic ' + Buffer.from(account.apiUser + ':' + account.apiKey).toString('base64')
    }
  });
  if (!token.access_token) throw new Error('Authentification MTN non confirmée');
  const result = await requestJson(fetcher, base + '/' + product + '/v1_0/account/balance', {
    headers: {
      ...subscription,
      Authorization: 'Bearer ' + token.access_token,
      'X-Target-Environment': account.targetEnvironment
    }
  });
  return validateBalance(result.availableBalance, result.currency);
}

async function readAirtelBalance(account, fetcher = fetch) {
  const base = 'https://openapi.airtel.africa';
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Country': 'CG', 'X-Currency': 'XAF' };
  const token = await requestJson(fetcher, base + '/auth/oauth2/token', {
    method: 'POST', headers,
    body: JSON.stringify({ client_id: account.clientId, client_secret: account.clientSecret, grant_type: 'client_credentials' })
  });
  if (!token.access_token) throw new Error('Authentification Airtel non confirmée');
  const result = await requestJson(fetcher, base + '/standard/v1/users/balance', {
    headers: { ...headers, Authorization: 'Bearer ' + token.access_token }
  });
  if (result.status?.success === false) throw new Error('Consultation du solde Airtel refusée');
  const data = result.data?.wallet || result.data;
  return validateBalance(data?.balance, data?.currency);
}

async function readProviderBalance(provider, account, fetcher = fetch) {
  return provider === 'mtn' ? readMtnBalance(account, fetcher) : readAirtelBalance(account, fetcher);
}

module.exports = { configurationFor, readProviderBalance };
