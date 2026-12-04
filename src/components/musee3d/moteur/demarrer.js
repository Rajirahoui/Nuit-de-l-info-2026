// Moteur du musée 3D : portage fidèle de la maquette validée (V10, issue #6).
// Rendu WebGL, exclu de la couverture (tâche #72). La logique testable vit dans ../plan et ../interface.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { construire as zone_atrium } from "../zones/atrium.js";
import { construire as zone_defis } from "../zones/defis.js";
import { construire as zone_sante } from "../zones/sante.js";
import { construire as zone_espace } from "../zones/espace.js";
import { construire as zone_jeu } from "../zones/jeu.js";
import { construire as zone_boutique } from "../zones/boutique.js";
import { construire as zone_numerique } from "../zones/numerique.js";
import { construire as zone_climat } from "../zones/climat.js";
import { lienDe } from "../plan/liens";
import { creerCadence } from "./cadence";

export async function demarrerMusee(canvasEl, plan, rappels = {}) {
const ac = new AbortController();
// Chaque écouteur est noté pour être retiré à l'arrêt (sans dépendre du support de « signal »).
const ecouteurs = [];
const on = (cible, type, fn, opts) => { cible.addEventListener(type, fn, opts); ecouteurs.push([cible, type, fn, opts]); };
const retirerEcouteurs = () => { for (const [cible, type, fn, opts] of ecouteurs.splice(0)) cible.removeEventListener(type, fn, opts); ac.abort(); };
const RACINE = canvasEl.closest(".musee3d") || document.body;
const API = { allerA: () => false, allerZone: () => {}, mode: () => {}, arreter: retirerEcouteurs };


/* ---------- Images disponibles à côté de la page ---------- */
// Uniquement de vraies photos libres (Wikimedia Commons), aucune image générée
const IMG = {};
let MODE = "photo";
let CREDITS = {};
let MODEL_CREDITS = [];

/* ---------- Données (exemples : le vrai contenu viendra de la tâche #12) ---------- */
const GRADES = {
  "Commune":    { bg: "#F5F5F4", fg: "#44403C" },
  "Rare":       { bg: "#DBEAFE", fg: "#1E40AF" },
  "Épique":     { bg: "#EDE9FE", fg: "#5B21B6" },
  "Légendaire": { bg: "#FEF3C7", fg: "#92400E" },
  "Mythique":   { bg: "#1E1B4B", fg: "#F5B301" },
};
const INVENTIONS = [
  { id: "smartphone", year: 2007, name: "Le smartphone tactile", grade: "Légendaire", theme: "Communication", motif: "phone", pal: ["#1B2A3A", "#2F4A66", "#D9A441", "#F4EFE7"], text: "Un ordinateur, un appareil photo et un GPS dans la poche. Il a mis Internet dans la main de milliards de personnes.", impact: ["Le savoir accessible partout", "Paiement et soins à distance"] },
  { id: "crispr", year: 2012, name: "CRISPR, les ciseaux génétiques", grade: "Épique", theme: "Santé", motif: "helix", pal: ["#2B1D3A", "#5B3A7A", "#C77DFF", "#F4EFE7"], text: "Une méthode simple pour corriger un gène. Elle ouvre la voie au traitement de maladies héréditaires.", impact: ["Recherche médicale accélérée", "Premières thérapies géniques"] },
  { id: "fusee", year: 2015, name: "La fusée qui revient se poser", grade: "Rare", theme: "Espace", motif: "rocket", pal: ["#0F1B33", "#22385F", "#E8743B", "#F4EFE7"], text: "Un lanceur qui atterrit et repart. Le prix d’un accès à l’espace chute.", impact: ["Satellites moins chers", "Missions plus fréquentes"] },
  { id: "arn", year: 2020, name: "Le vaccin à ARN messager", grade: "Légendaire", theme: "Santé", motif: "vial", pal: ["#3A1420", "#7A2238", "#F2B5A0", "#F4EFE7"], text: "Un vaccin conçu en quelques jours à partir du code génétique d’un virus.", impact: ["Réponse rapide aux épidémies", "Pistes contre certains cancers"] },
  { id: "ia", year: 2022, name: "Les assistants IA conversationnels", grade: "Épique", theme: "Communication", motif: "chat", pal: ["#14302B", "#1F5A50", "#7FD1B9", "#F4EFE7"], text: "Des IA qui répondent en langage courant et aident à écrire, coder et apprendre.", impact: ["Aide à l’apprentissage", "Outils accessibles à tous"] },
  { id: "pansement", year: 2031, name: "Le pansement intelligent", grade: "Rare", theme: "Santé", motif: "bandage", pal: ["#2E2A4F", "#4B4580", "#F5B301", "#F4EFE7"], text: "Il suit la cicatrisation et alerte le soignant au premier signe d’infection. Le suivi des plaies se fait à domicile.", impact: ["Moins de séjours à l’hôpital", "Soins loin des grandes villes"] },
  { id: "batterie", year: 2034, name: "La batterie solide grand public", grade: "Rare", theme: "Énergie", motif: "battery", pal: ["#152A1E", "#2D5A3C", "#9BE15D", "#F4EFE7"], text: "Plus sûre, plus dense, rechargée en dix minutes. Elle fait basculer la voiture et la maison vers l’électrique.", impact: ["Stockage du solaire la nuit", "Fin des pannes de batterie"] },
  { id: "voix", year: 2038, name: "Le diagnostic par la voix", grade: "Commune", theme: "Santé", motif: "waves", pal: ["#1A2440", "#2F4373", "#8DB4FF", "#F4EFE7"], text: "Quelques phrases enregistrées suffisent pour repérer les premiers signes de plusieurs maladies.", impact: ["Dépistage précoce", "Un téléphone suffit"] },
  { id: "fusion", year: 2042, name: "La fusion compacte", grade: "Mythique", theme: "Énergie", motif: "atom", pal: ["#120F2A", "#1E1B4B", "#F5B301", "#FFF4D6"], text: "Une énergie abondante et sans carbone, produite par un réacteur de la taille d’un camion.", impact: ["Électricité propre partout", "Dessalement de l’eau de mer"] },
  { id: "organe", year: 2045, name: "L’organe imprimé sur mesure", grade: "Légendaire", theme: "Santé", motif: "heart", pal: ["#3B1414", "#6E2323", "#F0A07A", "#F4EFE7"], text: "Un organe imprimé à partir des cellules du patient. Les listes d’attente de greffe disparaissent.", impact: ["Aucun rejet", "Des milliers de vies sauvées"] },
  { id: "liseuse", year: 2007, name: "La liseuse à encre électronique", grade: "Commune", theme: "Communication", motif: "phone", pal: ["#2A2A28", "#4A4A46", "#D9D4C7", "#F4EFE7"], text: "Un écran qui imite le papier et ne consomme presque rien. Des milliers de livres tiennent dans une poche.", impact: ["Lecture sans fatigue des yeux", "Des bibliothèques entières partout"] },
  { id: "imprimante3d", year: 2009, name: "L’imprimante 3D de bureau", grade: "Rare", theme: "Fabrication", motif: "gears", pal: ["#1E2A33", "#35505F", "#F28C28", "#F4EFE7"], text: "Elle fabrique un objet couche par couche à partir d’un fichier. Prototypes, pièces de rechange et prothèses deviennent accessibles.", impact: ["Réparer au lieu de jeter", "Prothèses à bas coût"] },
  { id: "voitureelec", year: 2010, name: "La voiture électrique de série", grade: "Rare", theme: "Énergie", motif: "battery", pal: ["#13262E", "#22495A", "#7FD1E0", "#F4EFE7"], text: "Des voitures sans moteur à essence, produites en grande série et rechargées sur le réseau.", impact: ["Air plus propre en ville", "Moins de pétrole importé"] },
  { id: "higgs", year: 2012, name: "La découverte du boson de Higgs", grade: "Légendaire", theme: "Science", motif: "atom", pal: ["#1A1030", "#3A2266", "#F5B301", "#F4EFE7"], text: "Les physiciens détectent la particule qui explique la masse des autres, prédite cinquante ans plus tôt.", impact: ["Le modèle standard confirmé", "Des milliers de chercheurs réunis"] },
  { id: "drone", year: 2013, name: "Le drone grand public", grade: "Commune", theme: "Mobilité", motif: "rocket", pal: ["#1B2A33", "#2F4A5A", "#9BD1F0", "#F4EFE7"], text: "Un petit hélicoptère à quatre hélices, stable et facile à piloter, avec une caméra embarquée.", impact: ["Secours en montagne", "Inspection des ouvrages"] },
  { id: "trounoir", year: 2019, name: "La première image d’un trou noir", grade: "Légendaire", theme: "Espace", motif: "atom", pal: ["#0E0808", "#3A1A0A", "#F5A623", "#FFE2B0"], text: "Huit radiotélescopes reliés à travers la planète photographient l’ombre du trou noir de la galaxie M87.", impact: ["Einstein vérifié une fois de plus", "Une collaboration mondiale"] },
  { id: "alphafold", year: 2020, name: "AlphaFold, la forme des protéines", grade: "Épique", theme: "Santé", motif: "helix", pal: ["#102A2A", "#1F5050", "#7FE0C9", "#F4EFE7"], text: "Une IA prédit la forme 3D des protéines en quelques minutes, un problème resté ouvert pendant cinquante ans.", impact: ["Médicaments conçus plus vite", "Des millions de structures publiées"] },
  { id: "jwst", year: 2021, name: "Le télescope spatial James-Webb", grade: "Épique", theme: "Espace", motif: "atom", pal: ["#0B1230", "#1E2A5A", "#F5C451", "#F4EFE7"], text: "Un miroir doré de 6,5 mètres qui observe les premières galaxies de l’Univers en infrarouge.", impact: ["Les premières galaxies observées", "Des atmosphères d’exoplanètes analysées"] },
  { id: "perovskite", year: 2009, name: "La cellule solaire pérovskite", grade: "Rare", theme: "Climat", motif: "battery", pal: ["#1C2A1A", "#33502F", "#B8E07A", "#F4EFE7"], text: "Un cristal bon marché qui capte la lumière presque aussi bien que le silicium. Les panneaux deviennent plus légers et moins chers.", impact: ["Solaire moins cher", "Panneaux souples et légers"] },
  { id: "eolienneenmer", year: 2017, name: "L’éolienne géante en mer", grade: "Épique", theme: "Climat", motif: "atom", pal: ["#12263A", "#24476A", "#CFE6F5", "#F4EFE7"], text: "Des éoliennes plus hautes que des tours, plantées au large où le vent ne faiblit presque jamais.", impact: ["Électricité sans carbone", "Des millions de foyers alimentés"] },
  { id: "trainhydrogene", year: 2018, name: "Le train à hydrogène", grade: "Rare", theme: "Mobilité", motif: "rocket", pal: ["#1A2230", "#2E4058", "#9FD3FF", "#F4EFE7"], text: "Un train qui roule sans caténaire ni diesel : sa pile à combustible ne rejette que de la vapeur d’eau.", impact: ["Lignes non électrifiées décarbonées", "Moins de bruit"] },
  { id: "veloelectrique", year: 2018, name: "Le vélo électrique en libre-service", grade: "Commune", theme: "Mobilité", motif: "waves", pal: ["#183022", "#2C5A3E", "#9BE15D", "#F4EFE7"], text: "Des vélos à assistance à chaque coin de rue : les collines et les longues distances deviennent faciles.", impact: ["Moins de voitures en ville", "Trajets plus sains"] },
  { id: "captureco2", year: 2021, name: "La capture du CO₂ dans l’air", grade: "Épique", theme: "Climat", motif: "leaf", pal: ["#142A26", "#255048", "#8FE3C9", "#F4EFE7"], text: "Des ventilateurs géants aspirent l’air et en retirent le dioxyde de carbone, stocké ensuite dans la roche.", impact: ["CO₂ retiré de l’atmosphère", "Stockage durable sous terre"] },
  { id: "pompechaleur", year: 2022, name: "La pompe à chaleur pour tous", grade: "Commune", theme: "Climat", motif: "gears", pal: ["#22262B", "#3D444D", "#F2C14E", "#F4EFE7"], text: "Elle puise les calories de l’air extérieur pour chauffer la maison, avec trois fois moins d’électricité qu’un radiateur.", impact: ["Chauffage sans fioul", "Factures divisées"] },
  { id: "cobot", year: 2008, name: "Le robot collaboratif", grade: "Rare", theme: "Fabrication", motif: "gears", pal: ["#1E2328", "#39424C", "#F28C28", "#F4EFE7"], text: "Un bras robotisé assez sûr pour travailler à côté des humains, sans cage, et programmé en lui montrant le geste.", impact: ["Tâches pénibles automatisées", "Petites usines équipées"] },
  { id: "raspberrypi", year: 2012, name: "L’ordinateur à 35 dollars", grade: "Commune", theme: "Fabrication", motif: "chat", pal: ["#1A2A1E", "#2E4A34", "#E5484D", "#F4EFE7"], text: "Un ordinateur complet de la taille d’une carte de crédit, pensé pour apprendre la programmation.", impact: ["Des millions d’élèves initiés", "Prototypes à bas coût"] },
  { id: "montreconnectee", year: 2015, name: "La montre connectée", grade: "Commune", theme: "Communication", motif: "phone", pal: ["#1C1C24", "#33334A", "#8EA7FF", "#F4EFE7"], text: "Au poignet, elle affiche les messages, compte les pas et surveille le rythme cardiaque.", impact: ["Alerte en cas de chute", "Suivi de santé au quotidien"] },
  { id: "antenne5g", year: 2019, name: "Le réseau mobile 5G", grade: "Rare", theme: "Communication", motif: "waves", pal: ["#141A2E", "#26305A", "#7FD1E0", "#F4EFE7"], text: "Un réseau mobile bien plus rapide et réactif, qui relie aussi les objets, les usines et les véhicules.", impact: ["Internet fixe sans câble", "Objets connectés en masse"] },
];
const DEFIS = [
  { id: "greenskill", name: "GreenSkill", goal: "Gagner", motif: "leaf", pal: ["#10261A", "#1F4A31", "#7BD389", "#F4EFE7"], text: "Un skill Claude qui détecte, corrige et chiffre le code gourmand, lancé par /greenskill-analyser.", where: "Rapport avant/après sur l’appli du musée." },
  { id: "mcp", name: "IA qu’à demander", goal: "Gagner", motif: "plug", pal: ["#161B33", "#2A3466", "#8EA7FF", "#F4EFE7"], text: "Un serveur MCP branché au vrai site : au moins 3 tools dont un qui agit, plus un README.", where: "L’assistant cherche une invention, ouvre une fiche, compose une visite." },
  { id: "ux", name: "All in sur l’expérience utilisateur", goal: "Podium", motif: "cards", pal: ["#2A0E14", "#6B1424", "#F5B301", "#F4EFE7"], text: "Une mécanique casino utile, avec une IA utile, intégrée au projet. Aucun argent réel.", where: "La roulette du grand salon, la course d’inventions et le croupier IA." },
  { id: "tps", name: "Développez façon TPS", goal: "P1", motif: "gears", pal: ["#1F1F1F", "#3A3A3A", "#E5484D", "#F4EFE7"], text: "Repo public, workflow Toyota, Quality Gate SonarCloud sur main, au moins 20 commits, couverture de tests.", where: "Andon : Quality Gate rouge, on répare avant tout le reste." },
  { id: "cameleon", name: "Description Produit Caméléon", goal: "Podium", motif: "chameleon", pal: ["#0F2A2A", "#1D5555", "#F2C14E", "#F4EFE7"], text: "Une page produit qui s’adapte à l’article, niveaux 1 à 4.", where: "Juste à côté : la boutique sport. Chaque fiche change selon l’article." },
];
const PRODUITS = [
  { id: "sac", name: "Sac à dos de randonnée 20 L", rayon: "Randonnée", motif: "backpack", pal: ["#E9EEF5", "#C9D6E8", "#1F5FBF", "#F28C28"], opt: { label: "Taille", values: ["S", "M", "L"], pick: 1 }, details: ["Poche à eau", "Dos ventilé", "Housse de pluie intégrée"], acc: ["Gourde 1 L", "Bâtons de marche"], second: "Réparable en magasin, reprise possible.", f2046: "Son tissu recharge ton téléphone au soleil pendant la marche.", inv: "batterie", coins: 80 },
  { id: "tente", name: "Tente de camping 2 places", rayon: "Camping", motif: "tent", pal: ["#E8F0E9", "#C8DCCB", "#3F7D4E", "#F28C28"], opt: { label: "Places", values: ["2", "3", "4"], pick: 0 }, details: ["Montage en 2 minutes", "Chambre occultante", "Imperméable"], acc: ["Matelas gonflable", "Lampe frontale"], second: "Arceaux remplaçables à l’unité.", f2046: "Le camp est chauffé par une pile à fusion miniature.", inv: "fusion", coins: 120 },
  { id: "ballon", name: "Ballon de football taille 5", rayon: "Sports collectifs", motif: "ball", pal: ["#F1F1EF", "#DADAD6", "#1C1917", "#1F5FBF"], opt: { label: "Taille", values: ["3", "4", "5"], pick: 2 }, details: ["Cousu machine", "Vessie butyle", "Rebond régulier"], acc: ["Pompe", "Sac à ballons"], second: "Recyclé en revêtement de terrain en fin de vie.", f2046: "Un capteur intégré mesure chaque frappe et conseille le joueur.", inv: "ia", coins: 60 },
  { id: "gourde", name: "Gourde isotherme 0,5 L", rayon: "Randonnée", motif: "bottle", pal: ["#EEF3F6", "#D3E0E8", "#0E7C86", "#F28C28"], opt: { label: "Contenance", values: ["0,5 L", "1 L"], pick: 0 }, details: ["Garde le froid 12 h", "Sans BPA", "Passe au lave-vaisselle"], acc: ["Housse", "Bouchon sport"], second: "Bouchon et joint vendus séparément.", f2046: "Elle mesure ton hydratation et te prévient avant le coup de chaud.", inv: "pansement", coins: 40 },
];
const byId = {};
INVENTIONS.forEach((d) => (byId[d.id] = { ...d, kind: "invention", room: "hall" }));
DEFIS.forEach((d) => (byId[d.id] = { ...d, kind: "defi", room: "defis" }));
PRODUITS.forEach((d) => (byId[d.id] = { ...d, kind: "produit", room: "boutique" }));

const ROOMS = {
  jeu: { label: "Salle de jeu", spawn: [-11.6, -12.0, Math.PI / 2] },
  comm: { label: "Communication & Fabrication", spawn: [11.6, -12.0, -Math.PI / 2] },
  climat: { label: "Climat & Mobilité", spawn: [-11.6, 5.0, Math.PI / 2] },
  sante: { label: "Aile Santé", spawn: [0, -16.4, 0] },
  espace: { label: "Aile Espace & Énergie", spawn: [0, 10.4, Math.PI] },
  hall: { label: "Atrium d’entrée", spawn: [0, 6.5, 0] },
  defis: { label: "Salle des défis", spawn: [-11.6, -4, Math.PI / 2] },
  boutique: { label: "Boutique Decathlon", spawn: [11.6, -4, -Math.PI / 2] },
};

/* ---------- Liens vers les pages de l'appli (contenu de la maquette, provisoire) ---------- */
const ID_APPLI = { crispr: "crispr-cas9", arn: "vaccins-arnm", alphafold: "alphafold", fusee: "fusee-reutilisable", jwst: "james-webb", smartphone: "smartphone-tactile", ia: "ia-generative", captureco2: "capture-co2", veloelectrique: "velo-libre-service", fusion: "fusion-reseau", perovskite: "solaire-moins-cher" };
const SALLE_DU_THEME = { "Santé": "sante", Communication: "numerique", Fabrication: "numerique", Climat: "climat", "Énergie": "climat", "Mobilité": "climat", Espace: "espace", Science: "espace" };
function lienPour(id) {
  const it = byId[id]; if (!it) return null;
  if (it.lien) return it.lien;
  if (it.kind === "invention") return ID_APPLI[id] ? `/inventions/${ID_APPLI[id]}` : `/salles/${SALLE_DU_THEME[it.theme] || ""}`.replace(/\/$/, "");
  if (it.kind === "defi") return id === "ux" ? "/casino/course" : `/defis/${id}`;
  return "/boutique";
}
// Éléments du plan (plan/types.ts) traduits au format des cadres de la maquette, enregistrés pour le clic, l'étiquette et ?voir=
const PALETTES = { Commune: ["#24312A", "#3E5A49", "#9CC5A1", "#F4EFE7"], Rare: ["#1A2A44", "#2F4C7A", "#8EB4FF", "#F4EFE7"], "Épique": ["#2E1A44", "#55307A", "#C59BFF", "#F4EFE7"], "Légendaire": ["#3A2A0E", "#7A5A1C", "#F5B301", "#F4EFE7"], Mythique: ["#2A0E14", "#6B1424", "#F5B301", "#F4EFE7"] };
const MOTIFS_INVENTION = ["phone", "helix", "rocket", "vial", "battery", "waves", "atom", "heart", "leaf", "gears"];
const MOTIF_DEFI = { greenskill: "leaf", mcp: "plug", ux: "cards", tps: "gears", cameleon: "chameleon" };
function versItem(e) {
  if (!e || !e.type) return e;
  const id = e.type === "salle" || e.type === "jeu" ? `${e.type}-${e.id}` : e.id;
  const base = { id, lien: lienDe(e), name: e.titre ?? e.nom, pal: PALETTES[e.grade] ?? PALETTES.Rare, motif: MOTIFS_INVENTION[hashStr(id) % MOTIFS_INVENTION.length] };
  const it = e.type === "invention" ? { ...base, kind: "invention", year: e.annee, grade: e.grade, theme: "", ...(e.grade === "Mythique" && { motif: "cards" }) }
    : e.type === "defi" ? { ...base, kind: "defi", goal: e.objectif, motif: MOTIF_DEFI[e.id] ?? "cards" }
    : e.type === "salle" ? { ...base, kind: "salle", sub: e.accroche }
    : e.type === "jeu" ? { ...base, kind: "jeu", sub: "Casino des inventions", motif: "cards" }
    : { ...base, kind: "produit", rayon: "Boutique Decathlon", motif: "backpack" };
  byId[id] = it;
  if (e.type === "invention" && e.image) IMG[id] = e.image;
  return it;
}
const ZONE_VERS_SALLE = { atrium: "hall", numerique: "comm" }, SALLE_VERS_ZONE = { hall: "atrium", comm: "numerique" };

/* ---------- Outils ---------- */
const $ = (s) => document.querySelector(s);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const alea = rng(2046);
function hashStr(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function place(o, p) { if (p.position) o.position.copy(p.position); if (p.rotation) o.rotation.copy(p.rotation); if (p.scale) o.scale.copy(p.scale); return o; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

/* ---------- Illustrations de secours (quand il n'y a pas encore d'image) ---------- */
const MOTIFS = {
  phone(g, cx, cy, p) { g.lineWidth = 16; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 85, cy - 160, 170, 320, 28); g.stroke(); g.fillStyle = p[2]; g.globalAlpha = 0.85; g.fillRect(cx - 60, cy - 120, 120, 210); g.globalAlpha = 1; },
  helix(g, cx, cy, p) { g.lineWidth = 14; for (let k = 0; k < 2; k++) { g.strokeStyle = k ? p[2] : p[3]; g.beginPath(); for (let y = -190; y <= 190; y += 6) { const x = Math.sin(y / 48 + k * Math.PI) * 80; y === -190 ? g.moveTo(cx + x, cy + y) : g.lineTo(cx + x, cy + y); } g.stroke(); } },
  rocket(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.moveTo(cx, cy - 190); g.quadraticCurveTo(cx + 80, cy - 80, cx + 55, cy + 100); g.lineTo(cx - 55, cy + 100); g.quadraticCurveTo(cx - 80, cy - 80, cx, cy - 190); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx - 40, cy + 110); g.quadraticCurveTo(cx, cy + 230, cx + 40, cy + 110); g.fill(); },
  vial(g, cx, cy, p) { g.lineWidth = 14; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 60, cy - 120, 120, 260, 18); g.stroke(); g.fillStyle = p[2]; g.fillRect(cx - 50, cy - 10, 100, 140); g.fillStyle = p[3]; g.fillRect(cx - 72, cy - 170, 144, 46); },
  chat(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 190, cy - 140, 240, 140, 30); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 40, cy + 10, 230, 120, 30); g.fill(); },
  bandage(g, cx, cy, p) { g.save(); g.translate(cx, cy); g.rotate(-0.35); g.fillStyle = p[3]; g.beginPath(); g.roundRect(-220, -70, 440, 140, 70); g.fill(); g.fillStyle = p[1]; g.fillRect(-70, -55, 140, 110); g.restore(); },
  battery(g, cx, cy, p) { g.lineWidth = 16; g.strokeStyle = p[3]; g.beginPath(); g.roundRect(cx - 200, cy - 90, 380, 180, 20); g.stroke(); g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx + 10, cy - 70); g.lineTo(cx - 60, cy + 10); g.lineTo(cx - 5, cy + 10); g.lineTo(cx - 25, cy + 75); g.lineTo(cx + 60, cy - 15); g.lineTo(cx + 5, cy - 15); g.closePath(); g.fill(); },
  waves(g, cx, cy, p) { g.lineCap = "round"; [40, 90, 160, 220, 120, 260, 180, 100, 200, 70, 30].forEach((h, i) => { g.lineWidth = 22; g.strokeStyle = i % 3 ? p[3] : p[2]; g.beginPath(); g.moveTo(cx - 250 + i * 50, cy - h / 2); g.lineTo(cx - 250 + i * 50, cy + h / 2); g.stroke(); }); },
  atom(g, cx, cy, p) { g.lineWidth = 10; g.strokeStyle = p[3]; for (let k = 0; k < 3; k++) { g.save(); g.translate(cx, cy); g.rotate((k * Math.PI) / 3); g.beginPath(); g.ellipse(0, 0, 210, 72, 0, 0, 7); g.stroke(); g.restore(); } g.fillStyle = p[2]; g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fill(); },
  heart(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx, cy + 170); g.bezierCurveTo(cx - 260, cy + 10, cx - 170, cy - 190, cx, cy - 80); g.bezierCurveTo(cx + 170, cy - 190, cx + 260, cy + 10, cx, cy + 170); g.fill(); },
  leaf(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx - 170, cy + 150); g.bezierCurveTo(cx - 190, cy - 120, cx + 60, cy - 200, cx + 190, cy - 170); g.bezierCurveTo(cx + 170, cy + 40, cx - 20, cy + 170, cx - 170, cy + 150); g.fill(); },
  plug(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 90, cy - 60, 180, 150, 24); g.fill(); g.fillRect(cx - 55, cy - 150, 26, 90); g.fillRect(cx + 29, cy - 150, 26, 90); },
  cards(g, cx, cy, p) { [[-70, -0.25, p[3]], [60, 0.2, p[2]]].forEach(([dx, r, c]) => { g.save(); g.translate(cx + dx, cy); g.rotate(r); g.fillStyle = c; g.beginPath(); g.roundRect(-95, -140, 190, 280, 16); g.fill(); g.restore(); }); },
  gears(g, cx, cy, p) { g.fillStyle = p[3]; g.beginPath(); g.arc(cx - 60, cy + 20, 100, 0, 7); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.arc(cx + 120, cy - 90, 62, 0, 7); g.fill(); },
  chameleon(g, cx, cy, p) { g.lineWidth = 34; g.lineCap = "round"; g.strokeStyle = p[2]; g.beginPath(); for (let a = 0; a < 11; a += 0.1) { const r = 12 + a * 13; const x = cx - 60 + Math.cos(a) * r, y = cy + 40 + Math.sin(a) * r; a === 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); },
  backpack(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 120, cy - 170, 240, 330, 60); g.fill(); g.fillStyle = p[3]; g.beginPath(); g.roundRect(cx - 85, cy + 20, 170, 110, 22); g.fill(); },
  tent(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.moveTo(cx, cy - 170); g.lineTo(cx + 240, cy + 140); g.lineTo(cx - 240, cy + 140); g.closePath(); g.fill(); },
  ball(g, cx, cy, p) { g.fillStyle = "#FFFFFF"; g.beginPath(); g.arc(cx, cy, 170, 0, 7); g.fill(); g.fillStyle = p[2]; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.fill(); },
  bottle(g, cx, cy, p) { g.fillStyle = p[2]; g.beginPath(); g.roundRect(cx - 75, cy - 120, 150, 300, 30); g.fill(); },
};
function paintArt(item, w = 768, h = 576) {
  const c = canvas(w, h), g = c.getContext("2d"), r = rng(hashStr(item.id)), p = item.pal;
  g.fillStyle = p[0]; g.fillRect(0, 0, w, h); g.lineCap = "round";
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.strokeStyle = p[1 + (i % 2)]; g.lineWidth = 6 + r() * 26; const x = r() * w, y = r() * h, a = r() * Math.PI, l = 20 + r() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 30, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 30, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.globalAlpha = 1; MOTIFS[item.motif](g, w / 2, h / 2, p);
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.35)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}
/* Quelle image montrer pour un objet, selon le mode */
function imageFor(id) { return IMG[id] ? { src: IMG[id], kind: "photo" } : null; }

