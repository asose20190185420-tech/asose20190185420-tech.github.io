/**
 * Cloudflare Worker + KV backend for global single-use visitor codes.
 * Required bindings in Cloudflare:
 *   - KV Namespace binding: VAULT_KV
 *   - Secret variable:      ADMIN_PASSCODE
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
  });
}

function generateVisitorCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0").toUpperCase()).join("");
  return `VIS-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

function isAuthorized(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim().toUpperCase() : "";
  const expected = (env.ADMIN_PASSCODE || "").trim().toUpperCase();
  return Boolean(expected) && token === expected;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Public: unlock private details with a single-use visitor code
    if (path === "/unlock" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const code = String(body.code || "").trim().toUpperCase();
      if (!code) {
        return jsonResponse({ error: "Please enter a visitor code." }, 400);
      }

      const key = `code:${code}`;
      const record = await env.VAULT_KV.get(key, "json");
      if (!record) {
        return jsonResponse({ error: "Invalid visitor code." }, 404);
      }
      if (record.status === "revoked") {
        return jsonResponse({ error: "This visitor code has been revoked." }, 403);
      }
      if (record.status === "used") {
        return jsonResponse({ error: "This visitor code has already been used." }, 409);
      }

      await env.VAULT_KV.put(
        key,
        JSON.stringify({
          ...record,
          status: "used",
          usedAt: new Date().toISOString(),
        })
      );

      const profile = (await env.VAULT_KV.get("profile", "json")) || {
        dob: "",
        schoolAddress: "",
      };

      return jsonResponse({ ok: true, label: record.label, profile });
    }

    // Admin routes require Bearer ADMIN_PASSCODE
    if (path.startsWith("/admin/")) {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }

      if (path === "/admin/state" && request.method === "GET") {
        const profile = (await env.VAULT_KV.get("profile", "json")) || {
          dob: "",
          schoolAddress: "",
        };

        const list = await env.VAULT_KV.list({ prefix: "code:" });
        const codes = await Promise.all(
          list.keys.map(async (k) => {
            const val = await env.VAULT_KV.get(k.name, "json");
            return {
              code: k.name.slice(5),
              label: val?.label || k.name.slice(5),
              status: val?.status || "active",
              usedAt: val?.usedAt || null,
            };
          })
        );

        return jsonResponse({ profile, codes });
      }

      if (path === "/admin/profile" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const profile = {
          dob: String(body.dob || "").trim(),
          schoolAddress: String(body.schoolAddress || "").trim(),
        };
        await env.VAULT_KV.put("profile", JSON.stringify(profile));
        return jsonResponse({ ok: true, profile });
      }

      if (path === "/admin/generate" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const count = Math.min(Math.max(Number(body.count) || 1, 1), 30);
        const existing = await env.VAULT_KV.list({ prefix: "code:" });
        let idx = existing.keys.length;

        const created = [];
        for (let i = 0; i < count; i += 1) {
          idx += 1;
          const code = generateVisitorCode();
          const record = {
            label: `code-${String(idx).padStart(2, "0")}`,
            status: "active",
            usedAt: null,
          };
          await env.VAULT_KV.put(`code:${code}`, JSON.stringify(record));
          created.push({ code, ...record });
        }

        return jsonResponse({ ok: true, created });
      }

      if (path === "/admin/status" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const code = String(body.code || "").trim().toUpperCase();
        const status = body.status === "revoked" ? "revoked" : "active";
        const key = `code:${code}`;
        const record = await env.VAULT_KV.get(key, "json");
        if (!record) {
          return jsonResponse({ error: "Code not found" }, 404);
        }
        await env.VAULT_KV.put(
          key,
          JSON.stringify({
            ...record,
            status,
            usedAt: status === "active" ? null : record.usedAt,
          })
        );
        return jsonResponse({ ok: true });
      }
    }

    return jsonResponse({ error: "Not found" }, 404);
  },
};
