// GLORY TSL GROUP - Configuration des offres (à modifier par l'exploitant)
//
// Pour AFFICHER un prix et un délai sur une offre, renseignez "price" et "delay".
// Tant qu'ils sont vides, le site indique « Prix communiqué sur devis » : aucun prix
// n'est inventé. Les prix doivent être identiques à ceux de la page tarifs.html.
//   price : texte libre, ex. "150 USD"      from : true pour afficher « À partir de »
//   delay : texte libre, ex. "5 à 7 jours"
//
// WHATSAPP_NUMBER : numéro du service client au format international, sans +, sans espaces
//   ex. "243812345678". Tant qu'il est vide, le bouton WhatsApp reste masqué.
//
// Ne promettez jamais de résultats financiers (gains, ventes, abonnés) dans les descriptions.

export const WHATSAPP_NUMBER = "";

export const SERVICES = [
  {
    id: "sites-web",
    icon: "🌐",
    name: "Création de sites web",
    description: "Sites vitrines, portfolios, sites d'entreprise et pages de présentation.",
    price: "", from: true, delay: ""
  },
  {
    id: "creation-graphique",
    icon: "🎨",
    name: "Création graphique",
    description: "Affiches publicitaires, flyers, logos originaux et bannières.",
    price: "", from: true, delay: ""
  },
  {
    id: "marketing-digital",
    icon: "📣",
    name: "Marketing digital",
    description: "Création de contenus publicitaires et conseils pour développer votre activité sur les réseaux sociaux.",
    price: "", from: true, delay: ""
  },
  {
    id: "services-informatiques",
    icon: "🛠️",
    name: "Services informatiques",
    description: "Assistance technique, configuration et accompagnement numérique.",
    price: "", from: true, delay: ""
  },
  {
    id: "documents-pro",
    icon: "📄",
    name: "Documents professionnels",
    description: "CV, lettres de motivation et présentations.",
    price: "", from: true, delay: ""
  },
  {
    id: "conseils-numeriques",
    icon: "💡",
    name: "Conseils numériques",
    description: "Accompagnement des entrepreneurs qui souhaitent développer leur présence sur Internet.",
    price: "", from: true, delay: ""
  }
];

export const ORDER_STATUSES = ["nouveau", "devis envoyé", "accepté", "en cours", "livré", "annulé"];
export const PAYMENT_METHODS = ["M-Pesa", "Orange Money", "Airtel Money", "Autre / à discuter"];
