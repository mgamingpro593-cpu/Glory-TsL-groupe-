// Configuration lue dans les variables d'environnement (jamais dans le code public).
export function cfg() {
  const e = process.env;
  return {
    adminEmail: (e.ADMIN_EMAIL || "luniaiatslgroupe@gmail.com").trim().toLowerCase(),
    siteUrl: (e.SITE_URL || "https://glory-tsl-groupe.vercel.app").replace(/\/+$/, ""),
    baseDomain: (e.BASE_DOMAIN || "glory-tsl-groupe.com").trim().toLowerCase(),
    gmailUser: (e.GMAIL_USER || "").trim(),
    gmailPass: (e.GMAIL_APP_PASSWORD || "").replace(/\s+/g, ""),
    resendKey: (e.RESEND_API_KEY || "").trim(),
    mailFrom: (e.MAIL_FROM || "").trim(),
    anthropicKey: (e.ANTHROPIC_API_KEY || "").trim(),
    model: (e.ASSISTANT_MODEL || "claude-haiku-5-5").trim(),
    vercelToken: (e.VERCEL_TOKEN || "").trim(),
    vercelProject: (e.VERCEL_PROJECT_ID || "").trim(),
    vercelTeam: (e.VERCEL_TEAM_ID || "").trim()
  };
}
