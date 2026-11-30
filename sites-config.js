// GLORY TSL GROUP - Adresses des pages générées
//
// Tant que le domaine n'est pas branché, les pages sont servies sur
//   https://glory-tsl-groupe.vercel.app/s/nom
// Quand vous aurez acheté le domaine et ajouté le sous-domaine générique *.glorytsl.app
// dans Vercel (voir README), passez SUBDOMAINS_ENABLED à true : les liens deviennent
//   https://nom.glorytsl.app
export const SITE_DOMAIN = "glorytsl.app";
export const SUBDOMAINS_ENABLED = false;

export function siteUrl(slug) {
  return SUBDOMAINS_ENABLED ? "https://" + slug + "." + SITE_DOMAIN : location.origin + "/s/" + slug;
}
export function siteHost(slug) {
  return SUBDOMAINS_ENABLED ? slug + "." + SITE_DOMAIN : location.host + "/s/" + slug;
}
