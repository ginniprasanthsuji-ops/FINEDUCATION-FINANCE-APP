'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc } = require('firebase/firestore');

let env;
test.before(async () => {
  const rules = fs.readFileSync(path.join(__dirname, '../../firestore.rules'), 'utf8');
  env = await initializeTestEnvironment({
    projectId: 'demo-fineducation-rules',
    firestore: { rules, host: '127.0.0.1', port: 8080 }
  });
});
test.after(async () => { if (env) await env.cleanup(); });

test('public market-data collections are readable without authentication', async () => {
  await env.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'publicData', 'marketTicker'), { sample: true });
    await setDoc(doc(context.firestore(), 'mandiRates', 'sample'), { sample: true });
    await setDoc(doc(context.firestore(), 'weatherCache', 'tekkali'), { sample: true });
    await setDoc(doc(context.firestore(), 'fuelPrices', 'tekkali'), { sample: true });
    await setDoc(doc(context.firestore(), 'mandiLookups', 'state-andhra'), { sample: true });
  });
  const db = env.unauthenticatedContext().firestore();
  for (const pathName of ['publicData/marketTicker','mandiRates/sample','weatherCache/tekkali','fuelPrices/tekkali','mandiLookups/state-andhra']) {
    await assertSucceeds(getDoc(doc(db, pathName)));
  }
});

test('clients cannot write to any public market-data collection, including authenticated users', async () => {
  const db = env.authenticatedContext('test-user').firestore();
  for (const pathName of ['publicData/marketTicker','mandiRates/sample','weatherCache/tekkali','fuelPrices/tekkali','mandiLookups/state-andhra']) {
    await assertFails(setDoc(doc(db, pathName), { forged: true }));
  }
});

test('all other collections are denied by default', async () => {
  const db = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'adminCommissions', 'private')));
  await assertFails(setDoc(doc(db, 'adminCommissions', 'private'), { value: 1 }));
});
