// GLORY TSL GROUP - Changement de langue : Français (par défaut), English, Lingála, Kiswahili
//
// Principe : le texte français écrit dans les pages sert de clé. Pour chaque ligne
// ci-dessous : [français, anglais, lingála, kiswahili]. Une valeur null = on garde
// le français (langue officielle en RDC). Pour ajouter une traduction, ajoutez une
// ligne dont le premier élément est EXACTEMENT le texte français de la page.
// Les textes ajoutés dynamiquement par les autres scripts sont traduits automatiquement.
(function () {
  "use strict";

  var LANGS = [["fr", "Français"], ["en", "English"], ["ln", "Lingála"], ["sw", "Kiswahili"]];
  var KEY = "glory-lang";

  var ROWS = [
    // ---- Navigation et en-tête
    ["GLORY TSL GROUP | Site officiel", "GLORY TSL GROUP | Official website", "GLORY TSL GROUP | Site ya sika", "GLORY TSL GROUP | Tovuti rasmi"],
    ["Accueil", "Home", "Ebandeli", "Nyumbani"],
    ["À propos", "About", "Mpo na biso", "Kuhusu sisi"],
    ["Services", "Services", "Misala", "Huduma"],
    ["Offres", "Offers", "Biloko na biso", "Ofa"],
    ["Méthode", "Method", "Lolenge", "Mbinu"],
    ["Plateformes", "Platforms", "Plateformes", "Majukwaa"],
    ["FAQ", "FAQ", "Mituna", "Maswali"],
    ["Contact", "Contact", "Kosolola", "Mawasiliano"],
    ["Langue", "Language", "Lokota", "Lugha"],
    ["Notifications", "Notifications", "Notifications", "Arifa"],
    ["Se connecter", "Sign in", "Kokota", "Ingia"],
    ["Connexion", "Sign in", "Kokota", "Ingia"],
    ["Changer de thème", "Change theme", "Kobongola thème", "Badilisha mandhari"],
    ["Nous contacter", "Contact us", "Kosolola na biso", "Wasiliana nasi"],
    ["Ouvrir le menu", "Open menu", "Kofungola menu", "Fungua menyu"],
    ["Centre de notifications", "Notification center", "Centre ya notifications", "Kituo cha arifa"],
    ["Tout marquer comme lu", "Mark all as read", "Kotanga nyonso", "Weka zote kuwa zimesomwa"],
    ["Activer les alertes du navigateur", "Enable browser alerts", "Kobanda ba alertes ya navigateur", "Washa arifa za kivinjari"],

    // ---- Accueil
    ["Groupe technologique et numérique", "Technology and digital group", "Groupe ya technologie mpe numérique", "Kundi la teknolojia na kidijitali"],
    ["GLORY TSL GROUP conçoit, développe et gère des plateformes numériques fiables, au service de ses clients et de ses partenaires.",
      "GLORY TSL GROUP designs, develops and runs reliable digital platforms for its clients and partners.",
      "GLORY TSL GROUP esalaka, ebongisaka mpe ekambaka bisika ya numérique ya kondima mpo na bakiliya mpe baninga na yango.",
      "GLORY TSL GROUP husanifu, hutengeneza na kuendesha majukwaa ya kidijitali yanayoaminika kwa wateja na washirika wake."],
    ["Démarrer un projet", "Start a project", "Kobanda projet", "Anza mradi"],
    ["Découvrir nos services", "Discover our services", "Tala misala na biso", "Gundua huduma zetu"],
    ["Innovation · Technologie · Ambition", "Innovation · Technology · Ambition", null, "Ubunifu · Teknolojia · Matarajio"],
    ["Emblème GLORY TSL GROUP", "GLORY TSL GROUP emblem", "Elembo ya GLORY TSL GROUP", "Nembo ya GLORY TSL GROUP"],
    ["Innovation", "Innovation", "Innovation", "Ubunifu"],
    ["Technologie", "Technology", "Technologie", "Teknolojia"],
    ["Défiler pour explorer", "Scroll to explore", "Kokita mpo na kotala", "Sogeza kuchunguza"],

    // ---- À propos
    ["À propos du groupe", "About the group", "Mpo na groupe", "Kuhusu kundi"],
    ["Un groupe.", "One group.", "Groupe moko.", "Kundi moja."],
    ["Une vision.", "One vision.", "Vision moko.", "Maono moja."],
    ["Un avenir.", "One future.", "Avenir moko.", "Mustakabali mmoja."],
    ["GLORY TSL GROUP est un groupe orienté vers le numérique, l'innovation et le développement de plateformes digitales.",
      "GLORY TSL GROUP is a group focused on digital technology, innovation and the development of digital platforms.", null, null],
    ["Notre objectif : bâtir un écosystème qui réunit différents projets et services sous une identité commune, avec exigence, transparence et sens du résultat.",
      "Our goal: to build an ecosystem that brings different projects and services together under one identity, with high standards, transparency and a focus on results.", null, null],
    ["Des solutions pensées pour durer", "Solutions built to last", "Mayele oyo esalemi mpo na kosalela ntango molai", "Suluhisho zilizoundwa kudumu"],
    ["Une identité forte et cohérente", "A strong and consistent identity", "Identité makasi mpe ya ndenge moko", "Utambulisho imara na thabiti"],
    ["Un accompagnement du concept au lancement", "Support from concept to launch", "Lisalisi uta likanisi tii ebandeli", "Msaada kutoka wazo hadi uzinduzi"],
    ["Échanger avec nous", "Talk with us", "Kosolola na biso", "Zungumza nasi"],
    ["Vision", "Vision", "Vision", "Maono"],
    ["Fiabilité", "Reliability", "Bosembo", "Uaminifu"],
    ["Croissance", "Growth", "Bokoli", "Ukuaji"],

    // ---- Valeurs
    ["Nos valeurs", "Our values", "Valeurs na biso", "Maadili yetu"],
    ["Trois piliers,", "Three pillars,", "Bakolo misato,", "Nguzo tatu,"],
    ["une même exigence.", "one shared standard.", "mokano moko.", "kiwango kimoja."],
    ["Les principes qui guident chacun de nos projets.", "The principles that guide each of our projects.", "Mimeseno oyo ekambaka projets na biso nyonso.", "Kanuni zinazoongoza kila mradi wetu."],
    ["Imaginer et développer de nouvelles solutions numériques adaptées aux besoins réels.",
      "Imagining and developing new digital solutions suited to real needs.", null, null],
    ["Construire des plateformes modernes, sécurisées, utiles et accessibles à tous.",
      "Building modern, secure, useful platforms that are accessible to everyone.", null, null],
    ["Développement", "Development", "Développement", "Maendeleo"],
    ["Faire évoluer nos projets et bâtir un écosystème solide et durable.",
      "Growing our projects and building a solid, lasting ecosystem.", null, null],

    // ---- Services
    ["Nos services", "Our services", "Misala na biso", "Huduma zetu"],
    ["Ce que nous", "What we", "Oyo biso", "Kile"],
    ["réalisons.", "build.", "tosalaka.", "tunachojenga."],
    ["Des solutions numériques complètes, du concept au lancement.", "Complete digital solutions, from concept to launch.", null, null],
    ["Développement web", "Web development", "Kosala site web", "Uundaji wa tovuti"],
    ["Sites et plateformes modernes, rapides et adaptés à tous les écrans.", "Modern, fast sites and platforms that fit every screen.", null, null],
    ["Applications mobiles", "Mobile apps", "Applications ya telefoni", "Programu za simu"],
    ["Des applications simples à utiliser, conçues pour le quotidien.", "Easy-to-use apps designed for everyday life.", null, null],
    ["Design et identité", "Design and identity", "Design mpe identité", "Usanifu na utambulisho"],
    ["Logos, chartes graphiques et interfaces qui renforcent votre image.", "Logos, brand guidelines and interfaces that strengthen your image.", null, null],
    ["Conseil digital", "Digital consulting", "Toli ya numérique", "Ushauri wa kidijitali"],
    ["Un accompagnement pour structurer, lancer et faire grandir vos projets en ligne.", "Support to structure, launch and grow your projects online.", null, null],

    // ---- Méthode
    ["Notre méthode", "Our method", "Lolenge na biso", "Mbinu yetu"],
    ["Comment nous", "How we", "Ndenge biso", "Jinsi"],
    ["travaillons.", "work.", "tosalaka.", "tunavyofanya kazi."],
    ["Une démarche claire, en quatre étapes.", "A clear approach, in four steps.", "Lolenge polele, na biteni minei.", "Mbinu wazi, kwa hatua nne."],
    ["Analyse", "Analysis", "Analyse", "Uchambuzi"],
    ["Comprendre votre besoin, votre public et vos objectifs.", "Understanding your need, your audience and your goals.", null, null],
    ["Conception", "Design", "Conception", "Usanifu"],
    ["Définir la structure, le design et les fonctionnalités.", "Defining the structure, design and features.", null, null],
    ["Réaliser la plateforme avec rigueur et contrôle qualité.", "Building the platform with rigor and quality control.", null, null],
    ["Lancement et suivi", "Launch and follow-up", "Ebandeli mpe bolandi", "Uzinduzi na ufuatiliaji"],
    ["Mettre en ligne, accompagner et faire évoluer.", "Going live, supporting and evolving.", null, null],

    // ---- Plateformes, newsletter
    ["Notre écosystème", "Our ecosystem", "Ecosystème na biso", "Mfumo wetu"],
    ["Nos", "Our", "Plateformes", "Majukwaa"],
    ["plateformes.", "platforms.", "na biso.", "yetu."],
    ["Retrouvez nos différents projets numériques au même endroit.", "Find all our digital projects in one place.", null, null],
    ["Restez informé de nos actualités", "Stay informed about our news", "Zala na sango na biso", "Pata habari zetu"],
    ["Recevez un message à chaque nouvelle plateforme ou annonce du groupe.", "Get a message for each new platform or group announcement.", null, null],
    ["Votre adresse e-mail", "Your email address", "Adresse ya e-mail na yo", "Anwani yako ya barua pepe"],
    ["M'informer", "Keep me informed", "Pesa ngai sango", "Nijulishe"],

    // ---- Transparence
    ["Transparence", "Transparency", "Transparence", "Uwazi"],
    ["Des engagements", "Clear", "Bilaka", "Ahadi"],
    ["clairs.", "commitments.", "polele.", "wazi."],
    ["Tarifs, paiement et conditions : tout est précisé avant de commencer.", "Prices, payment and terms: everything is set out before we start.", null, null],
    ["Tarifs", "Prices", "Ntalo", "Bei"],
    ["Prix des sites web, logos, affiches publicitaires et autres services.", "Prices for websites, logos, advertising posters and other services.", null, null],
    ["Voir les tarifs →", "See prices →", "Tala ntalo →", "Tazama bei →"],
    ["Modalités de paiement", "Payment methods", "Ndenge ya kofuta", "Njia za malipo"],
    ["M-Pesa, Orange Money, Airtel Money, acompte et paiement final.", "M-Pesa, Orange Money, Airtel Money, deposit and final payment.", null, null],
    ["Voir les modalités →", "See payment methods →", "Tala ndenge ya kofuta →", "Tazama njia za malipo →"],
    ["Conditions de prestation", "Terms of service", "Mibeko ya mosala", "Masharti ya huduma"],
    ["Délais, modifications, annulation, remboursement et responsabilités.", "Deadlines, changes, cancellation, refunds and responsibilities.", null, null],
    ["Lire les conditions →", "Read the terms →", "Tanga mibeko →", "Soma masharti →"],
    ["Confidentialité", "Privacy", "Bobombami ya makambo", "Faragha"],
    ["Comment vos données personnelles sont utilisées et protégées.", "How your personal data is used and protected.", null, null],
    ["Lire la politique →", "Read the policy →", "Tanga politiki →", "Soma sera →"],

    // ---- FAQ
    ["Questions fréquentes", "Frequently asked questions", "Mituna oyo basengaka mingi", "Maswali yanayoulizwa mara kwa mara"],
    ["Vos questions,", "Your questions,", "Mituna na bino,", "Maswali yenu,"],
    ["nos réponses.", "our answers.", "biyano na biso.", "majibu yetu."],
    ["Qu'est-ce que GLORY TSL GROUP ?", "What is GLORY TSL GROUP?", "GLORY TSL GROUP ezali nini?", "GLORY TSL GROUP ni nini?"],
    ["Un groupe numérique qui crée, développe et gère des plateformes digitales sous une identité commune.",
      "A digital group that creates, develops and manages digital platforms under one identity.", null, null],
    ["Quels types de projets réalisez-vous ?", "What kinds of projects do you do?", "Ba projets ya ndenge nini bino bosalaka?", "Mnafanya miradi ya aina gani?"],
    ["Sites web, applications mobiles, identités visuelles et accompagnement digital.",
      "Websites, mobile apps, visual identities and digital support.", null, null],
    ["Comment démarrer un projet avec vous ?", "How do I start a project with you?", "Nabanda projet na bino ndenge nini?", "Nianzeje mradi nanyi?"],
    ["Écrivez-nous via le formulaire de contact ou directement à luniaiatslgroupe@gmail.com. Nous revenons vers vous pour en discuter.",
      "Write to us through the contact form or directly at luniaiatslgroupe@gmail.com. We will get back to you to discuss it.", null, null],
    ["Où voir vos plateformes ?", "Where can I see your platforms?", "Nakoki komona plateformes na bino wapi?", "Naweza kuona majukwaa yenu wapi?"],
    ["Dans la section « Nos plateformes », qui s'enrichit au fil des lancements.",
      "In the “Our platforms” section, which grows with each launch.", null, null],

    // ---- Espace membre et contact
    ["Créez votre espace membre", "Create your member space", "Kosala espace na yo ya membre", "Fungua akaunti yako ya mwanachama"],
    ["Connectez-vous gratuitement avec Google ou par e-mail pour personnaliser votre profil, recevoir les messages du groupe et signaler un bug.",
      "Sign in for free with Google or by email to personalize your profile, receive group messages and report a bug.", null, null],
    ["Parlons de votre projet.", "Let's talk about your project.", "Tosolola na ntina ya projet na yo.", "Tuzungumze kuhusu mradi wako."],
    ["Pour toute question, demande de devis ou proposition de collaboration.",
      "For any question, quote request or collaboration proposal.", null, null],
    ["E-mail", "Email", "E-mail", "Barua pepe"],
    ["Disponibilité", "Availability", "Ntango tozali", "Upatikanaji"],
    ["Réponse sous 48 heures ouvrées", "Reply within 48 business hours", "Biyano na kati ya ngonga 48 ya mosala", "Jibu ndani ya saa 48 za kazi"],
    ["Présence", "Presence", "Esika tozali", "Uwepo"],
    ["En ligne, partout dans le monde", "Online, anywhere in the world", "Na internet, na mokili mobimba", "Mtandaoni, popote duniani"],
    ["Votre nom", "Your name", "Nkombo na yo", "Jina lako"],
    ["Votre e-mail", "Your email", "E-mail na yo", "Barua pepe yako"],
    ["Sujet", "Subject", "Likambo", "Mada"],
    ["Votre message", "Your message", "Message na yo", "Ujumbe wako"],
    ["En envoyant ce message, vous acceptez que vos informations soient utilisées pour répondre à votre demande. Voir la",
      "By sending this message, you agree that your information may be used to answer your request. See the", null, null],
    ["Politique de confidentialité", "Privacy policy", "Politiki ya bobombami ya makambo", "Sera ya faragha"],
    ["Envoyer le message", "Send message", "Kotinda message", "Tuma ujumbe"],

    // ---- Pied de page et pages légales
    ["Navigation", "Navigation", "Nzela", "Urambazaji"],
    ["Informations légales", "Legal information", "Mikanda ya mibeko", "Taarifa za kisheria"],
    ["Conditions générales de prestation", "General terms of service", "Mibeko ya mosala", "Masharti ya jumla ya huduma"],
    ["Droits d'auteur", "Copyright", "Droits d'auteur", "Hakimiliki"],
    ["Mentions légales", "Legal notice", "Mentions légales", "Notisi ya kisheria"],
    ["Paiement", "Payment", "Kofuta", "Malipo"],
    ["Formulaire de contact", "Contact form", "Formulaire ya kosolola", "Fomu ya mawasiliano"],
    ["GLORY TSL GROUP. Tous droits réservés.", "GLORY TSL GROUP. All rights reserved.", "GLORY TSL GROUP. Makoki nyonso ebombami.", "GLORY TSL GROUP. Haki zote zimehifadhiwa."],
    ["Fermer", "Close", "Kokanga", "Funga"],
    ["Retour en haut", "Back to top", "Zonga likolo", "Rudi juu"],

    // ---- Connexion et profil
    ["Accédez à votre espace membre GLORY TSL GROUP.", "Access your GLORY TSL GROUP member space.", null, null],
    ["Continuer avec Google", "Continue with Google", "Kokoba na Google", "Endelea na Google"],
    ["ou", "or", "to", "au"],
    ["Recevoir un lien de connexion", "Get a sign-in link", "Zwa lien ya kokota", "Pata kiungo cha kuingia"],
    ["Mon profil", "My profile", "Profil na ngai", "Wasifu wangu"],
    ["Changer la photo", "Change photo", "Kobongola foto", "Badilisha picha"],
    ["Nom affiché", "Display name", "Nkombo emonanaka", "Jina linaloonekana"],
    ["Nationalité", "Nationality", "Nationalité", "Utaifa"],
    ["Ex. Congolaise (RDC)", "e.g. Congolese (DRC)", "Ex. Mokongo (RDC)", "Mf. Mkongo (DRC)"],
    ["Ville / pays de résidence", "City / country of residence", "Engumba / mboka ofandi", "Mji / nchi ya makazi"],
    ["Ex. Kinshasa", "e.g. Kinshasa", null, "Mf. Kinshasa"],
    ["Profession", "Occupation", "Mosala", "Taaluma"],
    ["Ex. Étudiant, commerçant…", "e.g. Student, trader…", "Ex. Moyekoli, mosali ya commerce…", "Mf. Mwanafunzi, mfanyabiashara…"],
    ["WhatsApp (facultatif)", "WhatsApp (optional)", "WhatsApp (soki olingi)", "WhatsApp (hiari)"],
    ["Bio", "Bio", "Bio", "Wasifu mfupi"],
    ["Parlez-nous de vous en quelques mots", "Tell us about yourself in a few words", "Loba na biso mpo na yo na maloba moke", "Tuambie kukuhusu kwa maneno machache"],
    ["Enregistrer", "Save", "Kobomba", "Hifadhi"],
    ["Mes messages", "My messages", "Bamessage na ngai", "Ujumbe wangu"],
    ["Signaler un bug", "Report a bug", "Koyebisa bug", "Ripoti hitilafu"],
    ["Panneau administrateur", "Admin panel", "Panneau ya administrateur", "Paneli ya msimamizi"],
    ["Se déconnecter", "Sign out", "Kobima", "Toka"],
    ["Rôle : administrateur", "Role: administrator", "Role: administrateur", "Jukumu: msimamizi"],
    ["Rôle : membre", "Role: member", "Role: membre", "Jukumu: mwanachama"],
    ["Rôle : membre (adresse non vérifiée)", "Role: member (email not verified)", null, null],
    ["Messages envoyés par l'équipe GLORY TSL GROUP.", "Messages sent by the GLORY TSL GROUP team.", null, null],
    ["← Retour au profil", "← Back to profile", "← Zonga na profil", "← Rudi kwenye wasifu"],
    ["Décrivez le problème rencontré. Votre nom, votre e-mail, la page et votre navigateur sont joints au signalement.",
      "Describe the problem you ran into. Your name, email, the page and your browser are attached to the report.", null, null],
    ["Titre", "Title", "Titre", "Kichwa"],
    ["Ex. Le bouton de connexion ne répond pas", "e.g. The sign-in button does not respond", null, null],
    ["Description", "Description", "Description", "Maelezo"],
    ["Que s'est-il passé ? Que faisiez-vous juste avant ?", "What happened? What were you doing just before?", null, null],
    ["Envoyer le signalement", "Send report", "Kotinda rapport", "Tuma ripoti"],
    ["Envoyer", "Send", "Kotinda", "Tuma"],
    ["Envoyés", "Sent", "Etindami", "Zilizotumwa"],
    ["Membres", "Members", "Bamembre", "Wanachama"],
    ["Bugs", "Bugs", "Bugs", "Hitilafu"],
    ["Destinataire", "Recipient", "Moto ya kozwa", "Mpokeaji"],
    ["Tous les membres", "All members", "Bamembre nyonso", "Wanachama wote"],
    ["Message", "Message", "Message", "Ujumbe"],
    ["Aucun message pour le moment.", "No messages yet.", "Message moko te.", "Hakuna ujumbe bado."],
    ["résolu", "resolved", "ebongisami", "imetatuliwa"],

    // ---- Offres, devis et commandes
    ["Choisissez votre prestation.", "Choose your service.", "Pona mosala olingi.", "Chagua huduma yako."],
    ["Prix et délais sont confirmés par écrit sur le devis avant tout paiement. Aucun résultat financier n'est garanti.",
      "Prices and deadlines are confirmed in writing on the quote before any payment. No financial result is guaranteed.", null, null],
    ["Création de sites web", "Website creation", "Kosala ba sites web", "Kutengeneza tovuti"],
    ["Sites vitrines, portfolios, sites d'entreprise et pages de présentation.",
      "Showcase sites, portfolios, business websites and presentation pages.", null, null],
    ["Création graphique", "Graphic design", "Création ya graphique", "Usanifu wa picha"],
    ["Affiches publicitaires, flyers, logos originaux et bannières.", "Advertising posters, flyers, original logos and banners.", null, null],
    ["Marketing digital", "Digital marketing", "Marketing ya numérique", "Masoko ya kidijitali"],
    ["Création de contenus publicitaires et conseils pour développer votre activité sur les réseaux sociaux.",
      "Creation of advertising content and advice to grow your business on social media.", null, null],
    ["Services informatiques", "IT services", "Misala ya informatique", "Huduma za kompyuta"],
    ["Assistance technique, configuration et accompagnement numérique.", "Technical support, setup and digital guidance.", null, null],
    ["Documents professionnels", "Professional documents", "Mikanda ya mosala", "Nyaraka za kitaalamu"],
    ["CV, lettres de motivation et présentations.", "CVs, cover letters and presentations.", null, null],
    ["Conseils numériques", "Digital advice", "Toli ya numérique", "Ushauri wa kidijitali"],
    ["Accompagnement des entrepreneurs qui souhaitent développer leur présence sur Internet.",
      "Support for entrepreneurs who want to grow their presence online.", null, null],
    ["Prix", "Price", "Ntalo", "Bei"],
    ["Délai", "Deadline", "Ntango", "Muda"],
    ["À partir de", "From", "Uta", "Kuanzia"],
    ["Prix communiqué sur devis", "Price given on quote", "Ntalo ekopesama na devis", "Bei hutolewa kwenye nukuu"],
    ["Délai communiqué sur devis", "Deadline given on quote", "Ntango ekopesama na devis", "Muda hutolewa kwenye nukuu"],
    ["Demander un devis", "Request a quote", "Senga devis", "Omba nukuu"],
    ["Commander", "Order", "Kosenga mosala", "Agiza"],
    ["Paiement mobile accepté :", "Mobile payment accepted:", "Kofuta na mobile:", "Malipo ya simu:"],
    ["Nous ne vendons ni faux abonnés, ni faux avis, ni manipulation frauduleuse. Aucun résultat financier n'est garanti.",
      "We do not sell fake followers, fake reviews or any fraudulent manipulation. No financial result is guaranteed.",
      "Tozali kotekisa te ba abonnés ya lokuta, ba avis ya lokuta to bokosi.",
      "Hatuuzi wafuasi bandia, maoni bandia wala udanganyifu."],
    ["Demander un devis ou commander", "Request a quote or place an order", "Senga devis to kosenga mosala", "Omba nukuu au agiza"],
    ["Service", "Service", "Mosala", "Huduma"],
    ["Type de demande", "Request type", "Ndenge ya demande", "Aina ya ombi"],
    ["Demande de devis", "Quote request", "Demande ya devis", "Ombi la nukuu"],
    ["Demande de devis (sans engagement)", "Quote request (no commitment)", "Demande ya devis (sans engagement)", "Ombi la nukuu (bila malazimisho)"],
    ["Commande", "Order", "Commande", "Agizo"],
    ["Décrivez votre besoin", "Describe your need", "Limbola mposa na yo", "Eleza mahitaji yako"],
    ["Budget indicatif (facultatif)", "Estimated budget (optional)", "Budget (soki olingi)", "Bajeti ya makadirio (hiari)"],
    ["Moyen de paiement envisagé", "Preferred payment method", "Ndenge ya kofuta olingi", "Njia ya malipo unayopendelea"],
    ["Autre / à discuter", "Other / to be discussed", "Mosusu / tosolola", "Nyingine / tujadili"],
    ["Téléphone ou WhatsApp", "Phone or WhatsApp", "Telefoni to WhatsApp", "Simu au WhatsApp"],
    ["J'ai lu les conditions de prestation et la politique de confidentialité.",
      "I have read the terms of service and the privacy policy.", null, null],
    ["Aucun paiement n'est demandé avant l'acceptation d'un devis écrit. Payez uniquement sur les numéros officiels indiqués sur la page Modalités de paiement.",
      "No payment is requested before a written quote is accepted. Only pay to the official numbers listed on the Payment methods page.", null, null],
    ["Envoyer la demande", "Send request", "Kotinda demande", "Tuma ombi"],
    ["Mes commandes", "My orders", "Ba commandes na ngai", "Maagizo yangu"],
    ["Suivez l'état de vos demandes et commandes.", "Track the status of your requests and orders.", null, null],
    ["Aucune commande pour le moment.", "No orders yet.", "Commande moko te.", "Hakuna agizo bado."],
    ["Commandes", "Orders", "Ba commandes", "Maagizo"],
    ["Note pour le client", "Note for the client", "Note mpo na kiliya", "Maelezo kwa mteja"],
    ["Note de l'équipe", "Team note", "Note ya équipe", "Maelezo ya timu"],
    ["nouveau", "new", "sika", "mpya"],
    ["devis envoyé", "quote sent", "devis etindami", "nukuu imetumwa"],
    ["accepté", "accepted", "endimami", "imekubaliwa"],
    ["en cours", "in progress", "ezali kokende", "inaendelea"],
    ["livré", "delivered", "epesami", "imewasilishwa"],
    ["annulé", "cancelled", "elongolami", "imeghairiwa"],
    ["Contacter le service client sur WhatsApp", "Contact customer service on WhatsApp", "Kosolola na service client na WhatsApp", "Wasiliana na huduma kwa wateja kwenye WhatsApp"],
    ["Bonjour GLORY TSL GROUP, j'ai une question sur vos services.",
      "Hello GLORY TSL GROUP, I have a question about your services.",
      "Mbote GLORY TSL GROUP, nazali na motuna na ntina ya misala na bino.",
      "Habari GLORY TSL GROUP, nina swali kuhusu huduma zenu."],

    // ---- Générateur de pages, aide flottante, sites
    ["Créer mon site", "Create my website", "Kosala site na ngai", "Tengeneza tovuti yangu"],
    ["Créer ma création", "Create my design", null, "Tengeneza muundo wangu"],
    ["Créer mon plan", "Create my plan", null, "Tengeneza mpango wangu"],
    ["Créer ma page de services", "Create my services page", null, "Tengeneza ukurasa wangu wa huduma"],
    ["Créer mon document", "Create my document", null, "Tengeneza hati yangu"],
    ["Créer mon guide", "Create my guide", null, "Tengeneza mwongozo wangu"],
    ["Créer ma page", "Create my page", null, "Tengeneza ukurasa wangu"],
    ["Connectez-vous pour créer votre page.", "Please sign in to create your page.", null, null],
    ["Générateur", "Generator", "Générateur", "Jenereta"],
    ["Créez votre page avec GLORY TSL", "Create your page with GLORY TSL", null, "Tengeneza ukurasa wako na GLORY TSL"],
    ["Décrivez ce que vous voulez : votre page est générée automatiquement, dans le style GLORY TSL, et publiée à votre adresse.",
      "Describe what you want: your page is generated automatically, in the GLORY TSL style, and published at your address.", null, null],
    ["Décrivez votre projet", "Describe your project", "Limbola projet na yo", "Eleza mradi wako"],
    ["Exemples :", "Examples:", "Bandakisa:", "Mifano:"],
    ["Adresse de votre page", "Your page address", "Adresse ya lokasa na yo", "Anwani ya ukurasa wako"],
    ["Langue de la page", "Page language", "Lokota ya lokasa", "Lugha ya ukurasa"],
    ["Générer ma page", "Generate my page", "Kosala lokasa na ngai", "Tengeneza ukurasa wangu"],
    ["Les pages sont générées automatiquement : relisez-les avant de les partager. Nous ne garantissons aucun résultat financier, et les contenus trompeurs ou interdits sont refusés.",
      "Pages are generated automatically: review them before sharing. We do not guarantee any financial result, and misleading or prohibited content is refused.", null, null],
    ["Génération en cours… cela peut prendre jusqu'à une minute.", "Generating… this can take up to a minute.", null, null],
    ["Votre page est prête", "Your page is ready", "Lokasa na yo ebongisami", "Ukurasa wako uko tayari"],
    ["Ouvrir", "Open", "Kofungola", "Fungua"],
    ["Copier le lien", "Copy link", "Kokopi lien", "Nakili kiungo"],
    ["Aperçu", "Preview", "Tala liboso", "Hakiki"],
    ["Mes sites", "My sites", "Ba sites na ngai", "Tovuti zangu"],
    ["Aucune page pour le moment.", "No pages yet.", null, null],
    ["Voir", "View", "Tala", "Angalia"],
    ["Régénérer", "Regenerate", null, "Tengeneza upya"],
    ["Supprimer", "Delete", "Kolongola", "Futa"],
    ["Sites", "Sites", "Ba sites", "Tovuti"],
    ["Suspendre", "Suspend", null, "Simamisha"],
    ["Réactiver", "Reactivate", null, "Washa tena"],
    ["Page publiée", "Page published", null, null],
    ["Lien copié", "Link copied", null, null],
    ["Questions importantes", "Important questions", "Mituna ya ntina", "Maswali muhimu"],
    ["Autre question ?", "Another question?", "Motuna mosusu?", "Swali lingine?"],
    ["Nous écrire", "Write to us", "Koma na biso", "Tuandikie"],
    ["WhatsApp", "WhatsApp", "WhatsApp", "WhatsApp"],
    ["Comment créer mon site ?", "How do I create my website?", null, "Nitengenezeje tovuti yangu?"],
    ["Connectez-vous, cliquez sur « Créer mon site » dans la section Offres, choisissez le service, décrivez votre projet et choisissez l'adresse de votre page. Elle est générée en moins d'une minute.",
      "Sign in, click “Create my website” in the Offers section, choose the service, describe your project and pick your page address. It is generated in under a minute.", null, null],
    ["Voir les offres", "See the offers", null, null],
    ["Combien ça coûte ?", "How much does it cost?", "Ntalo ya yango ezali boni?", "Inagharimu kiasi gani?"],
    ["Le prix et le délai de chaque prestation sont indiqués dans la section Offres et sur la page Tarifs, et confirmés par écrit sur le devis avant tout paiement.",
      "The price and deadline of each service are shown in the Offers section and on the Prices page, and confirmed in writing on the quote before any payment.", null, null],
    ["Voir les tarifs", "See prices", null, null],
    ["Comment payer ?", "How do I pay?", "Nakofuta ndenge nini?", "Nilipaje?"],
    ["Par M-Pesa, Orange Money ou Airtel Money, uniquement sur les numéros officiels indiqués sur la page Modalités de paiement. Ne payez jamais sur un autre numéro.",
      "By M-Pesa, Orange Money or Airtel Money, only to the official numbers listed on the Payment methods page. Never pay to any other number.", null, null],
    ["Comment suivre ma commande ?", "How do I track my order?", null, "Nifuatiliaje agizo langu?"],
    ["Connectez-vous, ouvrez votre profil puis « Mes commandes » : le statut et les notes de l'équipe s'y affichent.",
      "Sign in, open your profile then “My orders”: the status and the team's notes are shown there.", null, null],
    ["Garantissez-vous des résultats ?", "Do you guarantee results?", null, null],
    ["Non. Nous ne promettons aucun résultat financier et nous ne vendons ni faux abonnés, ni faux avis.",
      "No. We promise no financial result and we do not sell fake followers or fake reviews.", null, null],
    ["Que faire si je trouve un bug ?", "What if I find a bug?", null, null],
    ["Ouvrez votre profil puis « Signaler un bug » : décrivez le problème et notre équipe l'examinera.",
      "Open your profile then “Report a bug”: describe the problem and our team will look into it.", null, null],
    ["Mes données sont-elles protégées ?", "Is my data protected?", null, null],
    ["Elles ne sont pas vendues et servent uniquement à répondre à vos demandes et à gérer vos commandes.",
      "It is not sold and is only used to answer your requests and manage your orders.", null, null],
    ["Comment vous contacter ?", "How can I contact you?", "Nakoki kosolola na bino ndenge nini?", "Nawezaje kuwasiliana nanyi?"],
    ["Par le formulaire de contact ou par e-mail à luniaiatslgroupe@gmail.com. Réponse sous 48 heures ouvrées.",
      "Through the contact form or by email at luniaiatslgroupe@gmail.com. We reply within 48 business hours.", null, null],

    ["Activer les notifications", "Enable notifications", "Kobanda notifications", "Washa arifa"],
    ["Notifications activées ✓", "Notifications enabled ✓", null, "Arifa zimewashwa ✓"],
    ["Notifications activées", "Notifications enabled", null, null],
    ["Notifications bloquées", "Notifications blocked", null, null],

    // ---- Messages à l'écran
    ["Connexion réussie", "Signed in", null, null],
    ["Bienvenue sur GLORY TSL GROUP.", "Welcome to GLORY TSL GROUP.", "Boyei malamu na GLORY TSL GROUP.", "Karibu GLORY TSL GROUP."],
    ["Déconnexion", "Signed out", null, null],
    ["À bientôt sur GLORY TSL GROUP.", "See you soon on GLORY TSL GROUP.", null, null],
    ["Profil enregistré.", "Profile saved.", null, null],
    ["Message envoyé.", "Message sent.", null, null],
    ["Bug signalé", "Bug reported", null, null],
    ["Merci, notre équipe va examiner votre signalement.", "Thank you, our team will review your report.", null, null],
    ["Nouveau message de GLORY TSL GROUP", "New message from GLORY TSL GROUP", null, null],
    ["Connexion requise", "Sign-in required", null, null],
    ["Connectez-vous pour envoyer votre demande.", "Please sign in to send your request.", null, null],
    ["Demande envoyée", "Request sent", null, null],
    ["Nous vous répondons sous 48 heures ouvrées.", "We will reply within 48 business hours.", null, null],
    ["Mise à jour de votre commande", "Update on your order", null, null]
  ];

  // ---------------------------------------------------------------- dictionnaire
  function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }

  var D = { en: {}, ln: {}, sw: {} };
  ROWS.forEach(function (r) {
    var k = norm(r[0]);
    ["en", "ln", "sw"].forEach(function (l, i) { if (r[i + 1]) D[l][k] = r[i + 1]; });
  });

  var lang = "fr";
  try { lang = localStorage.getItem(KEY) || "fr"; } catch (e) { /* ignoré */ }
  if (lang !== "fr" && !D[lang]) lang = "fr";

  function tr(raw) {
    if (lang === "fr") return raw;
    var v = D[lang][norm(raw)];
    if (!v) return raw;
    return raw.match(/^\s*/)[0] + v + raw.match(/\s*$/)[0];
  }

  // ---------------------------------------------------------------- application
  var origText = new WeakMap();
  var lastSet = new WeakMap();
  var origAttr = new WeakMap();
  var ATTRS = ["placeholder", "aria-label", "alt", "title"];
  var SKIP = "script,style,textarea,[data-no-i18n]";

  function doText(node) {
    var parent = node.parentElement;
    if (!parent || parent.closest(SKIP)) return;
    var cur = node.nodeValue;
    if (!/\S/.test(cur) && !origText.has(node)) return;
    if (!origText.has(node) || (lastSet.has(node) && lastSet.get(node) !== cur)) origText.set(node, cur);
    var out = tr(origText.get(node));
    lastSet.set(node, out);
    if (cur !== out) node.nodeValue = out;
  }

  function doAttrs(el) {
    if (el.closest && el.closest("[data-no-i18n]")) return;
    var rec = origAttr.get(el) || {};
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var cur = el.getAttribute(a);
      var entry = rec[a];
      if (!entry || entry.set !== cur) entry = { orig: cur, set: cur };
      var out = tr(entry.orig);
      entry.set = out;
      if (cur !== out) el.setAttribute(a, out);
      rec[a] = entry;
    });
    origAttr.set(el, rec);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var n;
    var nodes = [];
    while ((n = tw.nextNode())) nodes.push(n);
    nodes.forEach(doText);
    if (root.matches && root.matches("[placeholder],[aria-label],[alt],[title]")) doAttrs(root);
    root.querySelectorAll("[placeholder],[aria-label],[alt],[title]").forEach(doAttrs);
  }

  var origTitle = document.title;
  function doTitle() { document.title = tr(origTitle); }

  var observer = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
    });
  });

  // ---------------------------------------------------------------- note sur les pages légales
  var LEGAL_NOTE = {
    en: "Legal documents are authoritative in French. This page is shown in French for accuracy.",
    ln: "Mikanda ya mibeko ezali na Lifalansé mpo na bosembo. Lokasa oyo ezali na Lifalansé.",
    sw: "Nyaraka za kisheria zinategemea toleo la Kifaransa. Ukurasa huu umeonyeshwa kwa Kifaransa ili kuwa sahihi."
  };

  function legalNote() {
    var hero = document.querySelector(".legal-hero");
    if (!hero) return;
    var note = hero.querySelector(".lang-note");
    if (lang === "fr") { if (note) note.remove(); return; }
    if (!note) {
      note = document.createElement("p");
      note.className = "lang-note";
      note.setAttribute("data-no-i18n", "");
      hero.appendChild(note);
    }
    note.textContent = LEGAL_NOTE[lang];
  }

  // ---------------------------------------------------------------- changement de langue
  function syncSelectors() {
    document.querySelectorAll(".lang-select").forEach(function (sel) { sel.value = lang; });
  }

  function setLang(next) {
    if (next !== "fr" && !D[next]) return;
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch (e) { /* ignoré */ }
    document.documentElement.lang = lang;
    walk(document.body);
    doTitle();
    legalNote();
    syncSelectors();
    window.dispatchEvent(new CustomEvent("glory-lang", { detail: lang }));
  }

  function buildSelectors() {
    document.querySelectorAll(".lang-select").forEach(function (sel) {
      if (!sel.options.length) {
        LANGS.forEach(function (l) {
          var o = document.createElement("option");
          o.value = l[0];
          o.textContent = l[1];
          o.setAttribute("data-no-i18n", "");
          sel.appendChild(o);
        });
      }
      sel.addEventListener("change", function () { setLang(sel.value); });
    });
    labelSelectors();
    if (window.matchMedia) {
      var mq = window.matchMedia("(max-width: 760px)");
      if (mq.addEventListener) mq.addEventListener("change", labelSelectors);
    }
    syncSelectors();
  }

  // Noms complets sur ordinateur, codes courts (FR, EN, LN, SW) sur téléphone
  function labelSelectors() {
    var short = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    document.querySelectorAll(".lang-select").forEach(function (sel) {
      Array.prototype.forEach.call(sel.options, function (o) {
        var full = LANGS.filter(function (l) { return l[0] === o.value; })[0];
        if (full) o.textContent = short ? full[0].toUpperCase() : full[1];
      });
    });
  }

  window.gloryI18n = {
    t: function (fr) { return tr(fr); },
    lang: function () { return lang; },
    set: setLang
  };

  buildSelectors();
  document.documentElement.lang = lang;
  walk(document.body);
  doTitle();
  legalNote();
  observer.observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ATTRS
  });
})();
