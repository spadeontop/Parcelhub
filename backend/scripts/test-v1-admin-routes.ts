import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin123!";

async function req(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, headers: res.headers };
}

async function main() {
  console.log(`Testing Admin API at ${BASE_URL}...`);

  // 1. Unauthenticated access must fail with 401
  const unauth = await req("/api/v1/admin/me");
  assert.equal(unauth.status, 401, "Expected 401 for unauthenticated /me");

  // 2. Login
  const login = await req("/api/v1/admin/login", {
    method: "POST",
    body: JSON.stringify({ identifier: ADMIN_USERNAME, password: ADMIN_PASSWORD }),
  });
  assert.equal(login.status, 200, `Expected 200 on login, got ${login.status}: ${JSON.stringify(login.json)}`);
  const token = login.json.authToken as string;
  assert.ok(token, "Expected authToken in login response");

  const authHeaders = { Authorization: `Bearer ${token}` };

  // 3. /me
  const me = await req("/api/v1/admin/me", { headers: authHeaders });
  assert.equal(me.status, 200);
  assert.equal(me.json.admin.username, ADMIN_USERNAME);

  // 4. Dashboard
  const dash = await req("/api/v1/admin/dashboard", { headers: authHeaders });
  assert.equal(dash.status, 200);
  assert.equal(dash.json.kpis.todayNetCash.series.length, 7);

  // 5. Orders, Staff, Customers, Reconciliation, Audit Logs, AI Config & Logs
  const [orders, staff, customers, recon, audits, aiCfg, aiLogs] = await Promise.all([
    req("/api/v1/admin/orders", { headers: authHeaders }),
    req("/api/v1/admin/staff", { headers: authHeaders }),
    req("/api/v1/admin/customers", { headers: authHeaders }),
    req("/api/v1/admin/reconciliation", { headers: authHeaders }),
    req("/api/v1/admin/audit-logs", { headers: authHeaders }),
    req("/api/v1/admin/ai/config", { headers: authHeaders }),
    req("/api/v1/admin/ai/logs", { headers: authHeaders }),
  ]);

  assert.equal(orders.status, 200);
  assert.equal(staff.status, 200);
  assert.equal(customers.status, 200);
  assert.equal(recon.status, 200);
  assert.equal(audits.status, 200);
  assert.equal(aiCfg.status, 200);
  assert.equal(aiLogs.status, 200);

  // 6. Logout revokes token
  const logout = await req("/api/v1/admin/logout", {
    method: "POST",
    headers: authHeaders,
  });
  assert.equal(logout.status, 200);

  const afterLogout = await req("/api/v1/admin/me", { headers: authHeaders });
  assert.equal(afterLogout.status, 401, "Expected 401 after logout tokenVersion bump");

  console.log("All Admin API v1 smoke checks passed!");
}

main().catch((err) => {
  console.error("Admin API test failed:", err);
  process.exit(1);
});
