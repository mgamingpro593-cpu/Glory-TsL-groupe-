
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

## Connexion (Google + lien par e-mail) et profil

Fichiers : `auth.js`, `firebase-config.js`.

1. Console Firebase > Paramètres du projet > Vos applications : ajoutez (ou ouvrez)
   l'application **Web** et copiez `apiKey` et `appId` dans `firebase-config.js`.
   Vérifiez aussi `authDomain` et `projectId`.
2. Authentication > Méthode de connexion : activez **Google** (client Web
   `386284505924-vga8cj7bt4n7kp7a5429mprq5m9f7gdf.apps.googleusercontent.com`)
   et **Lien envoyé par e-mail (sans mot de passe)**.
3. Authentication > Paramètres > **Domaines autorisés** : ajoutez le domaine
   où le site est publié. La connexion ne fonctionne pas depuis un fichier local.
4. Firestore Database : créez la base, puis ces règles (chaque membre ne lit et
   n'écrit que son propre profil) :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Les extraits Kotlin (Android) ne servent que pour une application Android ;
le site utilise leur équivalent web (`sendSignInLinkToEmail`, Google Sign-In).

Annonces réservées aux membres : ajoutez `"membersOnly": true` à une annonce
de `updates.json`.