/* ---------- Démarrage ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: "high-performance" }); } catch (e) { renderer = null; }
let applyMode = async () => {};

async function boot(saved) {
  try { await Promise.race([Promise.all(['600 64px "Fraunces"', '700 64px "Fraunces"', '400 64px "Fraunces"', '700 40px "Inter"', '600 40px "Inter"', '500 40px "Inter"'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
  const getJ = (u) => fetch(u).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const [cr, cs] = await Promise.all([getJ("/musee3d/img/reelles/credits.json"), getJ("/musee3d/img/photos/credits.json")]);
  for (const id of Object.keys(cs)) if (byId[id] && byId[id].kind === "produit") { IMG[id] = `/musee3d/img/photos/${id}.jpg`; CREDITS[id] = cs[id]; }
  for (const id of Object.keys(cr)) if (byId[id]) { IMG[id] = `/musee3d/img/reelles/${id}.jpg`; CREDITS[id] = cr[id]; }
  renderCredits();
  buildList();
  if (saved && saved.mode) MODE = saved.mode;
  syncModeButtons();
  if (!renderer) { $("#loader").hidden = true; $("#no3d").hidden = false; openList(); $("#close-list").hidden = true; return; }
  await build3D(saved || {});
  $("#loader").hidden = true;
}

/* ---------- Monde 3D ---------- */
async function build3D(saved) {
  const LOWQ = /(^|[?&#])lowq=1/.test(location.search + location.hash); // mode test : rendu allégé
  const isTouch = window.matchMedia("(pointer: coarse)").matches || LOWQ;
  const ratioDepart = LOWQ ? 1 : Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2);
  renderer.setPixelRatio(ratioDepart);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = !isTouch; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0B0908");
  scene.fog = new THREE.FogExp2("#2A221B", 0.011);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 90);
  camera.rotation.order = "YXZ";

  // Environnement : reflets chauds pour l'or, le vernis du parquet et le marbre
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.12, 0.1), side: THREE.BackSide })));
  [[0, 5.8, 0, 12, 14, 5], [-9, 4, -6, 3, 2, 2], [9, 4, -6, 3, 2, 2]].forEach(([x, y, z, w, d, k]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.95, k * 0.85), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.x = Math.PI / 2; env.add(m); });
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  scene.environmentIntensity = 0.6;

  /* ---- Textures procédurales ---- */
  function tex(c, rep = [1, 1], color = true) { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = maxAniso; return t; }
  function normalFrom(hc, strength = 2) {
    const w = hc.width, h = hc.height, src = hc.getContext("2d").getImageData(0, 0, w, h).data, out = canvas(w, h), og = out.getContext("2d"), od = og.createImageData(w, h);
    const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength; const l = Math.hypot(dx, dy, 1); const i = (y * w + x) * 4; od.data[i] = ((-dx / l) * 0.5 + 0.5) * 255; od.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255; od.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; od.data[i + 3] = 255; }
    og.putImageData(od, 0, 0); return out;
  }
  // Tapisserie murale tissée : damas (motif) ou toile unie, un lé de tissu par tuile de 1,4 m
  const TILE = 1.4;
  function tapestry({ base, light, dark, gold = null, motif = true, seed = 3 }) {
    const S = 1024, col = canvas(S, S), hgt = canvas(S, S), g = col.getContext("2d"), hg = hgt.getContext("2d"), r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, S, S); hg.fillStyle = "#404040"; hg.fillRect(0, 0, S, S);
    if (motif) {
      const shape = (ctx, cx, cy, s, op) => {
        ctx.beginPath(); ctx.moveTo(cx, cy - 110 * s);
        ctx.bezierCurveTo(cx + 70 * s, cy - 70 * s, cx + 90 * s, cy + 10 * s, cx + 30 * s, cy + 60 * s);
        ctx.bezierCurveTo(cx + 60 * s, cy + 80 * s, cx + 40 * s, cy + 120 * s, cx, cy + 110 * s);
        ctx.bezierCurveTo(cx - 40 * s, cy + 120 * s, cx - 60 * s, cy + 80 * s, cx - 30 * s, cy + 60 * s);
        ctx.bezierCurveTo(cx - 90 * s, cy + 10 * s, cx - 70 * s, cy - 70 * s, cx, cy - 110 * s); ctx[op]();
        ctx.beginPath(); ctx.ellipse(cx, cy - 10 * s, 22 * s, 40 * s, 0, 0, 7); ctx[op]();
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + sx * 95 * s, cy - 60 * s, 14 * s, 34 * s, sx * 0.6, 0, 7); ctx[op](); ctx.beginPath(); ctx.ellipse(cx + sx * 70 * s, cy + 95 * s, 10 * s, 24 * s, -sx * 0.7, 0, 7); ctx[op](); }
      };
      const fleuron = (ctx, cx, cy, s) => { ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; ctx.ellipse(cx + Math.cos(a) * 22 * s, cy + Math.sin(a) * 22 * s, 9 * s, 20 * s, a + Math.PI / 2, 0, 7); } ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy, 9 * s, 0, 7); ctx.fill(); };
      const big = [[256, 256], [768, 768], [768, -256], [-256, 768], [1280, 768], [768, 1280], [256, 1280], [1280, 256], [-256, 256], [256, -256]];
      const small = [[768, 256], [256, 768], [768, 1280 - 1024], [1280 - 1024, 768]];
      const draw = (ctx, fill, hole, line) => { big.forEach(([x, y]) => { ctx.fillStyle = fill; shape(ctx, x, y, 2, "fill"); ctx.fillStyle = hole; shape(ctx, x, y, 1.1, "fill"); if (line) { ctx.strokeStyle = line; ctx.lineWidth = 2.5; shape(ctx, x, y, 2, "stroke"); } }); ctx.fillStyle = fill; small.forEach(([x, y]) => fleuron(ctx, x, y, 2)); };
      draw(g, light, dark, gold); draw(hg, "#a8a8a8", "#707070", gold ? "#c8c8c8" : null);
    }
    for (let y = 0; y < S; y += 2) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(0, y, S, 1); hg.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; hg.fillRect(0, y, S, 1); }
    for (let x = 0; x < S; x += 3) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(x, 0, 1, S); hg.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; hg.fillRect(x, 0, 1, S); }
    for (let i = 0; i < 4000; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.04})`; g.fillRect(r() * S, r() * S, 2 + r() * 14, 1); }
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(0, 0, 3, S); hg.fillStyle = "#000"; hg.fillRect(0, 0, 3, S);
    const rep = [1 / TILE, 1 / TILE];
    return { map: tex(col, rep), normal: tex(normalFrom(hgt, 3), rep, false) };
  }
  // Parquet en vannerie avec filets de marqueterie (grand salon)
  function parquet() {
    const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(21), cell = 128, n = 4;
    const tones = ["#7A4A26", "#86532B", "#6E4121", "#8E5C31", "#7F4E28"];
    for (let i = 0; i < S / cell; i++) for (let j = 0; j < S / cell; j++) {
      const horiz = (i + j) % 2 === 0;
      for (let k = 0; k < n; k++) {
        g.fillStyle = tones[Math.floor(r() * tones.length)];
        const [x, y, w, h] = horiz ? [i * cell, j * cell + k * (cell / n), cell, cell / n] : [i * cell + k * (cell / n), j * cell, cell / n, cell];
        g.fillRect(x, y, w, h);
        for (let q = 0; q < 7; q++) { g.strokeStyle = `rgba(40,20,8,${0.08 + r() * 0.12})`; g.lineWidth = 1; g.beginPath(); if (horiz) { const yy = y + r() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w / 3, yy + (r() - 0.5) * 4, x + (2 * w) / 3, yy + (r() - 0.5) * 4, x + w, yy); } else { const xx = x + r() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + (r() - 0.5) * 4, y + h / 3, xx + (r() - 0.5) * 4, y + (2 * h) / 3, xx, y + h); } g.stroke(); }
        g.strokeStyle = "rgba(25,12,4,0.55)"; g.lineWidth = 1.5; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      }
    }
    g.fillStyle = "#3B200F"; for (let p = 0; p <= S; p += cell * 4) { g.fillRect(p - 3, 0, 6, S); g.fillRect(0, p - 3, S, 6); }
    return c;
  }
  // Chêne foncé en lames (salle des défis)
  function darkPlanks() {
    const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(9), tones = ["#2E2018", "#33241B", "#291C15", "#3A2A1F"];
    for (let i = 0; i < 8; i++) { let x = -r() * 400; while (x < S) { const L = 300 + r() * 400; g.fillStyle = tones[Math.floor(r() * 4)]; g.fillRect(x, i * 128, L, 128); for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 1.5; const y = i * 128 + r() * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L / 3, y + (r() - 0.5) * 8, x + (2 * L) / 3, y + (r() - 0.5) * 8, x + L, y); g.stroke(); } g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x, i * 128, 2, 128); x += L; } g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, i * 128, S, 2); }
    return c;
  }
  function concrete() { const c = canvas(512, 512), g = c.getContext("2d"), r = rng(5); g.fillStyle = "#CFCFCB"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5000; i++) { const v = r() > 0.5 ? 255 : 60; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.06})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); } g.strokeStyle = "rgba(90,90,88,0.35)"; g.lineWidth = 2; g.strokeRect(1, 1, 510, 510); return c; }
  function marble() { const c = canvas(1024, 1024), g = c.getContext("2d"), r = rng(42); g.fillStyle = "#ECEAE6"; g.fillRect(0, 0, 1024, 1024); for (let v = 0; v < 11; v++) { let x = r() * 1024, y = r() * 1024, a = r() * 6.3; g.lineWidth = 0.6 + r() * 2.4; g.strokeStyle = `rgba(92,88,84,${0.22 + r() * 0.35})`; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 140; s++) { a += (r() - 0.5) * 0.55; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); } return c; }
  // Ornement doré (relief des cadres)
  function ornament() { const S = 256, c = canvas(S, S), g = c.getContext("2d"), r = rng(77); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.strokeStyle = "#fff"; g.lineCap = "round"; for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, rad = 6 + r() * 16; g.lineWidth = 2 + r() * 4; g.beginPath(); g.arc(x, y, rad, r() * 6, r() * 6 + 3.5); g.stroke(); } for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${r()})`; g.beginPath(); g.arc(r() * S, r() * S, 1 + r() * 3, 0, 7); g.fill(); } return c; }
  // Verrière (grille de verre lumineuse)
  function skylight() { const c = canvas(1024, 1024), g = c.getContext("2d"); g.fillStyle = "#F3F1EA"; g.fillRect(0, 0, 1024, 1024); const gr = g.createRadialGradient(512, 512, 50, 512, 512, 720); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(200,196,185,0.6)"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "#4A4640"; for (let p = 0; p <= 1024; p += 128) { g.fillRect(p - 5, 0, 10, 1024); g.fillRect(0, p - 5, 1024, 10); } g.fillStyle = "#2B2925"; for (let p = 0; p <= 1024; p += 512) { g.fillRect(p - 12, 0, 24, 1024); g.fillRect(0, p - 12, 1024, 24); } return c; }
  function textCanvas(lines, w, h, opts = {}) { const c = canvas(w, h), g = c.getContext("2d"); if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); } g.textAlign = "center"; g.textBaseline = "middle"; lines.forEach((l) => { g.font = l.font; g.fillStyle = l.color; g.letterSpacing = l.spacing || "0px"; g.fillText(l.text, w / 2, l.y); }); return c; }

  const imgLoad = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  // Tapisseries fournies par l'équipe : image réelle + relief calculé depuis sa luminance, répétée en miroir (raccords invisibles)
  async function wallpaper(src, tileW, tileH, strength = 2.6) {
    const im = await imgLoad(src); if (!im) return null;
    const c = canvas(im.width, im.height); c.getContext("2d").drawImage(im, 0, 0);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = maxAniso;
    const hc = canvas(im.width >> 1, im.height >> 1); hc.getContext("2d").drawImage(im, 0, 0, hc.width, hc.height);
    const normal = new THREE.CanvasTexture(normalFrom(hc, strength)); normal.anisotropy = maxAniso;
    for (const t of [map, normal]) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(1 / tileW, 1 / tileH); }
    return { map, normal };
  }
  const [wpRouge, wpToile, wpVert] = await Promise.all([wallpaper("/musee3d/murs/rouge-damas.jpg", 1.0, 1.74), wallpaper("/musee3d/murs/vert-toile.jpg", 1.1, 2.2, 1.6), wallpaper("/musee3d/murs/vert-damas.jpg", 1.15, 2.0)]);
  const tapSalon = tapestry({ base: "#6A1A20", light: "rgba(150,44,48,0.6)", dark: "rgba(86,16,22,0.85)", gold: "rgba(201,162,39,0.35)", seed: 3 });
  const tapDefis = tapestry({ base: "#1C3A30", light: "rgba(48,92,74,0.6)", dark: "rgba(20,44,36,0.85)", seed: 8 });
  const tapEspace = tapestry({ base: "#141B33", light: "rgba(42,58,104,0.6)", dark: "rgba(16,22,44,0.85)", gold: "rgba(201,162,39,0.25)", seed: 21 });
  const tapShop = tapestry({ base: "#0082C3", light: "", dark: "", motif: false, seed: 13 });
  const orn = tex(normalFrom(ornament(), 3), [6, 6], false);
  const M = {
    damask: new THREE.MeshStandardMaterial({ map: (wpRouge || tapSalon).map, normalMap: (wpRouge || tapSalon).normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.88 }),
    parquet: new THREE.MeshPhysicalMaterial({ map: tex(parquet(), [10, 11]), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 }),
    darkWood: new THREE.MeshPhysicalMaterial({ map: tex(darkPlanks(), [4, 4]), roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    concrete: new THREE.MeshPhysicalMaterial({ map: tex(concrete(), [6, 6]), roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
    marble: new THREE.MeshStandardMaterial({ map: tex(marble()), roughness: 0.2 }),
    wainscot: new THREE.MeshStandardMaterial({ color: "#3A2216", roughness: 0.45, metalness: 0.05 }),
    plaster: new THREE.MeshStandardMaterial({ color: "#EDE7DC", roughness: 0.85 }),
    charcoal: new THREE.MeshStandardMaterial({ map: (wpToile || tapDefis).map, normalMap: (wpToile || tapDefis).normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.72 }),
    partition: wpVert ? new THREE.MeshStandardMaterial({ map: wpVert.map, normalMap: wpVert.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.9 }) : new THREE.MeshStandardMaterial({ color: "#D9D4CB", roughness: 0.9 }),
    ceilBlack: new THREE.MeshStandardMaterial({ color: "#0F0E0E", roughness: 1 }),
    wallShop: new THREE.MeshStandardMaterial({ map: tapShop.map, normalMap: tapShop.normal, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.9 }),
    wallBlue: new THREE.MeshStandardMaterial({ map: tapShop.map, normalMap: tapShop.normal, normalScale: new THREE.Vector2(0.5, 0.5), color: "#C8D8E6", roughness: 0.9 }),
    ceilShop: new THREE.MeshStandardMaterial({ color: "#EDEDEB", roughness: 1 }),
    gold: new THREE.MeshStandardMaterial({ color: "#C9A227", metalness: 1, roughness: 0.32, normalMap: orn, normalScale: new THREE.Vector2(0.8, 0.8) }),
    goldSmooth: new THREE.MeshStandardMaterial({ color: "#C9A227", metalness: 1, roughness: 0.25 }),
    goldDark: new THREE.MeshStandardMaterial({ color: "#8A6A1C", metalness: 1, roughness: 0.45 }),
    black: new THREE.MeshStandardMaterial({ color: "#151210", metalness: 0.3, roughness: 0.45 }),
    leather: new THREE.MeshStandardMaterial({ color: "#3B2418", roughness: 0.55, metalness: 0.05 }),
    velvet: new THREE.MeshStandardMaterial({ color: "#7A1020", roughness: 0.95 }),
    white: new THREE.MeshStandardMaterial({ color: "#F7F7F5", roughness: 0.5 }),
    led: new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#DDE8FF", emissiveIntensity: 2.5 }),
    panel: new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: "#FFF6EA", emissiveIntensity: 0.7 }),
    sky: new THREE.MeshStandardMaterial({ map: tex(skylight(), [1, 1]), emissive: "#FFF8EC", emissiveMap: null, emissiveIntensity: 0.0, roughness: 1 }),
  };
  const tapJeu = tapestry({ base: "#2A0C11", light: "rgba(112,24,34,0.55)", dark: "rgba(40,8,12,0.85)", gold: "rgba(212,175,55,0.45)", seed: 41 });
  M.jeu = new THREE.MeshStandardMaterial({ map: tapJeu.map, normalMap: tapJeu.normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: 0.86 });
  function paintMat(col) { const m = M.plaster.clone(); m.color = new THREE.Color(col); for (const k of ["map", "normalMap", "roughnessMap"]) if (m[k]) { m[k] = m[k].clone(); m[k].repeat.set(0.5, 0.5); m[k].needsUpdate = true; } return m; }
  M.comm = paintMat("#F1EFEA"); M.climat = paintMat("#CBD5C2");
  function lightPlanks() { const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(19), tones = ["#C9A57A", "#C29C70", "#CFAE86", "#BE9466"]; for (let i = 0; i < 8; i++) { let x = -r() * 400; while (x < S) { const L = 300 + r() * 420; g.fillStyle = tones[Math.floor(r() * 4)]; g.fillRect(x, i * 128, L, 128); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(110,70,30,${0.05 + r() * 0.1})`; g.lineWidth = 1 + r() * 1.5; const y = i * 128 + r() * 128; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + L / 3, y + (r() - 0.5) * 8, x + (2 * L) / 3, y + (r() - 0.5) * 8, x + L, y); g.stroke(); } g.fillStyle = "rgba(60,35,15,0.45)"; g.fillRect(x, i * 128, 2, 128); x += L; } g.fillStyle = "rgba(60,35,15,0.45)"; g.fillRect(0, i * 128, S, 2); } return c; }
  M.oakFloor = new THREE.MeshPhysicalMaterial({ map: tex(lightPlanks(), [4, 4]), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35 });
  function casinoCarpet() { const S = 512, c = canvas(S, S), g = c.getContext("2d"), r = rng(12); g.fillStyle = "#3B0B14"; g.fillRect(0, 0, S, S); for (let k = 0; k < 7000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.05})`; g.fillRect(r() * S, r() * S, 1.5, 1.5); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 128 + 64, cy = j * 128 + 64; g.strokeStyle = "rgba(212,175,55,0.55)"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 52); g.lineTo(cx + 52, cy); g.lineTo(cx, cy + 52); g.lineTo(cx - 52, cy); g.closePath(); g.stroke(); g.fillStyle = "rgba(20,110,110,0.65)"; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = "rgba(212,175,55,0.6)"; g.beginPath(); g.arc(i * 128, j * 128, 7, 0, 7); g.fill(); } return c; }
  M.carpet = new THREE.MeshStandardMaterial({ map: tex(casinoCarpet(), [4, 4]), roughness: 0.97 }); M.carpet.userData.tile = 1.6;
  M.sante = wpVert ? new THREE.MeshStandardMaterial({ map: wpVert.map, normalMap: wpVert.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.9 }) : M.charcoal;
  M.espace = new THREE.MeshStandardMaterial({ map: tapEspace.map, normalMap: tapEspace.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.88 });
  M.sky.emissiveMap = M.sky.map; M.sky.emissiveIntensity = 0.95;

  /* ---- Matériaux réels (PBR), HDRI et modèles 3D listés dans assets/manifest.json ; repli procédural sinon ---- */
  const manifest = await fetch("/musee3d/assets/manifest.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  MODEL_CREDITS = Object.entries(manifest.models || {}).filter(([, d]) => d.license && !/^CC0/i.test(d.license)).map(([k, d]) => ({ label: d.label || k, ...d })); renderCredits();
  const A = (p) => (p ? "/musee3d/assets/" + String(p).replace(/^.*?assets\//, "") : null);
  // Fichiers binaires (glb, hdr) livrés en base64 dans un .txt : décodés en Blob local
  // Fichiers binaires (GLB, HDR) livrés en base64 dans un .txt : on les lit en texte (même origine) et on les décode
  // en mémoire, sans jamais demander au navigateur une URL data: ou blob: (souvent bloquée par la CSP d'un artifact).
  const LOADED = { ok: [], ko: [] };
  const texLoader = new THREE.TextureLoader();
  const loadT = (src, color) => (src ? texLoader.loadAsync(src).then((t) => { if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; return t; }).catch(() => null) : Promise.resolve(null));
  async function pbr(slot, base, extra = {}) {
    const d = manifest.textures && manifest.textures[slot]; if (!d) return base;
    const [map, nor, rough] = await Promise.all([loadT(A(d.diff), true), loadT(A(d.nor)), loadT(A(d.rough))]);
    if (!map) return base;
    const m = new THREE.MeshPhysicalMaterial({ map, normalMap: nor, roughnessMap: rough, roughness: rough ? 1 : 0.6, ...extra });
    m.userData.tile = extra.tile; delete m.tile; return m;
  }
  const pbrList = await Promise.all([pbr("parquet", M.parquet, { clearcoat: 0.45, clearcoatRoughness: 0.3 }), pbr("darkwood", M.darkWood, { clearcoat: 0.3, clearcoatRoughness: 0.35 }), pbr("concrete", M.concrete, { clearcoat: 0.1, clearcoatRoughness: 0.5 }), pbr("marble", M.marble, { clearcoat: 0.6, clearcoatRoughness: 0.15 }), pbr("leather", M.leather), pbr("plaster", M.plaster)]);
  [M.parquet, M.darkWood, M.concrete, M.marble, M.leather, M.plaster] = pbrList;
  if (M.plaster.map) { M.plaster.color = new THREE.Color("#F2ECE2"); for (const k of ["map", "normalMap", "roughnessMap"]) if (M.plaster[k]) M.plaster[k].repeat.set(4, 4); }
  if (manifest.hdri) { try { const hdr = await new RGBELoader().loadAsync(A(manifest.hdri.path)); hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(hdr).texture; hdr.dispose(); scene.environmentIntensity = 0.3; LOADED.ok.push("hdri"); } catch (e) { LOADED.ko.push("hdri"); console.warn("HDRI indisponible", e); } }
  const gltfLoader = new GLTFLoader();
  const findModel = (words) => { const ms = manifest.models || {}; const key = Object.keys(ms).find((k) => words.some((w) => k.toLowerCase().includes(w))); return key ? ms[key] : null; };
  const MODEL_P = {};
  function loadModelKey(key) { if (!MODEL_P[key]) { const d = (manifest.models || {})[key]; const src = d && A(d.path || d.file || d.glb); MODEL_P[key] = src ? gltfLoader.loadAsync(src).then((g) => { LOADED.ok.push(key); return g; }).catch((e) => { LOADED.ko.push(key); console.warn("Modèle indisponible", key, e); return null; }) : Promise.resolve(null); } return MODEL_P[key]; }
  Object.keys(manifest.models || {}).forEach((k) => loadModelKey(k));
  async function model(words, size, how = "y") {
    const ms = manifest.models || {}, key = Object.keys(ms).find((k) => words.some((w) => k.toLowerCase().includes(w))); if (!key) return null;
    try {
      const g = await loadModelKey(key); if (!g) return null; const o = g.scene.clone(true);
      const dim = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      if (size) o.scale.setScalar(size / (how === "max" ? Math.max(dim.x, dim.y, dim.z) : dim.y));
      const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(new THREE.Vector3());
      o.position.set(-c.x, -b.min.y, -c.z);
      const wrap = new THREE.Group(); wrap.add(o);
      o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; const mats = Array.isArray(m.material) ? m.material : [m.material]; mats.forEach((mt) => { if (!mt) return; mt.envMapIntensity = 0.8; if (mt.transmission > 0) { mt.transmission = 0; mt.transparent = true; mt.opacity = 0.3; mt.depthWrite = false; } }); } });
      return wrap;
    } catch (e) { console.warn("Modèle indisponible", words, e); return null; }
  }
  const floors = [], clickables = [], blockers = [], paintMeshes = {};
  const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); scene.add(m); return m; };
  function floor(mat, x1, z1, x2, z2) { if (mat.userData.usedFloor) { mat = mat.clone(); for (const k of ["map", "normalMap", "roughnessMap"]) if (mat[k]) { mat[k] = mat[k].clone(); mat[k].needsUpdate = true; } } mat.userData.usedFloor = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat); m.rotation.x = -Math.PI / 2; add(m, (x1 + x2) / 2, 0, (z1 + z2) / 2); m.userData.floor = true; floors.push(m); const T = mat.userData.tile || 2; for (const k of ["map", "normalMap", "roughnessMap"]) if (mat[k]) mat[k].repeat.set((x2 - x1) / T, (z2 - z1) / T); return m; }
  function ceiling(mat, x1, z1, x2, z2, y) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat); m.rotation.x = Math.PI / 2; return add(m, (x1 + x2) / 2, y, (z1 + z2) / 2); }
  function wall(x1, z1, x2, z2, h, pos, neg = pos, y0 = 0) {
    const alongX = z1 === z2, len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1), t = 0.24;
    const geo = worldUV(alongX ? new THREE.BoxGeometry(len, h, t) : new THREE.BoxGeometry(t, h, len));
    blockers.push(add(new THREE.Mesh(geo, alongX ? [pos, pos, pos, pos, pos, neg] : [pos, neg, pos, pos, pos, pos]), (x1 + x2) / 2, y0 + h / 2, (z1 + z2) / 2));
  }
  // UV en mètres : la tapisserie garde la même échelle sur tous les murs
  function worldUV(geo) { const { width: W, height: H, depth: D } = geo.parameters, dims = [[D, H], [D, H], [W, D], [W, D], [W, H], [W, H]], uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const [a, b] = dims[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } uv.needsUpdate = true; return geo; }
  // Moulure le long d'un mur (côté normal n)
  function strip(x1, z1, x2, z2, n, y, h, depth, mat) {
    const alongX = z1 === z2, len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const geo = alongX ? new THREE.BoxGeometry(len, h, depth) : new THREE.BoxGeometry(depth, h, len);
    add(new THREE.Mesh(geo, mat), (x1 + x2) / 2 + n[0] * (0.12 + depth / 2), y, (z1 + z2) / 2 + n[1] * (0.12 + depth / 2));
  }
  function sign(c, w, h, x, y, z, rotY, mat = {}) { const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.35, metalness: 0.4, ...mat })); m.rotation.y = rotY; return add(m, x, y, z); }

  /* ---- Tableaux ---- */
  const loader = new THREE.TextureLoader();
  const texCache = {};
  function loadTex(src) { if (!texCache[src]) texCache[src] = new Promise((res) => loader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; res(t); }, undefined, () => res(null))); return texCache[src]; }
  function cover(t, planeAspect) { const img = t.image; const a = img.width / img.height; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1); t.offset.set(0, 0); if (a > planeAspect) { t.repeat.x = planeAspect / a; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = a / planeAspect; t.offset.y = (1 - t.repeat.y) / 2; } }
  async function setArt(id) {
    const entries = paintMeshes[id]; if (!entries) return;
    const choice = imageFor(id);
    for (const { mesh, aspect, fallback } of entries) {
      let t = null; if (choice) { const base = await loadTex(choice.src); if (base) { t = base.clone(); t.needsUpdate = true; cover(t, aspect); } }
      mesh.material.map = t || fallback; mesh.material.needsUpdate = true;
    }
  }
  applyMode = () => Promise.all(Object.keys(paintMeshes).map(setArt));

  const WALL = { N: { rot: 0, n: [0, 1] }, S: { rot: Math.PI, n: [0, -1] }, W: { rot: Math.PI / 2, n: [1, 0] }, E: { rot: -Math.PI / 2, n: [-1, 0] } };
  const standPoints = {}, spotsToAdd = [];
  const poolC = canvas(256, 256), pg = poolC.getContext("2d"), pgr = pg.createRadialGradient(128, 70, 4, 128, 120, 150);
  pgr.addColorStop(0, "rgba(255,226,170,0.9)"); pgr.addColorStop(0.5, "rgba(255,214,150,0.3)"); pgr.addColorStop(1, "rgba(255,214,150,0)"); pg.fillStyle = pgr; pg.fillRect(0, 0, 256, 256);
  const poolTex = tex(poolC); poolTex.wrapS = poolTex.wrapT = THREE.ClampToEdgeWrapping;
  // Contours de cadre : rectangle, ovale, médaillon rond, cintré (haut en arc)
  function outline(shape, w, h, path) {
    if (shape === "oval" || shape === "round") path.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2, false, 0);
    else if (shape === "arch") { const r = w / 2, yb = h / 2 - r; path.moveTo(-w / 2, -h / 2); path.lineTo(w / 2, -h / 2); path.lineTo(w / 2, yb); path.absarc(0, yb, r, 0, Math.PI, false); path.lineTo(-w / 2, -h / 2); }
    else { path.moveTo(-w / 2, -h / 2); path.lineTo(w / 2, -h / 2); path.lineTo(w / 2, h / 2); path.lineTo(-w / 2, h / 2); path.lineTo(-w / 2, -h / 2); }
    return path;
  }
  function frameGeo(w, h, f, depth, bevel, shape = "rect") {
    const s2 = outline(shape, w + 2 * f, h + 2 * f, new THREE.Shape()); s2.holes.push(outline(shape, w, h, new THREE.Path()));
    return new THREE.ExtrudeGeometry(s2, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: shape === "rect" ? 1 : 64 });
  }
  function artGeo(shape, w, h) {
    if (shape === "rect") return new THREE.PlaneGeometry(w, h);
    const g = new THREE.ShapeGeometry(outline(shape === "arch" ? "arch" : "oval", w, h, new THREE.Shape()), 64);
    const pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5); uv.needsUpdate = true; return g;
  }
  const walnut = new THREE.MeshStandardMaterial({ color: "#4A2E1C", roughness: 0.5, metalness: 0.05 });
  const lacquer = new THREE.MeshStandardMaterial({ color: "#111010", roughness: 0.22, metalness: 0.1 });
  // Styles : "ornate" (doré sculpté + rosettes), "gilt" (doré lisse), "black" (laqué noir + filet or), "wood" (noyer)
  function buildFrame(grp, shape, style, w, h) {
    let F = 0.13;
    if (style === "ornate") {
      grp.add(place(new THREE.Mesh(frameGeo(w + 0.1, h + 0.1, 0.13, 0.03, 0.035, shape), M.gold), { position: V(0, 0, 0.02) }));
      grp.add(place(new THREE.Mesh(frameGeo(w + 0.02, h + 0.02, 0.05, 0.02, 0.012, shape), M.goldDark), { position: V(0, 0, 0.03) }));
      grp.add(place(new THREE.Mesh(frameGeo(w, h, 0.012, 0.02, 0.006, shape), M.goldSmooth), { position: V(0, 0, 0.04) }));
      F = 0.18;
      if (shape === "rect") {
        const cx = w / 2 + 0.115, cy = h / 2 + 0.115;
        [[-cx, -cy], [cx, -cy], [-cx, cy], [cx, cy]].forEach(([x, y]) => grp.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 28), M.gold), { position: V(x, y, 0.07), rotation: new THREE.Euler(Math.PI / 2, 0, 0) })));
        grp.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 12, 32, Math.PI), M.gold), { position: V(0, h / 2 + 0.2, 0.06) }));
      } else {
        grp.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 12, 32, Math.PI), M.gold), { position: V(0, h / 2 + 0.17, 0.06) }));
      }
    } else if (style === "gilt") {
      grp.add(place(new THREE.Mesh(frameGeo(w, h, 0.09, 0.03, 0.02, shape), M.goldSmooth), { position: V(0, 0, 0.02) })); F = 0.11;
    } else if (style === "black") {
      grp.add(place(new THREE.Mesh(frameGeo(w + 0.02, h + 0.02, 0.07, 0.035, 0.01, shape), lacquer), { position: V(0, 0, 0.02) }));
      grp.add(place(new THREE.Mesh(frameGeo(w, h, 0.012, 0.03, 0.004, shape), M.goldSmooth), { position: V(0, 0, 0.03) })); F = 0.1;
    } else {
      grp.add(place(new THREE.Mesh(frameGeo(w, h, 0.08, 0.04, 0.012, shape), walnut), { position: V(0, 0, 0.02) })); F = 0.1;
    }
    return F;
  }
  /* Cadres V7 : un vrai profil de moulure balayé autour de l'œuvre, coins coupés à 45°, dorure patinée (creux plus sombres) */
  // profil = [distance depuis le bord extérieur (m), hauteur au-dessus du mur (m), teinte : 1 = relief éclairé, < 1 = creux patiné]
  const PROFILES = {
    louis: { F: 0.14, pts: [[0, 0, 0.45], [0, 0.03, 0.55], [0.004, 0.045, 0.75], [0.012, 0.055, 0.95], [0.022, 0.057, 1], [0.03, 0.05, 0.8], [0.036, 0.04, 0.55], [0.048, 0.036, 0.5], [0.062, 0.042, 0.7], [0.078, 0.058, 0.95], [0.092, 0.066, 1], [0.104, 0.064, 0.95], [0.114, 0.054, 0.75], [0.12, 0.042, 0.55], [0.126, 0.038, 0.5], [0.131, 0.043, 0.85], [0.136, 0.04, 0.7], [0.14, 0.03, 0.45], [0.14, 0.022, 0.35]] },
    gilt: { F: 0.09, pts: [[0, 0, 0.45], [0, 0.028, 0.6], [0.008, 0.042, 0.9], [0.02, 0.046, 1], [0.032, 0.04, 0.75], [0.046, 0.034, 0.55], [0.062, 0.044, 0.9], [0.074, 0.048, 1], [0.084, 0.04, 0.7], [0.09, 0.028, 0.45], [0.09, 0.02, 0.35]] },
    cassetta: { F: 0.11, pts: [[0, 0, 0.5], [0, 0.036, 0.7], [0.006, 0.046, 1], [0.016, 0.044, 0.85], [0.022, 0.034, 0.7], [0.088, 0.034, 0.95], [0.094, 0.044, 1], [0.104, 0.042, 0.8], [0.11, 0.03, 0.55], [0.11, 0.02, 0.4]] },
    walnut: { F: 0.095, pts: [[0, 0, 0.5], [0, 0.02, 0.6], [0.012, 0.042, 0.85], [0.03, 0.058, 1], [0.055, 0.06, 1], [0.074, 0.05, 0.85], [0.088, 0.034, 0.65], [0.095, 0.026, 0.5], [0.095, 0.02, 0.4]] },
  };
  function sweep(shape, w, h, pts, mat) {
    const Fm = pts[pts.length - 1][0], P = pts.length, pos = [], col = [], uv = [], idx = [], strips = [];
    if (shape === "rect") { const W = w / 2 + Fm, H = h / 2 + Fm, C = [[-W, -H, -1, -1], [W, -H, 1, -1], [W, H, 1, 1], [-W, H, -1, 1]]; for (let k = 0; k < 4; k++) strips.push([C[k], C[(k + 1) % 4]]); }
    else { const rx = w / 2 + Fm, ry = h / 2 + Fm, ring = []; for (let k = 0; k <= 128; k++) { const t = (k / 128) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), nx = c / rx, ny = sn / ry, l = Math.hypot(nx, ny); ring.push([rx * c, ry * sn, nx / l, ny / l]); } strips.push(ring); }
    for (const st of strips) {
      const base = pos.length / 3; let acc = 0;
      st.forEach((q, i) => { if (i) acc += Math.hypot(q[0] - st[i - 1][0], q[1] - st[i - 1][1]); for (const [u, hh, sh] of pts) { pos.push(q[0] - q[2] * u, q[1] - q[3] * u, hh); col.push(sh, sh, sh); uv.push(acc / 0.35, u * 8); } });
      for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < P - 1; j++) { const a = base + i * P + j, b = base + (i + 1) * P + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  const FR = (() => {
    const lin = canvas(256, 256), lg = lin.getContext("2d"), lr = rng(31); lg.fillStyle = "#D9CFBC"; lg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 2) { lg.fillStyle = `rgba(90,70,40,${0.04 + lr() * 0.05})`; lg.fillRect(0, i, 256, 1); lg.fillRect(i, 0, 1, 256); }
    for (let i = 0; i < 900; i++) { lg.fillStyle = `rgba(255,255,255,${lr() * 0.1})`; lg.fillRect(lr() * 256, lr() * 256, 1 + lr() * 6, 1); }
    const wal = canvas(512, 64), wg2 = wal.getContext("2d"), wr = rng(17); wg2.fillStyle = "#5B3A22"; wg2.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 60; i++) { wg2.strokeStyle = `rgba(${wr() > 0.5 ? "30,16,8" : "120,80,45"},${0.15 + wr() * 0.25})`; wg2.lineWidth = 0.5 + wr() * 1.5; const y = wr() * 64; wg2.beginPath(); wg2.moveTo(0, y); wg2.bezierCurveTo(170, y + (wr() - 0.5) * 6, 340, y + (wr() - 0.5) * 6, 512, y); wg2.stroke(); }
    const shc = canvas(128, 128), sg = shc.getContext("2d"); sg.shadowColor = "rgba(0,0,0,1)"; sg.shadowBlur = 14; sg.shadowOffsetX = 1000; sg.fillStyle = "#000"; sg.fillRect(-1000 + 16, 16, 96, 96);
    const lt = tex(lin, [4, 4]), wt = tex(wal, [1, 1]), st2 = tex(shc); st2.wrapS = st2.wrapT = THREE.ClampToEdgeWrapping;
    return {
      gold: new THREE.MeshStandardMaterial({ color: "#D4AE58", metalness: 1, roughness: 0.34, vertexColors: true, side: THREE.DoubleSide }),
      ebony: new THREE.MeshStandardMaterial({ color: "#17110D", metalness: 0.05, roughness: 0.28, vertexColors: true, side: THREE.DoubleSide }),
      walnut: new THREE.MeshStandardMaterial({ map: wt, color: "#FFFFFF", metalness: 0.02, roughness: 0.46, vertexColors: true, side: THREE.DoubleSide }),
      linen: new THREE.MeshStandardMaterial({ map: lt, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide }),
      shadow: new THREE.MeshBasicMaterial({ map: st2, color: "#000000", transparent: true, opacity: 0.45, depthWrite: false }),
    };
  })();
  FR.mat = new THREE.MeshStandardMaterial({ color: "#F4F1EA", roughness: 0.92, vertexColors: true, side: THREE.DoubleSide });
  { const oc = canvas(512, 64), og = oc.getContext("2d"), orr = rng(23); og.fillStyle = "#C79F6E"; og.fillRect(0, 0, 512, 64); for (let i = 0; i < 50; i++) { og.strokeStyle = `rgba(120,80,40,${0.12 + orr() * 0.2})`; og.lineWidth = 0.5 + orr() * 1.2; const y = orr() * 64; og.beginPath(); og.moveTo(0, y); og.bezierCurveTo(170, y + (orr() - 0.5) * 5, 340, y + (orr() - 0.5) * 5, 512, y); og.stroke(); } FR.oak = new THREE.MeshStandardMaterial({ map: tex(oc), roughness: 0.55, vertexColors: true, side: THREE.DoubleSide }); }
  function buildFrame7(grp, shape, style, w, h) {
    if (shape === "arch") shape = "rect";
    if (style === "mat" || style === "matoak") {
      const L = 0.12; grp.add(sweep(shape, w, h, [[0, 0.02, 0.95], [L - 0.008, 0.02, 1], [L - 0.003, 0.016, 0.85], [L, 0.012, 0.7]], FR.mat));
      const fw = w + 2 * L, fh = h + 2 * L; grp.add(sweep(shape, fw, fh, [[0, 0, 0.5], [0, 0.045, 0.8], [0.004, 0.05, 1], [0.026, 0.05, 1], [0.03, 0.045, 0.8], [0.03, 0.02, 0.6]], style === "mat" ? FR.ebony : FR.oak));
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(fw + 0.22, fh + 0.22), FR.shadow); sh.position.set(0, -0.04, 0.0015); grp.add(sh);
      return L + 0.03;
    }
    const pr = style === "ornate" ? PROFILES.louis : style === "gilt" ? PROFILES.gilt : style === "black" ? PROFILES.cassetta : PROFILES.walnut;
    const mat = style === "black" ? FR.ebony : style === "wood" ? FR.walnut : FR.gold;
    let iw = w, ih = h, F = pr.F;
    if (style === "ornate") { const L = 0.07; grp.add(sweep(shape, w, h, [[0, 0.024, 0.8], [0.006, 0.019, 1], [L - 0.004, 0.017, 1], [L, 0.013, 0.75]], FR.linen)); iw = w + 2 * L; ih = h + 2 * L; F += L; }
    if (style === "black") { grp.add(sweep(shape, w, h, [[0, 0, 0.6], [0, 0.02, 0.9], [0.006, 0.026, 1], [0.012, 0.021, 0.75], [0.014, 0.015, 0.55]], FR.gold)); iw = w + 0.028; ih = h + 0.028; F += 0.014; }
    grp.add(sweep(shape, iw, ih, pr.pts, mat));
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(iw + 2 * pr.F + 0.16, ih + 2 * pr.F + 0.16), FR.shadow); sh.position.set(0.0, -0.04, 0.0015); grp.add(sh);
    return F;
  }
  function hang(element, side, x, z, y, w, h, opts = {}) {
    const item = versItem(element);
    const o = WALL[side], grp = new THREE.Group(), off = opts.offset ?? 0.13;
    const shape = opts.shape || "rect", style = opts.style || "ornate";
    const F = opts.legacy ? buildFrame(grp, shape, style, w, h) : buildFrame7(grp, shape, style, w, h);
    grp.children.forEach((m) => { m.userData.item = item.id; clickables.push(m); });
    if (opts.legacy && shape === "rect") grp.add(place(new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.02), M.black), { position: V(0, 0, 0.01) }));
    const fallback = tex(paintArt(item)); fallback.wrapS = fallback.wrapT = THREE.ClampToEdgeWrapping;
    const art = new THREE.Mesh(artGeo(shape, w, h), new THREE.MeshBasicMaterial({ map: fallback, color: "#E4E0DA" }));
    art.position.z = opts.legacy ? 0.045 : 0.012; grp.add(art);
    (paintMeshes[item.id] ||= []).push({ mesh: art, aspect: w / h, fallback });
    // cartel
    const sub = item.sub ?? (item.kind === "invention" ? `${item.year} · ${item.grade}` : item.kind === "defi" ? `Défi · objectif ${item.goal}` : item.rayon);
    const plaque = textCanvas([{ text: item.name, font: '600 30px "Fraunces", Georgia, serif', color: "#1C1917", y: 44 }, { text: sub, font: '600 22px "Inter", system-ui, sans-serif', color: "#57534E", y: 92 }], 560, 130, { bg: "#F4F0E8" });
    const plaqueEdge = new THREE.MeshStandardMaterial({ color: "#E9E4DA", roughness: 0.4 }), plaqueFace = new THREE.MeshStandardMaterial({ map: tex(plaque), roughness: 0.35 });
    const cartel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.0975, 0.008), [plaqueEdge, plaqueEdge, plaqueEdge, plaqueEdge, plaqueFace, plaqueEdge]);
    cartel.position.set(w / 2 + F + 0.3, -h / 2 + 0.05, 0.006); if (opts.noCartel) cartel.visible = false; grp.add(cartel);
    // halo de lumière sur le mur
    // lampe de tableau (barre laiton au-dessus du cadre)
    if (!opts.dark && !opts.noCartel) { const lw = Math.min(w / 2, 1.4); grp.add(place(new THREE.Mesh(new THREE.BoxGeometry(lw, 0.055, 0.06), M.goldDark), { position: V(0, h / 2 + F + 0.22, 0.28) })); grp.add(place(new THREE.Mesh(new THREE.BoxGeometry(lw * 0.92, 0.008, 0.03), M.lampLight || new THREE.MeshStandardMaterial({ color: "#FFF4D6", emissive: "#FFE9B8", emissiveIntensity: 3 })), { position: V(0, h / 2 + F + 0.19, 0.29) })); grp.add(place(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.26), M.goldDark), { position: V(0, h / 2 + F + 0.22, 0.14) })); }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, h * 2.2), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: isTouch ? (opts.dark ? 0.55 : 0.4) : (opts.dark ? 0.3 : 0.24) }));
    pool.position.set(0, h * 0.12, 0.002); grp.add(pool);
    // barre de mise à distance (salle sombre)
    if (opts.dark) {
      const bar = new THREE.Group(); bar.position.set(0, -y, 0.9);
      [-w / 2 - 0.1, w / 2 + 0.1].forEach((bx) => bar.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 10), M.black), { position: V(bx, 0.375, 0) })));
      bar.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, w + 0.2, 8), M.black), { position: V(0, 0.72, 0), rotation: new THREE.Euler(0, 0, Math.PI / 2) }));
      grp.add(bar);
    }
    grp.rotation.y = o.rot; grp.position.set(x + o.n[0] * off, y, z + o.n[1] * off); scene.add(grp);
    [art, cartel].forEach((m) => { m.userData.item = item.id; clickables.push(m); });
    if (opts.spot === true) {
      const d = opts.dark ? 1.7 : 2.2, sx = x + o.n[0] * d, sz = z + o.n[1] * d, sy = opts.ceil ?? 6.2;
      const spot = new THREE.SpotLight(opts.dark ? "#FFE9C9" : "#FFE2B8", opts.dark ? 70 : 38, 12, opts.dark ? 0.26 : 0.4, 0.55, 2);
      spot.position.set(sx, sy, sz); spot.target.position.set(x, y - 0.05, z); scene.add(spot, spot.target);
      if (opts.dark) { const fx = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 16), M.black); fx.position.set(sx, sy - 0.05, sz); fx.lookAt(x, y, z); fx.rotateX(Math.PI / 2); scene.add(fx); }
    }
    standPoints[item.id] = { x: x + o.n[0] * (opts.stand ?? 2.6), z: z + o.n[1] * (opts.stand ?? 2.6), yaw: Math.atan2(o.n[0], o.n[1]) };
  }

  /* ===== Outils partagés (la boutique V9 est construite plus bas) ===== */
  function productTag(element, x, y, z, rotY, w = 0.8) { const item = versItem(element), c = textCanvas([{ text: item.name.split(",")[0], font: '700 32px "Inter", system-ui, sans-serif', color: "#1C1917", y: 46 }, { text: "Voir la fiche", font: '600 28px "Inter", system-ui, sans-serif', color: "#1F5FBF", y: 98 }], 640, 140, { bg: "#FFFFFF" }); const m = sign(c, w, w * 140 / 640, x, y, z, rotY, { metalness: 0, transparent: false }); m.userData.item = item.id; clickables.push(m); }
  const markClick = (obj, cible) => { const id = typeof cible === "object" ? versItem(cible).id : cible; obj.traverse((m) => { if (m.isMesh) { m.userData.item = id; clickables.push(m); } }); };
  // bancs devant les défis
  const bench = await model(["bench", "banc"], 0.89); if (bench) [[-19.6, -7.2, 0], [-19.6, -0.8, Math.PI], [-13.0, -4, Math.PI / 2]].forEach(([x, z, r], i) => { const b = i ? bench.clone() : bench; b.position.set(x, 0, z); b.rotation.y = r; scene.add(b); });
  const plant = await model(["plant"], 0.95);
  const football = new THREE.Object3D();

  /* ===== Portes à deux battants qui s'enfoncent dans le sol quand on approche ===== */
  const doors = [];
  const leafMat = new THREE.MeshStandardMaterial({ color: "#3A2216", roughness: 0.42, metalness: 0.05 });
  const glassDoor = new THREE.MeshStandardMaterial({ color: "#CFE3EA", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const oakDoorTex = (() => { const c = canvas(256, 512), g = c.getContext("2d"), r = rng(55); g.fillStyle = "#B88A5A"; g.fillRect(0, 0, 256, 512); for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(110,70,30,${0.08 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 1.4; const x = r() * 256; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 8, 170, x + (r() - 0.5) * 8, 340, x, 512); g.stroke(); } for (let x = 0; x < 256; x += 64) { g.fillStyle = "rgba(50,28,10,0.6)"; g.fillRect(x, 0, 2, 512); } return tex(c); })();
  const DOORSTYLE = {
    georgian: { leaf: leafMat, trim: M.wainscot },
    glazed: { leaf: new THREE.MeshStandardMaterial({ color: "#EFEBE3", roughness: 0.42 }), trim: new THREE.MeshStandardMaterial({ color: "#E6E1D7", roughness: 0.45 }) },
    deco: { leaf: new THREE.MeshStandardMaterial({ color: "#121010", roughness: 0.22, metalness: 0.15 }), trim: M.goldSmooth },
    glass: { leaf: new THREE.MeshStandardMaterial({ color: "#0082C3", roughness: 0.35, metalness: 0.4 }), trim: new THREE.MeshStandardMaterial({ color: "#0082C3", roughness: 0.4, metalness: 0.3 }) },
    padded: { leaf: new THREE.MeshStandardMaterial({ color: "#6E1018", roughness: 0.55 }), trim: M.goldSmooth },
    riveted: { leaf: new THREE.MeshStandardMaterial({ color: "#5B6168", roughness: 0.4, metalness: 0.78 }), trim: new THREE.MeshStandardMaterial({ color: "#3A3E43", roughness: 0.5, metalness: 0.7 }) },
    oak: { leaf: new THREE.MeshStandardMaterial({ map: oakDoorTex, roughness: 0.55 }), trim: new THREE.MeshStandardMaterial({ color: "#2B2724", roughness: 0.45, metalness: 0.5 }) },
  };
  function buildLeaf(leaf, style, lw, h, sg) {
    const T = DOORSTYLE[style] || DOORSTYLE.georgian;
    const box = (bw, bh, bd, mat, bx, by, bz) => { const m = place(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat), { position: V(bx, by, bz) }); leaf.add(m); return m; };
    const both = (fn) => [-1, 1].forEach((f) => fn(f));
    if (style === "glazed" || style === "glass" || style === "oak") {
      const st = style === "glass" ? 0.05 : 0.11, top = style === "glass" ? 0.06 : 0.14, bot = style === "glass" ? 0.08 : style === "oak" ? h * 0.52 : 0.26;
      box(st, h, 0.08, T.leaf, -lw / 2 + st / 2, h / 2, 0); box(st, h, 0.08, T.leaf, lw / 2 - st / 2, h / 2, 0);
      box(lw, top, 0.08, T.leaf, 0, h - top / 2, 0); box(lw, bot, 0.08, T.leaf, 0, bot / 2, 0);
      blockers.push(box(lw - 2 * st, h - top - bot, 0.012, glassDoor, 0, bot + (h - top - bot) / 2, 0));
      if (style === "glazed") { for (let r = 1; r < 4; r++) box(lw - 2 * st, 0.03, 0.05, T.leaf, 0, bot + (r * (h - top - bot)) / 4, 0); box(0.03, h - top - bot, 0.05, T.leaf, 0, bot + (h - top - bot) / 2, 0); both((f) => box(0.12, 0.02, 0.03, M.goldSmooth, -sg * (lw / 2 - 0.16), 1.05, f * 0.06)); }
      if (style === "oak") { both((f) => { for (let x = -lw / 2 + 0.2; x < lw / 2 - 0.1; x += 0.16) box(0.008, bot - 0.1, 0.006, DOORSTYLE.oak.trim, x, bot / 2, f * 0.043); box(0.03, 0.4, 0.03, DOORSTYLE.oak.trim, -sg * (lw / 2 - 0.2), 1.1, f * 0.07); }); }
      if (style === "glass") both((f) => box(lw * 0.7, 0.03, 0.03, M.goldSmooth.clone ? new THREE.MeshStandardMaterial({ color: "#D8D8D8", metalness: 1, roughness: 0.15 }) : M.goldSmooth, 0, 1.0, f * 0.07));
    } else {
      blockers.push(box(lw, h, 0.09, T.leaf, 0, h / 2, 0));
      if (style === "georgian") { const pw = lw / 2 - 0.1, ph = h / 3 - 0.18; both((f) => { for (let r = 0; r < 3; r++) for (const c of [-1, 1]) box(pw, ph, 0.025, M.wainscot, (c * lw) / 4, h / 6 + (r * h) / 3, f * 0.055); leaf.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 12), M.goldSmooth), { position: V(-sg * (lw / 2 - 0.12), 1.05, f * 0.07) })); }); }
      if (style === "deco") both((f) => { for (const k of [-1, 0, 1]) box(0.025, h - 0.5, 0.006, M.goldSmooth, (k * lw) / 4, h / 2, f * 0.048); box(lw - 0.1, 0.03, 0.006, M.goldSmooth, 0, 1.1, f * 0.048); box(lw - 0.1, 0.03, 0.006, M.goldSmooth, 0, h - 0.25, f * 0.048); box(0.03, 0.9, 0.05, M.goldSmooth, -sg * (lw / 2 - 0.14), 1.2, f * 0.08); });
      if (style === "padded") { const btn = new THREE.SphereGeometry(0.014, 8, 6), nX = 5, nY = 11, im = new THREE.InstancedMesh(btn, M.goldSmooth, nX * nY * 2); let n = 0; both((f) => { for (let i = 0; i < nX; i++) for (let j = 0; j < nY; j++) im.setMatrixAt(n++, new THREE.Matrix4().makeTranslation(-lw / 2 + ((i + 0.5) * lw) / nX, 0.2 + ((j + 0.5) * (h - 0.4)) / nY, f * 0.048)); box(lw, 0.18, 0.012, M.goldSmooth, 0, 0.09, f * 0.048); leaf.add(place(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 12, 40), M.goldSmooth), { position: V(0, h * 0.7, f * 0.05) })); leaf.add(place(new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), new THREE.MeshStandardMaterial({ color: "#1A0F0C", roughness: 0.1, metalness: 0.3 })), { position: V(0, h * 0.7, f * 0.047), rotation: new THREE.Euler(0, f > 0 ? 0 : Math.PI, 0) })); }); leaf.add(im); }
      if (style === "riveted") { const rv = new THREE.SphereGeometry(0.012, 8, 6), pts2 = []; both((f) => { for (const yy of [0.35, h / 2, h - 0.35]) { box(lw - 0.08, 0.12, 0.012, DOORSTYLE.riveted.trim, 0, yy, f * 0.05); for (let x = -lw / 2 + 0.1; x < lw / 2 - 0.05; x += 0.12) pts2.push([x, yy, f * 0.058]); } for (let yy = 0.15; yy < h - 0.1; yy += 0.18) { pts2.push([-lw / 2 + 0.05, yy, f * 0.048]); pts2.push([lw / 2 - 0.05, yy, f * 0.048]); } box(0.04, 0.5, 0.05, DOORSTYLE.riveted.trim, -sg * (lw / 2 - 0.16), 1.1, f * 0.075); }); const im = new THREE.InstancedMesh(rv, DOORSTYLE.riveted.trim, pts2.length); pts2.forEach(([a, b, c], i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(a, b, c))); leaf.add(im); }
    }
  }
  function door(x, z, axis, w, h, label, room, withSign = true, style = "georgian") {
    const g = new THREE.Group(); g.position.set(x, 0, z); if (axis === "z") g.rotation.y = Math.PI / 2; scene.add(g);
    const leaves = [], lw = w / 2 - 0.02;
    for (const sg of [-1, 1]) {
      const leaf = new THREE.Group(); leaf.position.set(sg * w / 4, 0, 0); leaf.userData.x0 = sg * w / 4; leaf.userData.sg = sg; g.add(leaf);
      buildLeaf(leaf, style, lw, h, sg);
      leaves.push(leaf);
    }
    if (withSign) {
      const c = textCanvas([{ text: label.toUpperCase(), font: '700 60px "Inter", system-ui, sans-serif', color: "#D4AF37", y: 64, spacing: "8px" }], 1024, 128);
      for (const sd of [-1, 1]) { const ry = axis === "x" ? (sd > 0 ? 0 : Math.PI) : (sd > 0 ? Math.PI / 2 : -Math.PI / 2); sign(c, 2.4, 0.3, x + (axis === "z" ? sd * 0.17 : 0), h + 0.62, z + (axis === "x" ? sd * 0.17 : 0), ry); }
      const trim = (DOORSTYLE[style] || DOORSTYLE.georgian).trim;
      for (const sx of [-1, 1]) add(new THREE.Mesh(axis === "x" ? new THREE.BoxGeometry(0.22, h + 0.1, 0.4) : new THREE.BoxGeometry(0.4, h + 0.1, 0.22), trim), x + (axis === "x" ? sx * (w / 2 + 0.11) : 0), (h + 0.1) / 2, z + (axis === "z" ? sx * (w / 2 + 0.11) : 0));
      add(new THREE.Mesh(axis === "x" ? new THREE.BoxGeometry(w + 0.6, 0.3, 0.44) : new THREE.BoxGeometry(0.44, 0.3, w + 0.6), trim), x, h + 0.2, z);
    }
    const lab = document.createElement("div"); lab.className = "door-label"; lab.textContent = `${label} →`; lab.hidden = true; $("#door-labels").appendChild(lab);
    doors.push({ x, z, w, h, axis, leaves, open: 0, label, room, lab, pos: new THREE.Vector3(x, h + 0.35, z) });
  }
  door(-10, -4, "z", 4.0, 3.6, "Salle des défis", "defis", false, "deco");
  door(10, -4, "z", 4.0, 3.6, "Boutique Decathlon", "boutique", false, "glass");
  door(0, -14, "x", 2.6, 3.8, "Aile Santé", "sante", true, "glazed");
  door(0, 8, "x", 2.6, 3.8, "Aile Espace & Énergie", "espace", true, "georgian");
  door(-10, -12, "z", 2.4, 3.6, "Salle de jeu", "jeu", true, "padded");
  door(10, -12, "z", 2.4, 3.6, "Communication & Fabrication", "comm", true, "riveted");
  door(-10, 5, "z", 2.4, 3.6, "Climat & Mobilité", "climat", true, "oak");

  /* ===== Déclarations partagées par plusieurs zones ===== */
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const LOGO_W = await loadImg("/musee3d/img/marque/decathlon-blanc.png");
  const logoCanvas = (img, sub, subCol = "#DCE8FA") => { const c = canvas(2048, sub ? 560 : 420), g = c.getContext("2d"); g.drawImage(img, 0, 6, 2048, 407); if (sub) { g.fillStyle = subCol; g.font = '500 62px "Inter", system-ui, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(sub, 1024, 512); } return c; };
  const inv = (id) => byId[id];
  const bust = await model(["bust", "statue", "buste", "head"], 0.55);
  const casinoCircles = [];
  const extraCircles = [], extraRects = [];

  /* ===== Zones : une par fichier (src/components/musee3d/zones/), construites dans cet ordre ===== */
  const a = { plan, LOGO_W, M, V, add, alea, blockers, bust, byId, canvas, casinoCircles, ceiling, clickables, extraCircles, extraRects, floor, floors, hang, inv, isTouch, logoCanvas, manifest, markClick, model, normalFrom, place, plant, productTag, reduceMotion, rng, scene, sign, standPoints, strip, tex, textCanvas, wall, worldUV };
  for (const construire of [zone_atrium, zone_defis, zone_sante, zone_espace, zone_jeu, zone_boutique, zone_numerique, zone_climat]) Object.assign(a, await construire(a));
  const { hourHand, minHand, colPos, orbits, casinoTick, wheel, spindle, ball } = a;

  // ombres : tout reçoit, les objets posés projettent
  scene.traverse((o) => { if (!o.isMesh) return; o.receiveShadow = true; if (!o.userData.floor && !(o.material && o.material.transparent) && !o.userData.sky) o.castShadow = true; });

  await applyMode();

  /* ---------- Rendu (avec léger bloom sur ordinateur) ---------- */
  let composer = null, finalPass = null;
  if (!isTouch) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    try { const ao = new GTAOPass(scene, camera, RACINE.clientWidth || 800, RACINE.clientHeight || 450); ao.blendIntensity = 0.9; ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 1.2, scale: 1 }); composer.addPass(ao); } catch (e) { console.warn("AO indisponible", e); }
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.12, 0.35, 0.92));
    composer.addPass(new OutputPass());
    finalPass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv; float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb * vec3(1.02, 1.0, 0.978); float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, 1.05); float d = distance(vUv, vec2(0.5)) * 1.35; col *= 1.0 - 0.2 * smoothstep(0.42, 0.95, d); col += (hs(vUv * 900.0 + uTime) - 0.5) * 0.012; gl_FragColor = vec4(col, c.a); }" });
    composer.addPass(finalPass);
  }

  /* ---------- Cadence (#83) : sous 30 images par seconde, la résolution baisse par paliers, puis remonte ---------- */
  const cadence = creerCadence({ ratioMax: ratioDepart, ratioMin: isTouch ? 0.75 : 1 });
  // ?fps=1 : compteur visible pour mesurer sur un vrai téléphone ; data-ips sur le musée dans tous les cas
  const compteur = /(^|[?&#])fps=1/.test(location.search + location.hash) ? RACINE.appendChild(document.createElement("output")) : null;
  if (compteur) { compteur.className = "musee-ips"; compteur.setAttribute("aria-hidden", "true"); }

  /* ---------- Déplacements ---------- */
  const WALK = [[-9.5, -13.5, 9.5, 7.5], [-21.4, -9.4, -10.5, 1.4], [10.5, -9.3, 27.6, 3.6], [-8.5, -33.5, 8.5, -14.5], [-8.5, 8.5, 8.5, 29.5], [-25.5, -27.5, -10.5, -10.9], [10.5, -27.5, 25.5, -10.9], [-25.5, 2.9, -10.5, 19.5]];
  const DOOR_RECTS = doors.map((d) => (d.axis === "z" ? [d.x - 0.8, d.z - d.w / 2 + 0.25, d.x + 0.8, d.z + d.w / 2 - 0.25, d] : [d.x - d.w / 2 + 0.25, d.z - 0.8, d.x + d.w / 2 - 0.25, d.z + 0.8, d]));
  const CIRCLES = [...casinoCircles, ...extraCircles, ...colPos.map(([x, z]) => [x, z, 0.5]), [0, -24, 0.85], [0, 19, 1.75], [-19.6, -7.2, 0.75], [-19.6, -0.8, 0.75], [-13.0, -4, 0.75], [-2.9, -0.6, 0.35], [17.9, -1.9, 0.35], [-18, -19.4, 2.75], [-7.7, -13.3, 0.45], [7.7, -13.3, 0.45], [16, -4, 1.25], [12.9, -0.9, 1.3], [19.4, -0.9, 0.6], [13.2, -6.6, 1.05]];
  const RECTS = [[-17.1, -6.8, -15.9, -1.2], ...extraRects];
  function walkable(x, z) { if (!WALK.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d) && !DOOR_RECTS.some(([a, b, c, d, dr]) => dr.open > 0.85 && x >= a && x <= c && z >= b && z <= d)) return false; if (RECTS.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) return false; return !CIRCLES.some(([bx, bz, br]) => (x - bx) ** 2 + (z - bz) ** 2 < br * br); }
  const P = { x: 0, z: 6.5, yaw: 0, pitch: 0.04 };
  if (typeof saved.x === "number" && walkable(saved.x, saved.z)) Object.assign(P, { x: saved.x, z: saved.z, yaw: saved.yaw, pitch: saved.pitch });
  let glide = null, walkTo = null;
  const roomAt = (x, z) => (x < -10 && z < -10.2 ? "jeu" : x < -10 && z > 2.2 ? "climat" : x > 10 && z < -10.2 ? "comm" : z < -14 ? "sante" : z > 8 ? "espace" : x < -10 ? "defis" : x > 10 ? "boutique" : "hall");
  const visited = new Set(); try { JSON.parse(localStorage.getItem("musee2046-visites") || "[]").forEach((r) => visited.add(r)); } catch (e) {}
  let currentRoom = "";
  function updateRoom() { const rm = roomAt(P.x, P.z); if (rm === currentRoom) return; currentRoom = rm; rappels.zone?.(SALLE_VERS_ZONE[rm] || rm); visited.add(rm); try { localStorage.setItem("musee2046-visites", JSON.stringify([...visited])); } catch (e) {} $("#room-name").textContent = ROOMS[rm].label; document.querySelectorAll("[data-room]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.room === rm))); $("#live").textContent = `Vous êtes dans : ${ROOMS[rm].label}`; }
  function goTo(x, z, yaw) {
    walkTo = null;
    if (reduceMotion) { Object.assign(P, { x, z, yaw, pitch: 0.02 }); return; }
    let dy = yaw - P.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    glide = { t: 0, from: { ...P }, to: { x, z, yaw: P.yaw + dy, pitch: 0.02 } };
  }
  window.__museeCam = (x, z, yaw, pitch = 0) => { glide = null; walkTo = null; Object.assign(P, { x, z, yaw, pitch }); };
  Promise.allSettled(Object.values(MODEL_P)).then(() => { rappels.progression?.(1); window.__museeLoaded = LOADED; console.info(`[musee] modèles chargés : ${LOADED.ok.length}, en échec : ${LOADED.ko.length} ${LOADED.ko.join(",")}`); }).catch((e) => console.warn("Bilan des modèles", e));
  window.__museeGoTo = (id) => { const s = standPoints[id]; if (s) return goTo(s.x, s.z, s.yaw); const spots = { sac: [15.0, -1.2, 13.4, -1.8], tente: [17.4, 2.5, 22.2, 0.9], ballon: [16.25, -0.3, 16.25, 2.6], gourde: [16.1, -8.3, 16.1, -9.9] }; if (spots[id]) { const [x, z, tx, tz] = spots[id]; goTo(x, z, Math.atan2(x - tx, z - tz)); } };
  API.allerA = (id) => { const s = standPoints[id]; if (!s) return false; goTo(s.x, s.z, s.yaw); return true; };
  API.allerZone = (z) => { const r = ROOMS[ZONE_VERS_SALLE[z] || z]; if (!r) return; const [x, zz, yaw] = r.spawn; goTo(x, zz, yaw); };
  API.mode = (m) => { MODE = m; applyMode().catch((e) => console.warn("Mode des tableaux", e)); };
  API.arreter = () => { renderer.setAnimationLoop(null); retirerEcouteurs(); compteur?.remove(); composer?.dispose?.(); renderer.dispose(); };
  document.querySelectorAll("[data-room]").forEach((b) => b.addEventListener("click", () => { const [x, z, yaw] = ROOMS[b.dataset.room].spawn; goTo(x, z, yaw); }));

  const el = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  function pick(cx, cy, list) { const rect = el.getBoundingClientRect(); ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1); ray.setFromCamera(ndc, camera); return ray.intersectObjects(list, false)[0]; }
  const locked = () => document.pointerLockElement === el;
  const centerHit = (maxD = 9) => { ray.setFromCamera(new THREE.Vector2(0, 0), camera); const h = ray.intersectObjects([...clickables, ...blockers], false)[0]; return h && h.distance < maxD && h.object.userData.item ? h.object.userData.item : null; };
  function tryLock() { if (isTouch || locked()) return; try { const r = el.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(() => { try { el.requestPointerLock(); } catch (e) {} }); } catch (e) { try { el.requestPointerLock(); } catch (e2) {} } }
  on(document, "pointerlockchange", () => { $("#hint-lock").textContent = locked() ? "Souris capturée · Échap pour la libérer · clic = ouvrir l’œuvre visée" : "Clique une fois dans le musée pour regarder à la souris"; });
  on(document, "mousemove", (e) => { if (!locked() || overlayOpen()) return; glide = null; P.yaw -= e.movementX * 0.0021; P.pitch = Math.max(-1.2, Math.min(1.2, P.pitch - e.movementY * 0.0021)); });
  on(el, "pointerdown", (e) => {
    if (e.pointerType === "mouse" && !isTouch) { if (!locked()) { tryLock(); return; } const id = centerHit(); if (id) { document.exitPointerLock(); openPage(id); } return; }
    down = { x: e.clientX, y: e.clientY, yaw: P.yaw, pitch: P.pitch, moved: false }; el.setPointerCapture(e.pointerId);
  });
  on(el, "pointermove", (e) => {
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.moved && Math.hypot(dx, dy) > 6) { down.moved = true; el.classList.add("is-dragging"); glide = null; } if (down.moved) { const k = e.pointerType === "touch" ? 0.006 : 0.0042; P.yaw = down.yaw + dx * k; P.pitch = Math.max(-0.9, Math.min(0.9, down.pitch + dy * k * 0.8)); } return; }

  });
  on(el, "pointerup", (e) => {
    el.classList.remove("is-dragging");
    if (down && !down.moved) {
      const hit = pick(e.clientX, e.clientY, [...clickables, ...floors, ...blockers]);
      if (hit && hit.object.userData.item) { setHover(null); openPage(hit.object.userData.item); }
      else if (hit && hit.object.userData.floor) { const p = hit.point; if (Math.hypot(p.x - P.x, p.z - P.z) > 0.4) { glide = null; walkTo = { x: p.x, z: p.z }; } }
    }
    down = null;
  });
  on(el, "pointercancel", () => { down = null; el.classList.remove("is-dragging"); });
  on(el, "wheel", (e) => { e.preventDefault(); glide = null; walkTo = null; tryMove(P.x + Math.sin(P.yaw) * Math.sign(e.deltaY) * 0.7, P.z + Math.cos(P.yaw) * Math.sign(e.deltaY) * 0.7); }, { passive: false });
  function setHover(id, x, y) { el.classList.toggle("is-pointing", !!id); const lab = $("#label"); if (!id) { lab.hidden = true; return; } const it = byId[id]; $("#label-title").textContent = it.name; $("#label-sub").textContent = it.kind === "produit" ? "Cliquer pour voir la fiche" : "Cliquer pour ouvrir"; lab.style.left = x + "px"; lab.style.top = y + "px"; lab.hidden = false; }
  function tryMove(nx, nz) { if (walkable(nx, nz)) { P.x = nx; P.z = nz; return true; } if (walkable(nx, P.z)) { P.x = nx; return true; } if (walkable(P.x, nz)) { P.z = nz; return true; } return false; }
  const keys = new Set();
  const overlayOpen = () => !$("#page").hidden || !$("#list").hidden || !$("#plan").hidden || !$("#photo").hidden;
  let tabHeld = false;
  on(window, "keydown", (e) => {
    if (e.code === "Tab" && !overlayOpen()) { e.preventDefault(); tabHeld = true; return; }
    if (overlayOpen() || e.target.closest("input, textarea")) return;
    if (e.code === "KeyE") return guide();
    if (e.code === "KeyR") { const id = centerHit(12); if (id) { if (locked()) document.exitPointerLock(); openPage(id); } else flashPeek("Vise un tableau ou un objet avec le point au centre, puis appuie sur R."); return; }
    if (e.code === "KeyJ") { if (locked()) document.exitPointerLock(); return openPlan(); }
    if (e.code === "KeyP") { RACINE.classList.add("photo-mode"); photoReq = 2; return; }
  });
  on(window, "keyup", (e) => { if (e.code === "Tab") tabHeld = false; });
  on(window, "keydown", (e) => { if (overlayOpen() || e.target.closest("input, textarea, button")) return; if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"].includes(e.code)) { keys.add(e.code); glide = null; walkTo = null; if (e.code.startsWith("Arrow")) e.preventDefault(); } });
  on(window, "keyup", (e) => keys.delete(e.code));
  on(window, "blur", () => keys.clear());

  const TIPS = [
    ["Au nord-ouest, la salle de jeu : roulette, machines à sous, blackjack des dates et course d’inventions.", "jeu"],
    ["Au nord-est, Communication & Fabrication : robot collaboratif, Raspberry Pi, 5G et imprimante 3D.", "comm"],
    ["Au sud-ouest, Climat & Mobilité, sous sa verrière : train à hydrogène, capture du CO₂, éoliennes en mer.", "climat"],
    ["Au nord, sous l’horloge, l’aile Santé : CRISPR, le vaccin à ARN, AlphaFold et l’organe imprimé de 2045.", "sante"],
    ["Au sud, derrière toi en entrant, l’aile Espace & Énergie : le premier trou noir photographié, James-Webb et la fusion.", "espace"],
    ["À l’ouest, la salle sombre des cinq défis de la Nuit de l’Info.", "defis"],
    ["À l’est, la boutique Decathlon, partenaire du défi Caméléon : chaque fiche produit s’adapte à l’article.", "boutique"],
    ["Ici, dans l’atrium, la salle Société : le paiement par SMS, le vélo en libre-service et l’école ouverte de 2030.", "hall"],
  ];
  let tipI = 0, tipRoom = null;
  function guide() { const [txt, room] = TIPS[tipI++ % TIPS.length]; tipRoom = room; $("#bubble-text").textContent = txt; $("#bubble").hidden = false; }
  $("#bubble-close").onclick = () => ($("#bubble").hidden = true);
  $("#bubble-go").onclick = () => { $("#bubble").hidden = true; if (tipRoom) { const [x, z, yaw] = ROOMS[tipRoom].spawn; goTo(x, z, yaw); } };
  const PLAN = [["jeu", -26, -28, -10, -10.4], ["comm", 10, -28, 26, -10.4], ["climat", -26, 2.4, -10, 20], ["hall", -10, -14, 10, 8], ["defis", -22, -10, -10, 2], ["boutique", 10, -10, 28, 4], ["sante", -9, -34, 9, -14], ["espace", -9, 8, 9, 30]];
  function openPlan() {
    const svg = PLAN.map(([id, x1, z1, x2, z2]) => `<rect data-go="${id}" x="${x1}" y="${z1}" width="${x2 - x1}" height="${z2 - z1}" rx="0.4" fill="${id === currentRoom ? "#F5B301" : visited.has(id) ? "#6B5A3A" : "#2A2622"}" stroke="#D4AF37" stroke-width="0.15"></rect><text x="${(x1 + x2) / 2}" y="${(z1 + z2) / 2}" fill="${id === currentRoom ? "#1C1917" : "#F4EFE7"}" font-size="1.5" text-anchor="middle" dominant-baseline="middle" font-family="Inter, sans-serif">${ROOMS[id].label.replace("Aile ", "").replace(" & ", " & ")}</text>`).join("") + `<circle cx="${P.x}" cy="${P.z}" r="0.6" fill="#FFFFFF" stroke="#1C1917" stroke-width="0.2"></circle>`;
    $("#plan-map").innerHTML = svg;
    $("#plan-rooms").innerHTML = PLAN.map(([id]) => `<li><button type="button" data-go="${id}">${esc(ROOMS[id].label)}<small>${id === currentRoom ? "Tu es ici" : visited.has(id) ? "Déjà visitée" : "Pas encore visitée"}</small></button></li>`).join("");
    $("#plan").hidden = false; $("#close-plan").focus();
  }
  $("#plan").addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (!t) return; $("#plan").hidden = true; const [x, z, yaw] = ROOMS[t.dataset.go].spawn; goTo(x, z, yaw); });
  $("#close-plan").onclick = () => ($("#plan").hidden = true);
  $("#close-photo").onclick = () => ($("#photo").hidden = true);
  let photoReq = 0, peekT = 0, peekMsgUntil = 0;
  function flashPeek(msg) { $("#peek-title").textContent = msg; $("#peek-sub").textContent = ""; $("#peek").hidden = false; peekMsgUntil = performance.now() + 2500; }
  const v3 = new THREE.Vector3(), fwd = new THREE.Vector3();
  function updateLabels() {
    camera.getWorldDirection(fwd);
    for (const d of doors) {
      v3.copy(d.pos).sub(camera.position); const dist = v3.length(); const dot = v3.normalize().dot(fwd);
      const show = dot > 0 && (tabHeld || (dist < 16 && dot > 0.98));
      if (!show) { d.lab.hidden = true; continue; }
      v3.copy(d.pos).project(camera); d.lab.style.left = ((v3.x + 1) / 2) * RACINE.clientWidth + "px"; d.lab.style.top = ((1 - v3.y) / 2) * RACINE.clientHeight + "px"; d.lab.hidden = false;
    }
  }
  function resize() { const w = RACINE.clientWidth || window.innerWidth, h = RACINE.clientHeight || window.innerHeight; renderer.setSize(w, h, false); composer?.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); }
  on(window, "resize", resize); resize();
  // le musée vit dans la page (sous l'en-tête commun) : il suit la taille de son cadre
  if (typeof ResizeObserver !== "undefined") { const ro = new ResizeObserver(resize); ro.observe(RACINE); ac.signal.addEventListener("abort", () => ro.disconnect()); }

  const plSpecs = []; scene.updateMatrixWorld(true);
  { const found = []; scene.traverse((o) => { if (o.isPointLight) found.push(o); }); found.forEach((l) => { plSpecs.push({ p: new THREE.Vector3().setFromMatrixPosition(l.matrixWorld), color: l.color.clone(), i: l.intensity, d: l.distance, decay: l.decay }); l.parent.remove(l); }); }
  const POOL = Array.from({ length: Math.min(isTouch ? 6 : 10, plSpecs.length) }, () => { const l = new THREE.PointLight("#FFFFFF", 0, 10, 2); scene.add(l); return l; });
  function updatePool() { for (const sp of plSpecs) sp.dd = (sp.p.x - P.x) ** 2 + (sp.p.z - P.z) ** 2; const near = [...plSpecs].sort((a5, b5) => a5.dd - b5.dd); POOL.forEach((l, i) => { const sp = near[i]; if (!sp) { l.intensity = 0; return; } l.position.copy(sp.p); l.color.copy(sp.color); l.intensity = sp.i; l.distance = sp.d; l.decay = sp.decay; }); }
  let poolT = 0; updatePool();
  const clockT = new THREE.Clock(); let t = 0, bob = 0; const vel = { x: 0, z: 0 };
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clockT.getDelta(), 0.05); t += dt;
    if (!overlayOpen()) {
      const run = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 6 : 3.4;
      let f = 0, s = 0; if (keys.has("KeyW") || keys.has("ArrowUp")) f += 1; if (keys.has("KeyS") || keys.has("ArrowDown")) f -= 1; if (keys.has("KeyA")) s -= 1; if (keys.has("KeyD")) s += 1;
      if (keys.has("ArrowLeft")) P.yaw += 1.8 * dt; if (keys.has("ArrowRight")) P.yaw -= 1.8 * dt;
      let moving = false;
      let tx = 0, tz = 0; if (f || s) { const len = Math.hypot(f, s); tx = ((-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) / len) * run; tz = ((-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) / len) * run; }
      const k8 = Math.min(1, dt * 9); vel.x += (tx - vel.x) * k8; vel.z += (tz - vel.z) * k8;
      if (Math.hypot(vel.x, vel.z) > 0.05) { if (!tryMove(P.x + vel.x * dt, P.z + vel.z * dt)) { vel.x *= 0.3; vel.z *= 0.3; } else moving = true; }
      if (walkTo) { const dx = walkTo.x - P.x, dz = walkTo.z - P.z, d = Math.hypot(dx, dz); if (d < 0.15) walkTo = null; else { const st = Math.min(d, 3.1 * dt); if (!tryMove(P.x + (dx / d) * st, P.z + (dz / d) * st)) walkTo = null; else moving = true; } }
      if (glide) { glide.t = Math.min(1, glide.t + dt / 1.1); const k = glide.t < 0.5 ? 2 * glide.t * glide.t : 1 - Math.pow(-2 * glide.t + 2, 2) / 2; ["x", "z", "yaw", "pitch"].forEach((key) => (P[key] = glide.from[key] + (glide.to[key] - glide.from[key]) * k)); if (glide.t >= 1) glide = null; else moving = true; }
      if (moving && !reduceMotion) bob += dt * 9;
    }
    camera.position.set(P.x, 1.65 + (reduceMotion ? 0 : Math.sin(bob) * 0.016), P.z);
    camera.rotation.set(P.pitch, P.yaw, 0);
    if (!reduceMotion) { wheel.rotation.y += dt * 0.35; spindle.rotation.y -= dt * 0.6; football.rotation.y += dt * 0.5; }
    const ba = -t * 1.3; ball.position.set(Math.cos(ba) * 1.18, 1.1, Math.sin(ba) * 1.18);
    const now = new Date(), mins = now.getMinutes() + now.getSeconds() / 60, hrs = (now.getHours() % 12) + mins / 60;
    minHand.rotation.z = -(mins / 60) * Math.PI * 2; hourHand.rotation.z = -(hrs / 12) * Math.PI * 2;
    for (const d of doors) { const near = Math.hypot(P.x - d.x, P.z - d.z) < 7; d.open = Math.max(0, Math.min(1, d.open + (near ? 1 : -1) * dt * 1.6)); const e2 = d.open * d.open * (3 - 2 * d.open); d.leaves.forEach((lf) => (lf.position.x = lf.userData.x0 + lf.userData.sg * e2 * (d.w / 2 + 0.06))); }
    if (!reduceMotion) orbits.forEach(([o, sp]) => (o.rotation.y += dt * sp * 0.35));
    casinoTick(dt, t); window.__sway?.(t); window.__crewTick?.(t); window.__raceTick?.(dt); if (window.__rotor && !reduceMotion) window.__rotor.rotation.z -= dt * 1.4; poolT += dt; if (poolT > 0.35) { poolT = 0; updatePool(); }
    updateLabels();
    peekT += dt; if (peekT > 0.15) { peekT = 0; if (performance.now() > peekMsgUntil) { const id = centerHit(7); if (id && !overlayOpen()) { const it = byId[id]; $("#peek-title").textContent = it.name; $("#peek-sub").textContent = (it.year ? it.year + " · " : "") + "R pour lire la fiche"; $("#peek").hidden = false; } else $("#peek").hidden = true; } }
    if (finalPass) finalPass.uniforms.uTime.value = t;
    updateRoom();
    composer ? composer.render() : renderer.render(scene, camera);
    const mesure = cadence.image(performance.now());
    if (mesure) {
      RACINE.dataset.ips = String(mesure.ips);
      if (compteur) compteur.textContent = `${mesure.ips} i/s · ×${mesure.ratio.toLocaleString("fr-FR")}`;
      if (mesure.change) { renderer.setPixelRatio(mesure.ratio); composer?.setPixelRatio(mesure.ratio); }
    }
    if (photoReq > 0 && --photoReq === 0) { try { $("#photo-img").src = renderer.domElement.toDataURL("image/jpeg", 0.92); } catch (e) {} RACINE.classList.remove("photo-mode"); const fl = $("#flash"); fl.classList.add("on"); requestAnimationFrame(() => fl.classList.remove("on")); if (locked()) document.exitPointerLock(); $("#photo").hidden = false; $("#close-photo").focus(); }
  });
}

