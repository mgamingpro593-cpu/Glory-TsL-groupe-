// GET /api/site?slug=xxx : diffuse la page publiée (via xxx.glorytsl.app ou /s/xxx)
import { getAdmin, validSlug, RESERVED, CSP_HEADER, MAIN_SITE } from "./_lib.js";

function page(res, status, title, text) {
  res.status(status).setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>` +
    `<body style="font-family:Arial,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f5f6fa;color:#15172a;text-align:center">` +
    `<div><h1>${title}</h1><p style="color:#72778b">${text}</p><p><a href="${MAIN_SITE}" style="color:#7052e8">GLORY TSL GROUP</a></p></div></body></html>`);
}

export default async function handler(req, res) {
  const slug = String(req.query.slug || "").toLowerCase();

  if (!validSlug(slug) || RESERVED.has(slug)) {
    res.writeHead(302, { Location: MAIN_SITE });
    return res.end();
  }

  try {
    const snap = await getAdmin().firestore().collection("sites").doc(slug).get();
    if (!snap.exists || snap.data().status === "suspendu") return page(res, 404, "Page introuvable", "Cette adresse n'est pas (ou plus) utilisée.");

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Content-Security-Policy", CSP_HEADER);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).send(snap.data().html);
  } catch (e) {
    return page(res, 500, "Service indisponible", "Réessayez dans un instant.");
  }
}
