const BASE = 'http://localhost:3001';

async function get(path: string) {
  const res = await fetch(`${BASE}${path}`);
  const json = await res.json();
  console.log(`\n=== GET ${path} (${res.status}) ===`);
  console.log(JSON.stringify(json, null, 2));
  return json;
}

async function post(path: string, body: object) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  console.log(`\n=== POST ${path} (${res.status}) ===`);
  console.log(JSON.stringify(json, null, 2));
  return json;
}

async function run() {
  const tenantsRes = await get('/test-db');
  if (!tenantsRes || tenantsRes.length === 0) {
    console.log('\n[WARN] No tenants found — seeder may not have run yet.');
    return;
  }

  const seedTenant = tenantsRes.find((t: { name: string }) => t.name === 'Acme Corp');
  if (!seedTenant) {
    console.log('\n[WARN] Acme Corp seed tenant not found. Seeder may still be initializing.');
    return;
  }

  const tenantId = seedTenant.id;
  console.log(`\n[INFO] Using tenantId: ${tenantId} (${seedTenant.name})`);

  await get(`/accounts?tenantId=${tenantId}`);
  await get(`/accounts/dashboard-stats?tenantId=${tenantId}`);
  await get(`/deals?tenantId=${tenantId}`);
  await get(`/deals/pipeline-stats?tenantId=${tenantId}`);
  await get(`/interactions?tenantId=${tenantId}`);
  await get(`/interactions/dashboard-recent?tenantId=${tenantId}&limit=5`);
  await get(`/interactions/compliance-flags?tenantId=${tenantId}`);
  await get(`/interactions/count-this-month?tenantId=${tenantId}`);

  console.log('\n✅ All endpoints tested successfully.');
}

run().catch((err) => {
  console.error('\n❌ Test failed:', err.message);
  process.exit(1);
});
