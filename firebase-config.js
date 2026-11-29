// =====================================================================
// CONFIGURATION FIREBASE - GLORY TSL GROUP
// Console Firebase > Paramètres du projet > Vos applications > Application Web
// Copiez les valeurs de "firebaseConfig" ci-dessous.
// (La clé apiKey d'une application web n'est pas un secret : elle est
//  protégée par les domaines autorisés et les règles de sécurité.)
// =====================================================================
export const firebaseConfig = {
  apiKey: "COLLER_ICI_LA_CLE_API_WEB",
  authDomain: "project-386284505924.firebaseapp.com", // à vérifier dans la console
  projectId: "project-386284505924",                  // à vérifier dans la console
  messagingSenderId: "386284505924",
  appId: "COLLER_ICI_LAPP_ID_WEB"
};

// ID client OAuth Google (type "Application Web"), déjà associé au
// fournisseur Google dans Firebase Authentication. Gardé ici pour mémoire.
export const googleWebClientId =
  "386284505924-vga8cj7bt4n7kp7a5429mprq5m9f7gdf.apps.googleusercontent.com";
