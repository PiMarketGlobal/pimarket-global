const PI_ME_URL = "https://api.minepi.com/v2/me";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

async function verifyPiToken(token, env) {
  const headers = { Authorization: `Bearer ${token}` };
  if (env.PI_API_KEY) headers["X-API-Key"] = env.PI_API_KEY;
  const response = await fetch(PI_ME_URL, { headers });
  if (!response.ok) return null;
  return await response.json();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return json({ ok: true, service: "PiMarket Global API", mode: "testnet-prototype" });
    }

    if (request.method === "POST" && url.pathname === "/api/auth/verify") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
      if (!body.accessToken) return json({ error: "Missing accessToken" }, 400);
      const user = await verifyPiToken(body.accessToken, env);
      if (!user) return json({ error: "Pi authentication failed" }, 401);
      return json({ user: { uid: user.uid, username: user.username } });
    }

    if (request.method === "GET" && url.pathname === "/api/listings") {
      if (!env.DB) return json({ listings: [], warning: "D1 binding DB is not configured" });
      const result = await env.DB.prepare(
        "SELECT id,title,price,description FROM listings ORDER BY created_at DESC LIMIT 100"
      ).all();
      return json({ listings: result.results || [] });
    }

    if (request.method === "POST" && url.pathname === "/api/listings") {
      if (!env.DB) return json({ error: "D1 binding DB is not configured" }, 503);
      const auth = request.headers.get("Authorization") || "";
      if (!auth.startsWith("Bearer ")) return json({ error: "Sign in required" }, 401);
      const user = await verifyPiToken(auth.slice(7), env);
      if (!user) return json({ error: "Pi authentication failed" }, 401);

      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
      const title = String(body.title || "").trim().slice(0, 80);
      const description = String(body.description || "").trim().slice(0, 500);
      const price = Number(body.price);
      if (!title || !Number.isFinite(price) || price <= 0) {
        return json({ error: "Enter a title and a positive price" }, 400);
      }
      await env.DB.prepare(
        "INSERT INTO listings (title,price,description,seller_uid) VALUES (?,?,?,?)"
      ).bind(title, price, description, user.uid).run();
      return json({ ok: true }, 201);
    }

    return json({ error: "Not found" }, 404);
  }
};
