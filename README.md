# GLORY TSL GROUP

Site statique (HTML, CSS, JavaScript) + Firebase (connexion, base Firestore). Aucun serveur, aucun dossier spécial :
tous les fichiers sont à la racine du dépôt GitHub, à côté de `index.html`.

## Fichiers
- Pages : `index.html`, `creer.html`, `site.html` (affiche les pages créées), pages légales (`cgp.html`, `tarifs.html`, `paiement.html`, `confidentialite.html`, `droits-auteur.html`, `mentions-legales.html`)
- Scripts : `script.js`, `auth.js`, `account.js`, `orders.js`, `builder.js`, `helper.js`, `i18n.js`, `legal.js`, `sw.js`
- Configuration : `firebase-config.js`, `services-config.js` (prix, délais, numéro WhatsApp), `updates.json`
- `firestore.rules` : à COLLER dans Firebase (Firestore Database > Règles) puis « Publier » : sans cela, commandes, admin et pages ne fonctionnent pas.
- `style.css`

## Mise en route Firebase
1. Authentication : activer Google et « Lien envoyé par e-mail » ; ajouter `glory-tsl-groupe.vercel.app` aux domaines autorisés.
2. Firestore : créer la base, puis publier `firestore.rules`.

## Fonctionnalités
- Offres, devis et commandes (connexion requise) ; suivi dans Profil > Mes commandes.
- Administrateur (`luniaiatslgroupe@gmail.com`) : Profil > Panneau administrateur
  - Commandes (en temps réel, pastille des nouvelles commandes, statut, note, lien du livrable). Passer une commande à « livré » envoie automatiquement au client un message avec son lien.
  - Envoyer : message à un membre, à tous les membres, ou **annonce publique** (apparaît dans la cloche de tous les visiteurs).
  - Membres, Envoyés, Sites (suspendre/supprimer), Bugs.
- Créer mon site : le membre remplit un formulaire par service ; la page est publiée à `site.html?s=nom`.
- Langues : Français, English, Lingála, Kiswahili (`i18n.js`).
- Aide flottante « ? » (`helper.js`).

## Notifications
- Cloche du site : annonces de `updates.json` + annonces publiques publiées depuis le panneau admin.
- Messages et livraisons : alerte à l'écran dès que le membre ouvre le site, et alerte du navigateur si l'onglet est ouvert en arrière-plan et que le membre a cliqué sur « Activer les notifications » (profil).
- Les notifications « site fermé » (push) exigent un serveur : non incluses.

## Adresse nom.glorytsl.app
Nécessite d'acheter le domaine et de brancher `*.glorytsl.app` dans Vercel ; à faire plus tard. En attendant, les pages sont sur `site.html?s=nom`.

## Pages créées : modération
Les pages n'affichent que du texte et des liens contrôlés (aucun script, aucun code fourni par le membre). Chaque page a « Signaler ce site » ; l'administrateur peut suspendre ou supprimer (panneau admin > Sites).

## À compléter avant publication
Prix et numéro WhatsApp dans `services-config.js` ; zones « À COMPLÉTER » des pages légales.
