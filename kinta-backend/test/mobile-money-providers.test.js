'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { configurationFor, readProviderBalance } = require('../src/mobile-money/providers');

function mockFetch(...responses) {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => responses.shift() };
  };
  return { fetcher, calls };
}

test('les accès opérateurs sont isolés par boutique', () => {
  const mtn = { phone: '+242061234567', apiUser: 'user', apiKey: 'key', subscriptionKey: 'subscription', targetEnvironment: 'approved-environment' };
  const env = { KINTA_MOBILE_MONEY_ACCOUNTS: JSON.stringify({ shop1: { mtn } }) };
  assert.deepEqual(configurationFor('shop1', 'mtn', env), mtn);
  assert.equal(configurationFor('shop2', 'mtn', env), null);
  assert.equal(configurationFor('shop1', 'airtel', env), null);
});

test('MTN lit le solde XAF du compte autorisé, en lecture seule', async () => {
  const { fetcher, calls } = mockFetch({ access_token: 'token' }, { availableBalance: '175000.00', currency: 'XAF' });
  const result = await readProviderBalance('mtn', { apiUser: 'u', apiKey: 'k', subscriptionKey: 's', targetEnvironment: 'approved' }, fetcher);
  assert.equal(result, 175000);
  assert.match(calls[0].url, /collection\/token\/$/);
  assert.match(calls[1].url, /collection\/v1_0\/account\/balance$/);
  assert.equal(calls[1].options.headers['X-Target-Environment'], 'approved');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer token');
});

test('Airtel utilise le pays CG, et rejette une devise ou un solde inattendus', async () => {
  const { fetcher, calls } = mockFetch({ access_token: 'token' }, { data: { balance: '25000', currency: 'XAF' }, status: { success: true } });
  assert.equal(await readProviderBalance('airtel', { clientId: 'id', clientSecret: 'secret' }, fetcher), 25000);
  assert.equal(calls[1].options.headers['X-Country'], 'CG');
  assert.equal(calls[1].options.headers['X-Currency'], 'XAF');
  const invalid = mockFetch({ access_token: 'token' }, { availableBalance: '100', currency: 'EUR' });
  await assert.rejects(readProviderBalance('mtn', { apiUser: 'u', apiKey: 'k', subscriptionKey: 's', targetEnvironment: 'approved' }, invalid.fetcher), /devise/);
});
