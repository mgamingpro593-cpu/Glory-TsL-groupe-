// GLORY TSL GROUP - Adresses des pages générées
//
// Adresse voulue : https://nom.glorytsl.app (ex. kinsalon.glorytsl.app).
// Elle ne fonctionne qu'après avoir acheté le domaine et branché *.glorytsl.app dans
// Vercel (voir README). En attendant, chaque page reste accessible sur
//   https://glory-tsl-groupe.vercel.app/s/nom
// Quand le domaine est branché et testé, passez SUBDOMAINS_ENABLED à true.
export const SITE_DOMAIN = "glorytsl.app";
export const SUBDOMAINS_ENABLED = false;

// Adresse finale voulue, ex. "kinsalon.glorytsl.app"
export function siteDomain(slug) { return slug + "." + SITE_DOMAIN; }

// Lien qui fonctionne réellement aujourd'hui
export function siteUrl(slug) {
  return SUBDOMAINS_ENABLED ? "https://" + siteDomain(slug) : location.origin + "/s/" + slug;
}
export function siteHost(slug) {
  return SUBDOMAINS_ENABLED ? siteDomain(slug) : location.host + "/s/" + slug;
}