/* ---------- Bascule Peinture / Photo ---------- */
function syncModeButtons() { document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === MODE))); }
document.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { MODE = b.dataset.mode; syncModeButtons(); applyMode().catch((e) => console.warn("Mode des tableaux", e)); $("#live").textContent = MODE === "photo" ? "Tableaux en photos réelles" : "Tableaux en peintures"; if (pageItem) openPage(pageItem.id); }));

/* ---------- Pages dédiées : l'appli ouvre ses propres routes ---------- */
function openPage(id) { const lien = lienPour(id); if (!lien || !rappels.ouvrir) return; if (document.pointerLockElement) document.exitPointerLock(); rappels.ouvrir(lien); }
on(document, "keydown", (e) => { if (e.key === "Escape" && !$("#list").hidden && !$("#close-list").hidden) closeList(); });

/* ---------- Vue liste + crédits ---------- */
function buildList() {
  const groups = [["Grand salon · Musée & Casino", INVENTIONS, (d) => `${d.year} · ${d.grade}`], ["Salle des défis", DEFIS, (d) => `Objectif ${d.goal}`], ["Boutique Decathlon", PRODUITS, (d) => `${d.rayon} · ${d.coins} coins`]];
  $("#list-groups").innerHTML = groups.map(([title, arr, sub]) => `<section><h2>${esc(title)}</h2><ul>${arr.map((d) => `<li><button type="button" data-open="${d.id}">${esc(d.name)}<small>${esc(sub(d))}</small></button></li>`).join("")}</ul></section>`).join("");
  $("#list-groups").addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) openPage(b.dataset.open); });
}
function renderCredits() {
  const rows = Object.entries(CREDITS).map(([id, c]) => `${esc(byId[id]?.name || id)} : ${esc(c.author)}, ${esc(c.license)}, <a href="${esc(c.source)}" target="_blank" rel="noopener">source</a>`);
  const models = MODEL_CREDITS.map((d) => `Modèle 3D ${esc(d.label)} : ${esc(d.author)}, ${esc(d.license)}, <a href="${esc(d.source)}" target="_blank" rel="noopener">source</a>${d.changes ? ` (modifié : ${esc(d.changes)})` : ""}`);
  $("#credits").innerHTML = [...rows, ...models].join("<br>") + "<br>Logo Decathlon (2024) : marque déposée de Decathlon, fichier de Wikimedia Commons (domaine public, marque déposée), affiché pour le défi dont Decathlon Digital est partenaire ; maquette étudiante non officielle. Les modèles modifiés sous CC BY-SA 4.0 restent sous CC BY-SA 4.0. Autres textures, éclairage HDRI et modèles 3D : Poly Haven et Khronos (CC0). Croupiers, ballon de football, housses de sac de couchage et de tente : modélisés dans la page. Tableaux sans photo : illustrations provisoires.";
}
function openList() { $("#list").hidden = false; ($("#close-list").hidden ? $("#list-groups button") : $("#close-list")).focus(); }
function closeList() { if ($("#close-list").hidden) return; $("#list").hidden = true; $("#open-list").focus(); }
$("#open-list").addEventListener("click", openList);
$("#close-list").addEventListener("click", closeList);

try { await boot({}); } catch (err) { console.error(err); $("#loader").hidden = true; $("#no3d").hidden = false; openList(); throw err; }
if (!renderer) throw new Error("WebGL indisponible : la vue liste reste accessible.");
return API;
}
