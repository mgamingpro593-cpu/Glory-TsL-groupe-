
# GLORY TSL GROUP

Official website of GLORY TSL GROUP.

## Technologies
- HTML5
- CSS3
- JavaScript

## Project structure

glory-tsl-group/
│
├── index.html
├── style.css
├── script.js
├── README.md
├── updates.json   (annonces et nouveautés)
├── sw.js          (affichage des notifications)
├── auth.js / account.js / firebase-config.js / firestore.rules (espace membre)
└── assets/
    └── glory-tsl-logo.jpg (secours si le lien de la photo ne charge pas)

## Features

- Premium white theme
- Dark mode
- Floating navigation
- Scroll animations
- Responsive mobile design
- Platform portfolio
- Scroll progress indicator
- Back to top button
- Floating photo (hero and About section)
- Services and method sections
- FAQ accordion
- Contact form (opens the mail client)

## Installation

1. Download all project files.
2. Put them in the same folder.
3. Open index.html in your browser.

## Customization

Platforms are currently empty.

To add platforms, edit the platforms array
inside script.js.

## Brand

GLORY TSL GROUP

Building the Future, One Platform at a Time.

## Contact

luniaiatslgroupe@gmail.com

## Notifications

Pour annoncer une nouveauté : ajoutez un bloc en haut de `updates.json`
avec un `id` unique, puis remettez le site en ligne. Les visiteurs ayant
activé les alertes reçoivent : "Bonjour, une nouveauté vient d'apparaître : ...".

Remarque : les notifications nécessitent un site en https (ou localhost).

## Pages d'informations légales

- `cgp.html` : conditions générales de prestation
- `tarifs.html` : tarifs
- `paiement.html` : modalités de paiement
- `confidentialite.html` : politique de confidentialité
- `droits-auteur.html` : droits d'auteur
- `mentions-legales.html` : mentions légales
- `legal.js` : script commun de ces pages

### À faire avant publication

Les zones surlignées en jaune **[À COMPLÉTER : ...]** doivent être remplacées
par vos informations officielles : prix, numéros de paiement mobile,
RCCM, Id. Nat., NIF, adresse, hébergeur, délais, conditions de remboursement,
durées de conservation, autorité de protection des données, juridiction.
Pour retrouver ce qui reste à remplir, cherchez « À COMPLÉTER » dans les fichiers.
Faites relire ces documents par un juriste en RDC avant mise en ligne.

## Espace membre (connexion, profil, messages, admin)

Fichiers : `auth.js` (connexion + profil), `account.js` (messages reçus,
signalement de bug, panneau administrateur), `firebase-config.js`, `firestore.rules`.
Le site doit être servi en https (Vercel) : les modules ES ne marchent pas en `file://`.

Profil : nom, photo, nationalité, ville/pays, profession, WhatsApp, bio.
Administrateur : `luniaiatslgroupe@gmail.com` (adresse vérifiée). Il voit le bouton
« Panneau administrateur » dans son profil : envoyer un message à un membre ou à tous,
voir les membres, gérer les bugs signalés.

### Mise en route Firebase (à faire une fois)
1. Authentication > Paramètres > Domaines autorisés : ajouter `glory-tsl-groupe.vercel.app`.
2. Authentication > Méthode de connexion : activer Google et « Lien envoyé par e-mail ».
3. Firestore Database : créer la base, puis onglet Règles : coller le contenu de
   `firestore.rules` et publier. Sans ces règles, l'espace admin ne fonctionne pas
   et la base n'est pas protégée.

## Langues (FR / EN / Lingála / Kiswahili)

`i18n.js` ajoute le sélecteur de langue dans la barre du haut (toutes les pages). Le texte
français des pages sert de clé : pour traduire ou corriger, modifiez le tableau `ROWS`
(une ligne = français, anglais, lingála, kiswahili ; `null` = on garde le français).
Les pages juridiques restent en français (elles font foi) avec une note dans la langue choisie.
Faites relire les traductions lingála et kiswahili par un locuteur natif avant de les annoncer.

## Offres, devis, commandes, WhatsApp

- `services-config.js` : liste des offres. Renseignez `price` et `delay` de chaque offre
  (identiques à `tarifs.html`). Tant qu'ils sont vides, le site affiche « Prix communiqué sur devis ».
  Renseignez aussi `WHATSAPP_NUMBER` (format international sans +, ex. `243812345678`) :
  le bouton WhatsApp apparaît alors en bas à droite.
- `orders.js` : grille des offres, formulaire de devis / commande (connexion requise),
  suivi côté client (profil > Mes commandes), gestion côté administrateur
  (profil > Panneau administrateur > Commandes : statut et note pour le client).
- Republiez `firestore.rules` dans la console Firebase (nouvelle règle `orders`).

## Générateur de pages (« Créer mon site »)

