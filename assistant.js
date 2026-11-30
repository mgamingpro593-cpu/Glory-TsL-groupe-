// Glory Assistant : proxy sécurisé vers l'API Anthropic (la clé n'existe que côté serveur).
// Corps : { messages: [{ role: "user"|"assistant", content }] } — réponse : texte en flux continu.
import { route, send, readJson, rateLimit, clientIp } from "./_lib/http.js";
import { cfg } from "./_lib/config.js";
import { loadServices, buildSystemPrompt, sanitizeMessages } from "./_lib/knowledge.js";

export async function streamAnswer(upstream, res) {
  const reader = upstream.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n\n")) !== -1) {
      const block = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const line = block.split("\n").find(l => l.startsWith("data:"));
      if (!line) continue;
      let ev;
      try { ev = JSON.parse(line.slice(5).trim()); } catch (e) { continue; }
      if (ev.type === "content_block_delta" && ev.delta && ev.delta.type === "text_delta") res.write(ev.delta.text);
      else if (ev.type === "error") return false;
    }
  }
  return true;
}

export default route(["POST"], async (req, res) => {
  const c = cfg();
  if (!c.anthropicKey) return send(res, 503, { error: "not_configured" });

  const ip = clientIp(req);
  if (!rateLimit("ai:" + ip, 25, 10 * 60 * 1000) || !rateLimit("ai-h:" + ip, 80, 60 * 60 * 1000)) {
    return send(res, 429, { error: "too_many_requests" });
  }

  const body = await readJson(req, 30000);
  const messages = sanitizeMessages(body.messages);
  if (!messages.length) return send(res, 400, { error: "invalid_messages" });

  const services = await loadServices();
  let upstream;
  try {
    upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": c.anthropicKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: c.model, max_tokens: 600, stream: true, system: buildSystemPrompt(services), messages }),
      signal: AbortSignal.timeout(35000)
    });
  } catch (e) { return send(res, 502, { error: "ai_unreachable" }); }

  if (!upstream.ok) {
    console.error("[assistant] Anthropic a répondu", upstream.status);
    return send(res, upstream.status === 401 || upstream.status === 403 ? 503 : 502, { error: upstream.status === 401 || upstream.status === 403 ? "ai_key_rejected" : "ai_unavailable" });
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Accel-Buffering", "no");
  let ok = false;
  try { ok = await streamAnswer(upstream, res); } catch (e) { ok = false; }
  if (!ok) res.write("\n\n[[ERROR]]");
  res.end();
});