Un membre connecté clique sur « Créer mon site » (ou l'équivalent pour chaque service),
arrive sur `creer.html`, décrit son projet, choisit une adresse : la page est générée par
l'IA dans le style GLORY TSL, publiée et listée dans « Mes sites ».

Fichiers : `creer.html`, `builder.js` (interface), `api/generate.js` (génération),
`api/site.js` (diffusion), `api/_lib.js` (règles, nettoyage, noms réservés),
`sites-config.js` (domaine), `vercel.json`, `package.json`.

### Mise en route (obligatoire, côté Vercel)
1. Variables d'environnement du projet Vercel (Settings > Environment Variables) :
   - `ANTHROPIC_API_KEY` : clé API (console.anthropic.com). Elle reste sur le serveur.
   - `FIREBASE_SERVICE_ACCOUNT` : contenu JSON d'un compte de service Firebase
     (Paramètres du projet > Comptes de service > Générer une clé privée).
   - Facultatif : `GEN_DAILY_LIMIT` (défaut 3 générations par jour et par compte),
     `GEN_MAX_SITES` (défaut 5 pages par compte), `ANTHROPIC_MODEL`.
2. Republiez `firestore.rules` (règles `sites` et `quotas`).
3. Remettez tout en ligne : Vercel installe `firebase-admin` grâce à `package.json`.
Chaque génération consomme du crédit API : gardez les limites ci-dessus.

### Adresses du type nom.glorytsl.app
Tant que rien n'est configuré, les pages sont servies sur `https://glory-tsl-groupe.vercel.app/s/nom`.
Pour avoir `nom.glorytsl.app` :
1. Achetez le domaine `glorytsl.app` (chez un registrar).
2. Dans Vercel > Domains, ajoutez `glorytsl.app` et `*.glorytsl.app` ; pour le générique,
   Vercel demande de pointer les serveurs de noms (nameservers) du domaine vers Vercel.
3. Dans `sites-config.js`, passez `SUBDOMAINS_ENABLED` à `true`.
Si vous choisissez un autre domaine, changez-le aussi dans `vercel.json` et `sites-config.js`.

### Sécurité et conformité
Les pages générées n'ont aucun JavaScript ni formulaire (politique de sécurité intégrée),
chaque page porte « Signaler ce site » (e-mail de l'administrateur), et l'administrateur peut
suspendre ou supprimer une page (panneau admin > Sites). Complétez la liste `RESERVED` de
`api/_lib.js` avec les noms que vous voulez interdire (marques, banques, administrations).
Ajoutez dans vos CGP une clause sur les contenus interdits et le retrait des pages signalées.

## Aide flottante
`helper.js` : bouton « ? » en bas à droite avec les questions importantes (modifiez le
tableau `QA`). Le lien WhatsApp s'y ajoute automatiquement quand le numéro est renseigné.

## Si « Le service de génération n'est pas encore activé »
Cela veut dire que `/api/generate` n'existe pas sur Vercel. Vérifiez :
1. Le dossier `api/` (3 fichiers : `_lib.js`, `generate.js`, `site.js`), `package.json` et `vercel.json`
   sont bien à la RACINE du dépôt (à côté de `index.html`), puis redéployez.
2. Test : ouvrez `https://glory-tsl-groupe.vercel.app/api/site?slug=test`. Si vous voyez
   « Page introuvable », les fonctions sont actives. Si Vercel affiche une erreur 404, le dossier `api/` n'est pas déployé.
3. Après avoir ajouté `ANTHROPIC_API_KEY` et `FIREBASE_SERVICE_ACCOUNT`, redéployez (Deployments > Redeploy) :
   les variables ne s'appliquent qu'aux nouveaux déploiements.
Si un message « service pas encore configuré » s'affiche, c'est qu'une de ces deux clés manque.

## Adresse nom.glorytsl.app
`vercel.json` utilise `routes` pour que la règle des sous-domaines passe avant les fichiers du site.
Elle ne peut être testée qu'une fois `*.glorytsl.app` branché dans Vercel.

## Test du serveur : /api/ping
Ouvrez `https://glory-tsl-groupe.vercel.app/api/ping`. Vous devez voir un petit texte JSON avec
`"ok": true`, l'état de `cleFirebaseServeur` et `cleIA`. Si Vercel affiche une page 404, le dossier
`api/` n'est pas déployé : sur GitHub, « Add file > Create new file », tapez `api/ping.js` dans le nom
(la barre oblique crée le dossier), collez le contenu, puis faites de même pour les autres fichiers
`api/_lib.js`, `api/generate.js`, `api/site.js`, `api/notify.js`.

## Notifications des messages de l'administrateur
- Sans configuration : le membre voit une alerte dans le site quand il est connecté, et une alerte
  du navigateur si l'onglet est ouvert en arrière-plan et s'il a cliqué sur « Activer les notifications » (profil).
- Notifications push (même site fermé) : collez la clé Web Push de Firebase dans `push-config.js`
  (Paramètres du projet > Cloud Messaging > Configuration Web > Générer une paire de clés),
  republiez `firestore.rules` et déployez `api/notify.js`. Chaque membre doit activer
  les notifications une fois depuis son profil. Le panneau admin indique à combien d'appareils l'envoi a été fait.

## Sous-domaines nom.glorytsl.app (à ajouter plus tard dans vercel.json)
Quand le domaine sera branché, remplacez le contenu de `vercel.json` par :
{ "routes": [
  { "src": "/(.*)", "has": [{ "type": "host", "value": "(?<sub>[a-z0-9-]+)\\.glorytsl\\.app" }], "dest": "/api/site?slug=$sub" },
  { "src": "/s/([^/]+)", "dest": "/api/site?slug=$1" },
  { "handle": "filesystem" } ] }
