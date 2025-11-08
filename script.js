/* ========================================================================
    PROJET GROTTE - VERSION MONOLITHE (UN SEUL FICHIER)
    MISE À JOUR MAJEURE : 
    - Mini-jeu de Pêche (Espace)
    - Mini-jeu de Chasse (Clic QTE)
    - Mini-jeu de Cueillette (Timing Espace)
======================================================================== */
'use strict';

/* ========================================================================
    DÉBUT DE : "Moteur" (script.js) - Variables Globales
======================================================================== */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d'); // Le "pinceau" pour dessiner

// Stockage des images chargées
const assets = {
    grotte_bg: null
};

// L'état complet du jeu
let gameState = {
    // Méta
    currentState: 'loading', // 'loading', 'menu', 'gameplay', 'inventory', 'crafting', 'gameover', 'win', 'minigame_fishing', 'minigame_gathering', 'minigame_hunting'
    lastUpdate: 0,
    
    // Gère les inputs
    input: {
        spacePressed: false,
        click: null // Stocke le dernier clic {x, y}
    },
    
    // Variables pour les mini-jeux
    minigame: {
        active: false,
        // Pêche
        success: 0, fishPos: 0.5, fishSpeed: 0.3, playerBarPos: 0.5, playerBarSpeed: 0, timer: 10,
        // Cueillette (Timing)
        timingBarPos: 0, timingBarSpeed: 1, timingBarSweetSpot: { start: 0.7, end: 0.85 },
        timingBarDangerZone: { start: 0.95, end: 1.0 },
        // Chasse (QTE)
        qteTarget: null, // { x, y, radius, timerMax, timerCurrent }
        // Callbacks
        onSuccess: null,
        onFailure: null,
        timeCost: 0
    },

    // Données de jeu
    jour: 1,
    heure: 7,
    meteo: "Dégagé",
    gameOver: false,
    gameOverMessage: "",
    
    stats: {
        sante: { val: 100, max: 100 },
        nourriture: { val: 80, max: 100 },
        eau: { val: 80, max: 100 },
        moral: { val: 50, max: 100 }
    },
    
    skills: {
        cueillette: { xp: 0, level: 1 },
        chasse: { xp: 0, level: 1 },
        artisanat: { xp: 0, level: 1 },
        cuisine: { xp: 0, level: 1 },
        survie: { xp: 0, level: 1 }
    },
    
    playerStatus: [],
    inventaire: {},
    crafts: {},
    log: [],
    currentLocation: "grotte",
    
    // UI
    ui: {
        buttons: []
    }
};


/* ========================================================================
    DÉBUT DE : "data.js" (Base de données du jeu)
    (Section inchangée)
======================================================================== */
const G_COUT_ACTION_BASE = 2; // Heures

// --- Base de données des Objets ---
const DB_ITEMS = {
    "Bois_tendre": { nom: "Bois tendre", desc: "Facile à trouver, brûle vite." },
    "Bois_dur": { nom: "Bois dur", desc: "Solide. Bon pour les outils et les constructions." },
    "Pierre_simple": { nom: "Pierre simple", desc: "Une pierre, ni plus, ni moins." },
    "Silex": { nom: "Silex", desc: "Pierre tranchante, parfaite pour un feu ou une pointe." },
    "Liane": { nom: "Liane", desc: "Solide et flexible." },
    "Feuille_large": { nom: "Feuille large", desc: "Peut servir à collecter l'eau ou à s'abriter." },
    "Fibre_vegetale": { nom: "Fibre végétale", desc: "Peut être tissée." },
    "Morceau_metal": { nom: "Morceau de métal", desc: "Rouillé, mais incroyablement utile." },
    "Tissu": { nom: "Vieux Tissu", desc: "Déchiré mais utile." },
    "Corde": { nom: "Corde", desc: "Solide. Fabriquée à partir de fibres." },
    "Cuir_sec": { nom: "Cuir séché", desc: "Traité et prêt à l'emploi." },
    "Baies_rouges": { nom: "Baies rouges", desc: "Comestibles ? Peut-être." },
    "Champignon_brun": { nom: "Champignon brun", desc: "Semble... normal." },
    "Champignon_violet": { nom: "Champignon violet", desc: "Mieux vaut ne pas y toucher." },
    "Racine_comestible": { nom: "Racine comestible", desc: "Goût de terre, mais nourrissant." },
    "Viande_crue_petite": { nom: "Viande crue (Petite)", desc: "À cuire rapidement." },
    "Viande_cuite_petite": { nom: "Viande cuite (Petite)", desc: "Nourrissant et sûr." },
    "Viande_crue_grande": { nom: "Viande crue (Grande)", desc: "Une belle prise." },
    "Viande_cuite_grande": { nom: "Viande cuite (Grande)", desc: "Un vrai festin." },
    "Poisson_cru": { nom: "Poisson cru", desc: "Glissant." },
    "Poisson_cuit": { nom: "Poisson cuit", desc: "Simple et bon." },
    "Conserve": { nom: "Conserve", desc: "Un repas tout prêt !" },
    "Eau_sale": { nom: "Eau sale", desc: "Doit être purifiée." },
    "Eau_potable": { nom: "Eau potable", desc: "Précieuse." },
    "Gourde": { nom: "Gourde", desc: "Peut contenir 3 portions d'eau." },
    "Herbes_medicinales": { nom: "Herbes médicinales", desc: "Odeur forte. Pourraient soigner." },
    "Bandage_simple": { nom: "Bandage simple", desc: "Tissu et herbes. Stoppe les saignements." },
    "Antidote_simple": { nom: "Antidote simple", desc: "Un mélange bouilli. Guérit l'empoisonnement." },
    "Hache_pierre": { nom: "Hache en pierre", desc: "Bois, pierre, liane. Coupe mieux le bois." },
    "Hache_metal": { nom: "Hache en métal", desc: "Hache améliorée. Très efficace." },
    "Couteau_silex": { nom: "Couteau en silex", desc: "Essentiel pour dépecer." },
    "Couteau_metal": { nom: "Couteau en métal", desc: "Un vrai outil." },
    "Lance_bois": { nom: "Lance en bois", desc: "Bâton pointu. Mieux que rien pour chasser." },
    "Lance_pierre": { nom: "Lance en pierre", desc: "Pointe en silex. Dangereuse." },
    "Feu_camp": { nom: "Feu de camp", desc: "Permet de cuire, de s'éclairer et de se réchauffer." },
    "Filtre_eau": { nom: "Filtre à eau", desc: "Permet de purifier l'eau sale." },
    "Abri_feuilles": { nom: "Abri en feuilles", desc: "Un abri simple. Protège un peu du froid." },
    "Abri_bois": { nom: "Abri en bois", desc: "Une petite hutte. Améliore grandement le repos." }
};

// --- Base de données des Recettes d'Artisanat ---
const DB_RECIPES = {
    // Outils de base
    "Hache_pierre": {
        nom: "Hache en pierre", req: { "Bois_dur": 1, "Pierre_simple": 2, "Liane": 1 },
        desc: "Permet de couper du bois dur.", flag: "Hache_pierre", skill: "artisanat", xp: 10
    },
    "Couteau_silex": {
        nom: "Couteau en silex", req: { "Silex": 1, "Fibre_vegetale": 2 },
        desc: "Permet de dépecer les animaux.", flag: "Couteau_silex", skill: "artisanat", xp: 5
    },
    "Lance_bois": {
        nom: "Lance en bois", req: { "Bois_dur": 1 },
        desc: "Permet de chasser.", flag: "Lance_bois", skill: "artisanat", xp: 5
    },
    "Corde": {
        nom: "Corde", req: { "Fibre_vegetale": 5 },
        desc: "2x Corde. Solide.", item: "Corde", amount: 2, skill: "artisanat", xp: 2
    },
    // Outils avancés
    "Hache_metal": {
        nom: "Hache en métal", req: { "Hache_pierre": 1, "Morceau_metal": 2, "Corde": 1 },
        desc: "La meilleure hache.", flag: "Hache_metal", skill: "artisanat", xp: 25
    },
    "Couteau_metal": {
        nom: "Couteau en métal", req: { "Morceau_metal": 1, "Tissu": 1, "Liane": 1 },
        desc: "Le meilleur couteau.", flag: "Couteau_metal", skill: "artisanat", xp: 20
    },
    "Lance_pierre": {
        nom: "Lance en pierre", req: { "Lance_bois": 1, "Silex": 1, "Liane": 1 },
        desc: "Lance améliorée.", flag: "Lance_pierre", skill: "artisanat", xp: 15
    },
    // Survie
    "Feu_camp": {
        nom: "Feu de camp", req: { "Bois_tendre": 5, "Silex": 1 },
        desc: "Permet de cuire et de se réchauffer.", flag: "Feu_camp", skill: "artisanat", xp: 10
    },
    "Filtre_eau": {
        nom: "Filtre à eau", req: { "Pierre_simple": 3, "Tissu": 2, "Bois_tendre": 1 },
        desc: "Permet de purifier l'eau sale.", flag: "Filtre_eau", skill: "artisanat", xp: 15
    },
    "Abri_feuilles": {
        nom: "Abri en feuilles", req: { "Bois_tendre": 5, "Feuille_large": 10, "Liane": 2 },
        desc: "Protège du froid.", flag: "Abri_feuilles", skill: "artisanat", xp: 15
    },
    "Abri_bois": {
        nom: "Abri en bois", req: { "Bois_dur": 10, "Corde": 2, "Hache_pierre": 1 },
        desc: "Un abri solide.", flag: "Abri_bois", skill: "artisanat", xp: 50
    },
    // Consommables
    "Viande_cuite_petite": {
        nom: "Cuire petite viande", req: { "Viande_crue_petite": 1, "Feu_camp": 1 },
        desc: "Repas sûr.", item: "Viande_cuite_petite", amount: 1, skill: "cuisine", xp: 2
    },
    "Viande_cuite_grande": {
        nom: "Cuire grosse viande", req: { "Viande_crue_grande": 1, "Feu_camp": 1 },
        desc: "Un festin.", item: "Viande_cuite_grande", amount: 1, skill: "cuisine", xp: 5
    },
    "Poisson_cuit": {
        nom: "Cuire poisson", req: { "Poisson_cru": 1, "Feu_camp": 1 },
        desc: "Simple et bon.", item: "Poisson_cuit", amount: 1, skill: "cuisine", xp: 2
    },
    "Eau_potable": {
        nom: "Purifier 1x Eau", req: { "Eau_sale": 1, "Filtre_eau": 1 },
        desc: "Donne 1x Eau potable.", item: "Eau_potable", amount: 1, skill: "survie", xp: 1
    },
    "Bandage_simple": {
        nom: "Bandage simple", req: { "Tissu": 1, "Herbes_medicinales": 1 },
        desc: "Stoppe 'Saignement'.", item: "Bandage_simple", amount: 1, skill: "artisanat", xp: 5
    },
    "Antidote_simple": {
        nom: "Antidote simple", req: { "Herbes_medicinales": 2, "Champignon_brun": 1, "Eau_potable": 1, "Feu_camp": 1 },
        desc: "Guérit 'Empoisonné'.", item: "Antidote_simple", amount: 1, skill: "artisanat", xp: 10
    }
};

// --- Base de données des Localisations ---
// MODIFIÉ: les actions appellent les mini-jeux
const DB_LOCATIONS = {
    "grotte": {
        nom: "Grotte",
        desc: "Votre abri. Sec et (relativement) sûr.",
        actions: [
            { id: "grotte_dormir", texte: "Dormir (8h)", coutHeure: 8, action: 'handleSleep' },
            { id: "grotte_artisanat", texte: "Artisanat", coutHeure: 0, action: 'handleOpenCrafting' },
            { id: "grotte_inventaire", texte: "Inventaire", coutHeure: 0, action: 'handleOpenInventory' },
            { id: "goto_foret_claire", texte: "Forêt Claire (1h)", coutHeure: 1, action: () => changeLocation("foret_claire") },
            { id: "goto_plage", texte: "Plage (1h)", coutHeure: 1, action: () => changeLocation("plage") },
        ]
    },
    "foret_claire": {
        nom: "Forêt Claire",
        desc: "Des arbres espacés. On y trouve du bois tendre et des herbes.",
        actions: [
            { id: "foret_claire_bois", texte: "Chercher Bois Tendre (2h)", coutHeure: G_COUT_ACTION_BASE, action: 'handleForetBoisTendre' },
            { id: "foret_claire_cueillir", texte: "Chercher Baies/Herbes (2h)", coutHeure: G_COUT_ACTION_BASE, action: 'handleForetCueillirSimple' },
            { id: "foret_claire_silex", texte: "Chercher Silex (3h)", coutHeure: 3, action: 'handleChercherSilex' },
            { id: "goto_foret_profonde", texte: "Forêt Profonde (2h)", coutHeure: 2, action: () => changeLocation("foret_profonde") },
            { id: "goto_grotte", texte: "Retour Grotte (1h)", coutHeure: 1, action: () => changeLocation("grotte") }
        ]
    },
    "plage": {
        nom: "Plage",
        desc: "Le bruit des vagues. Des débris et du sable.",
        actions: [
            { id: "plage_fouiller", texte: "Fouiller Débris (3h)", coutHeure: 3, action: 'handlePlageFouiller' },
            { id: "plage_pecher", texte: "Pêcher (Mini-Jeu) (3h)", coutHeure: 3, action: 'handlePlagePecher' },
            { id: "plage_eau", texte: "Collecter Eau (Pluie) (1h)", coutHeure: 1, action: 'handlePlageEau' },
            { id: "goto_epave", texte: "Épave (2h)", coutHeure: 2, action: () => changeLocation("epave") },
            { id: "goto_grotte", texte: "Retour Grotte (1h)", coutHeure: 1, action: () => changeLocation("grotte") }
        ]
    },
    "foret_profonde": {
        nom: "Forêt Profonde",
        desc: "Sombre et dense. Dangereux. On y trouve du bois dur et du gibier.",
        actions: [
            { id: "foret_profonde_bois", texte: "Chercher Bois Dur (Hache) (3h)", coutHeure: 3, action: 'handleForetBoisDur' },
            { id: "foret_profonde_chasser", texte: "Chasser (Mini-Jeu) (4h)", coutHeure: 4, action: 'handleForetChasser' },
            { id: "foret_profonde_champignon", texte: "Cueillir Champignons (2h)", coutHeure: G_COUT_ACTION_BASE, action: 'handleForetChampignon' },
            { id: "goto_marais", texte: "Marais (2h)", coutHeure: 2, action: () => changeLocation("marais") },
            { id: "goto_foret_claire", texte: "Retour Forêt Claire (1h)", coutHeure: 1, action: () => changeLocation("foret_claire") }
        ]
    },
    "epave": {
        nom: "Épave",
        desc: "La carcasse rouillée du navire. Dangereux, mais plein de métal.",
        actions: [
            { id: "epave_fouiller", texte: "Fouiller l'épave (Mini-Jeu) (4h)", coutHeure: 4, action: 'handleEpaveFouiller' },
            { id: "epave_radio", texte: "Réparer Radio (Objectif)", coutHeure: 6, action: 'handleReparerRadio' },
            { id: "goto_plage", texte: "Retour Plage (2h)", coutHeure: 2, action: () => changeLocation("plage") }
        ]
    },
    "marais": {
        nom: "Marais",
        desc: "Humide et puant. On y trouve des fibres et des plantes étranges.",
        actions: [
            { id: "marais_fibre", texte: "Collecter Fibres/Lianes (3h)", coutHeure: 3, action: 'handleMaraisFibre' },
            { id: "marais_herbes", texte: "Chercher Herbes Rares (3h)", coutHeure: 3, action: 'handleMaraisHerbes' },
            { id: "goto_foret_profonde", texte: "Retour Forêt (2h)", coutHeure: 2, action: () => changeLocation("foret_profonde") }
        ]
    },
};

// --- Base de données des Statuts ---
const DB_STATUS = {
    // Positifs
    "bien_repose": {
        id: "bien_repose", nom: "Bien Reposé", duree: 12, // heures
        desc: "Le repos dans un bon abri vous a revigoré.",
        effetParHeure: (gs) => { changeStat("moral", 1); } // Régèn de moral
    },
    // Négatifs
    "malade": {
        id: "malade", nom: "Malade", duree: 3 * 24, // 3 jours
        desc: "Nourriture avariée. Fièvre et faiblesse.",
        effetParHeure: (gs) => { changeStat("sante", -0.5); changeStat("nourriture", -0.2); changeStat("eau", -0.2); }
    },
    "blesse_leger": {
        id: "blesse_leger", nom: "Saignement", duree: 6, // heures
        desc: "Une coupure. Doit être bandée.",
        effetParHeure: (gs) => { changeStat("sante", -1); } // Perd 1 PV/heure
    },
    "blesse_grave": {
        id: "blesse_grave", nom: "Blessure Grave", duree: 2 * 24, // 2 jours
        desc: "Os cassé ou infection. Très dangereux.",
        effetParHeure: (gs) => { changeStat("sante", -2); changeStat("moral", -1); }
    },
    "empoisonne": {
        id: "empoisonne", nom: "Empoisonné", duree: 1 * 24, // 1 jour
        desc: "Baies toxiques. Vision floue, nausées.",
        effetParHeure: (gs) => { changeStat("sante", -1.5); changeStat("moral", -1); }
    },
    "froid": {
        id: "froid", nom: "Frigorifié", duree: 8, // heures
        desc: "Pris sous la pluie sans abri. Vous tremblez.",
        effetParHeure: (gs) => { changeStat("moral", -1); changeStat("nourriture", -0.5); } // Mange plus pour se réchauffer
    }
};
/* ========================================================================
    FIN DE : "data.js"
======================================================================== */


/* ========================================================================
    DÉBUT DE : "player.js" (Logique du joueur)
    (Section inchangée)
======================================================================== */
function changeStat(stat, valeur) {
    if (gameState.gameOver) return;
    let s = gameState.stats[stat];
    if (s) {
        s.val = Math.round(s.val + valeur);
        if (s.val > s.max) s.val = s.max;
        if (s.val < 0) s.val = 0;
    }
}
function addXP(skillId, xp) {
    let skill = gameState.skills[skillId];
    if (!skill) return;
    skill.xp += xp;
    addMessage(`${xp} XP en ${skillId}!`, 'system');
    let nextLevelXP = skill.level * 100;
    if (skill.xp >= nextLevelXP) {
        skill.level++;
        skill.xp = 0;
        addMessage(`Compétence ${skillId} augmentée au niveau ${skill.level}!`, 'good');
        changeStat("moral", 20);
    }
}
function addItem(itemId, quantite) {
    if (!DB_ITEMS[itemId]) return;
    if (gameState.inventaire[itemId]) {
        gameState.inventaire[itemId] += quantite;
    } else {
        gameState.inventaire[itemId] = quantite;
    }
    addMessage(`${quantite}x ${DB_ITEMS[itemId].nom} ajouté.`, 'system');
}
function removeItem(itemId, quantite) {
    if (gameState.inventaire[itemId]) {
        gameState.inventaire[itemId] -= quantite;
        if (gameState.inventaire[itemId] <= 0) {
            delete gameState.inventaire[itemId];
        }
        return true;
    }
    return false;
}
function getItemCount(itemId) {
    return gameState.inventaire[itemId] || 0;
}
function checkRequirements(req) {
    for (const item in req) {
        if (DB_RECIPES[item]) {
             if (!gameState.crafts[item]) return false;
        }
        else if (getItemCount(item) < req[item]) {
            return false;
        }
    }
    return true;
}
function addStatus(statusId) {
    if (gameState.playerStatus.find(s => s.id === statusId)) {
        return;
    }
    let status = { ...DB_STATUS[statusId] };
    addMessage(`Vous souffrez de : ${status.nom} !`, 'bad');
    gameState.playerStatus.push(status);
}
function removeStatus(statusId) {
    let status = gameState.playerStatus.find(s => s.id === statusId);
    if (status) {
        addMessage(`Vous vous sentez mieux. ${status.nom} est soigné.`, 'good');
        gameState.playerStatus = gameState.playerStatus.filter(s => s.id !== statusId);
    }
}
function updatePlayerStatusEffects() {
    if (gameState.playerStatus.length === 0) return;
    let statutExpire = false;
    gameState.playerStatus.forEach(status => {
        if (status.effetParHeure) status.effetParHeure(gameState);
        status.duree--;
        if (status.duree <= 0) {
            statutExpire = true;
            addMessage(`Votre statut "${status.nom}" a disparu.`, 'good');
        }
    });
    if (statutExpire) {
        gameState.playerStatus = gameState.playerStatus.filter(s => s.duree > 0);
    }
}
/* ========================================================================
    FIN DE : "player.js"
======================================================================== */


/* ========================================================================
    DÉBUT DE : "actions.js" (Logique des actions)
    (Section lourdement MODIFIÉE)
======================================================================== */
// --- Actions Globales ---
function handleSleep() {
    let heures = 8;
    let bonusAbri = 0;
    if (gameState.crafts.Abri_bois) bonusAbri = 20;
    else if (gameState.crafts.Abri_feuilles) bonusAbri = 10;
    
    let malusFroid = 0;
    if (gameState.meteo === "Froid" && !gameState.crafts.Feu_camp) malusFroid = -15;

    addMessage("Vous vous allongez pour dormir...", "system");
    changeStat("moral", 15 + bonusAbri + malusFroid);
    
    if (gameState.stats.nourriture.val > 20 && gameState.stats.eau.val > 20) {
         changeStat("sante", 20);
         addMessage("Le repos vous a fait du bien.", "good");
         if (bonusAbri > 0) addStatus("bien_repose");
    } else {
         addMessage("Le sommeil est agité par la faim et la soif.", "bad");
         changeStat("moral", -10);
    }
    passerTemps(heures);
}

function handleOpenCrafting() {
    changeState('crafting');
}

function handleOpenInventory() {
    changeState('inventory');
}

// --- Actions de la Forêt Claire ---
function handleForetBoisTendre() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = G_COUT_ACTION_BASE;
    startGatheringMinigame({
        timeCost: cost,
        title: "Couper du Bois Tendre",
        difficulty: 'easy', // 'easy', 'medium', 'hard'
        onSuccess: () => {
            let bois = 1 + Math.floor(Math.random() * 3) + Math.floor(gameState.skills.cueillette.level / 2);
            addItem("Bois_tendre", bois);
            addMessage(`Vous ramassez ${bois} Bois tendre.`, 'good');
            addXP('cueillette', 2);
        },
        onFailure: () => {
            addMessage("Vous avez glissé et n'avez rien pu ramasser.", 'bad');
        }
    });
}

function handleForetCueillirSimple() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = G_COUT_ACTION_BASE;
    startGatheringMinigame({
        timeCost: cost,
        title: "Cueillir Baies/Herbes",
        difficulty: 'easy',
        onSuccess: () => {
            if (Math.random() < 0.6) addItem("Baies_rouges", 1 + Math.floor(gameState.skills.cueillette.level / 2));
            if (Math.random() < 0.4) addItem("Herbes_medicinales", 1 + Math.floor(gameState.skills.cueillette.level / 2));
            if (Math.random() < 0.2) addItem("Racine_comestible", 1);
            addXP('cueillette', 3);
        },
        onFailure: () => {
            addMessage("Vous avez écrasé les baies par accident.", 'bad');
        }
    });
}

function handleChercherSilex() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = 3;
    startGatheringMinigame({
        timeCost: cost,
        title: "Chercher du Silex",
        difficulty: 'medium', // Plus dur de trouver du silex
        onSuccess: () => {
            if (Math.random() < 0.5) {
                addItem("Silex", 1 + Math.floor(gameState.skills.cueillette.level / 3));
                addMessage("Vous avez trouvé un Silex tranchant !", 'good');
            } else {
                addItem("Pierre_simple", 2);
                addMessage("Seulement quelques pierres simples.", 'system');
            }
            addXP('cueillette', 1);
        },
        onFailure: () => {
            addMessage("Vous avez cherché en vain.", 'bad');
        }
    });
}

// --- Actions de la Plage ---
function handlePlageFouiller() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = 3;
    startGatheringMinigame({
        timeCost: cost,
        title: "Fouiller les Débris",
        difficulty: 'medium',
        onSuccess: () => {
            if (Math.random() < 0.4) addItem("Tissu", 1);
            if (Math.random() < 0.3) addItem("Liane", 1);
            if (Math.random() < 0.2) addItem("Morceau_metal", 1);
            if (Math.random() < 0.1) addItem("Conserve", 1);
            addMessage("Vous fouillez les débris échoués.", 'system');
            addXP('cueillette', 5);
        },
        onFailure: () => {
            addMessage("Vous vous êtes coupé sur un débris et n'avez rien trouvé.", 'bad');
            addStatus("blesse_leger");
        }
    });
}

function handlePlagePecher() {
    // Cette fonction utilise déjà le mini-jeu de pêche
    if (!gameState.crafts.Lance_bois && !gameState.crafts.Lance_pierre) {
        addMessage("Impossible de pêcher sans lance.", 'bad');
        return;
    }
    addMessage("Vous lancez votre ligne...", 'system');
    startFishingMinigame(3); // Coût en temps: 3h
}

function handlePlageEau() {
    // Action simple, pas de mini-jeu
    if (gameState.meteo === "Pluvieux") {
        addMessage("Vous collectez l'eau de pluie.", 'good');
        addItem("Eau_potable", 2);
    } else {
        addMessage("Pas de pluie. Vous trouvez une flaque d'eau saumâtre.", 'system');
        addItem("Eau_sale", 2);
    }
    passerTemps(1);
}

// --- Actions de la Forêt Profonde ---
function handleForetBoisDur() {
    if (!gameState.crafts.Hache_pierre && !gameState.crafts.Hache_metal) {
        addMessage("Impossible de couper du bois dur sans hache.", 'bad');
        return;
    }
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = 3;
    startGatheringMinigame({
        timeCost: cost,
        title: "Couper du Bois Dur",
        difficulty: 'medium',
        onSuccess: () => {
            let bois = 1 + Math.floor(Math.random() * 2) + Math.floor(gameState.skills.cueillette.level / 2);
            if (gameState.crafts.Hache_metal) bois *= 2;
            addItem("Bois_dur", bois);
            addMessage(`Vous abattez un arbre solide. (+${bois} Bois dur)`, 'good');
            addXP('cueillette', 4);
        },
        onFailure: () => {
            addMessage("Vous glissez et la hache vous blesse la jambe !", 'bad');
            addStatus("blesse_leger");
        }
    });
}

function handleForetChasser() {
    if (!gameState.crafts.Lance_bois && !gameState.crafts.Lance_pierre) {
        addMessage("Impossible de chasser sans lance.", 'bad');
        return;
    }
    // MODIFIÉ: Lance le mini-jeu de chasse (QTE)
    let cost = 4;
    startHuntingMinigame({
        timeCost: cost,
        title: "Pister un animal",
        onSuccess: () => {
            addMessage("Vous avez pisté et tué un petit cerf.", 'good');
            addItem("Viande_crue_grande", 1);
            if (gameState.crafts.Couteau_silex || gameState.crafts.Couteau_metal) {
                addItem("Cuir_sec", 1);
            }
            addXP('chasse', 15);
        },
        onFailure: () => {
            addMessage("L'animal s'est échappé...", 'bad');
            if (Math.random() < 0.15) { // Événement "Loup"
                handleEventLoup();
            }
        }
    });
}

function handleForetChampignon() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = G_COUT_ACTION_BASE;
    startGatheringMinigame({
        timeCost: cost,
        title: "Cueillir Champignons",
        difficulty: 'easy',
        onSuccess: () => {
            if (Math.random() < 0.5) addItem("Champignon_brun", 1);
            if (Math.random() < 0.2) addItem("Champignon_violet", 1);
            addMessage("Vous ramassez des champignons... à vos risques et périls.", 'system');
            addXP('cueillette', 2);
        },
        onFailure: () => {
            addMessage("Vous avez écrasé les champignons.", 'bad');
        }
    });
}

// --- Actions de l'Épave ---
function handleEpaveFouiller() {
    // MODIFIÉ: Lance le mini-jeu de cueillette (DANGEREUX)
    let cost = 4;
    startGatheringMinigame({
        timeCost: cost,
        title: "Fouiller l'Épave",
        difficulty: 'hard', // Zone de danger plus grande
        onSuccess: () => {
            addItem("Morceau_metal", 1 + Math.floor(Math.random() * 3));
            if (Math.random() < 0.3) addItem("Tissu", 2);
            if (Math.random() < 0.1) addItem("Conserve", 1);
            addMessage("Fouiller l'épave est dangereux mais payant.", 'good');
            addXP('cueillette', 5);
        },
        onFailure: () => {
            addMessage("Un morceau de tôle s'effondre ! Vous êtes gravement blessé !", 'bad');
            changeStat("sante", -30);
            addStatus("blesse_grave");
        }
    });
}

function handleReparerRadio() {
    const req = { "Morceau_metal": 10, "Corde": 2, "Couteau_metal": 1 };
    
    if (checkRequirements(req)) {
        addMessage("Avec vos outils et votre savoir, vous parvenez à réparer la radio...", 'good');
        handleWinGame("Le signal est faible, mais vous entendez une réponse ! LES SECOURS SONT EN ROUTE !");
    } else {
        addMessage("Vous regardez la radio. Il vous manque des pièces...", 'bad');
        addMessage("Requis: 10x Métal, 2x Corde, 1x Couteau en Métal", 'system');
    }
    passerTemps(6);
}

// --- Actions du Marais ---
function handleMaraisFibre() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = 3;
    startGatheringMinigame({
        timeCost: cost,
        title: "Collecter des Fibres",
        difficulty: 'easy',
        onSuccess: () => {
            addItem("Fibre_vegetale", 5 + Math.floor(gameState.skills.cueillette.level));
            addItem("Liane", 1 + Math.floor(gameState.skills.cueillette.level / 2));
            addMessage("Le marais regorge de plantes fibreuses.", 'good');
        },
        onFailure: () => {
            addMessage("Vous avez glissé dans la boue.", 'bad');
            if (Math.random() < 0.2) {
                addMessage("...et vous vous sentez mal.", 'bad');
                addStatus("malade");
            }
        }
    });
}

function handleMaraisHerbes() {
    // MODIFIÉ: Lance le mini-jeu de cueillette
    let cost = 3;
    startGatheringMinigame({
        timeCost: cost,
        title: "Chercher Herbes Rares",
        difficulty: 'medium',
        onSuccess: () => {
            if (Math.random() < 0.3) {
                addItem("Herbes_medicinales", 2);
                addMessage("Vous trouvez des herbes médicinales.", 'good');
            } else {
                addMessage("Rien que de la boue.", 'system');
            }
            addXP('cueillette', 2);
        },
        onFailure: () => {
            addMessage("Rien trouvé.", 'bad');
        }
    });
}
/* ========================================================================
    FIN DE : "actions.js"
======================================================================== */


/* ========================================================================
    DÉBUT DE : "ui.js" (Moteur de rendu)
======================================================================== */
// --- Constantes de Rendu ---
const C_WIDTH = 1280;
const C_HEIGHT = 720;
const COLOR_BG = 'rgba(12, 12, 12, 0.50)';
const COLOR_PANEL = 'rgba(26, 26, 26, 0.50)';
const COLOR_BORDER = '#555';
const COLOR_TEXT = '#eee';
const COLOR_TEXT_DIM = '#aaa';
const COLOR_TEXT_GOOD = '#8f8';
const COLOR_TEXT_BAD = '#f44';
const COLOR_TEXT_SYS = '#f90';

const FONT_LG = '28px Arial';
const FONT_MD = '20px Arial';
const FONT_SM = '16px Arial';

// --- Panneaux (Layout) ---
const PANEL_STATS = { x: 20, y: 20, w: 380, h: 680 };
const PANEL_MAIN = { x: 420, y: 20, w: 840, h: 480 };
const PANEL_LOG = { x: 420, y: 520, w: 840, h: 180 };

/**
 * Fonction principale de rendu.
 */
function renderGame(ctx, gameState, assets) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);

    // Dessiner l'image de fond
    if ((gameState.currentState === 'gameplay' || 
         gameState.currentState === 'inventory' || 
         gameState.currentState === 'crafting' ||
         gameState.currentState === 'minigame_fishing' || // MODIFIÉ
         gameState.currentState === 'minigame_gathering' || // MODIFIÉ
         gameState.currentState === 'minigame_hunting') && assets.grotte_bg) { // MODIFIÉ
        ctx.drawImage(assets.grotte_bg, 0, 0, C_WIDTH, C_HEIGHT);
    }

    // Dessine l'état actuel
    switch(gameState.currentState) {
        case 'loading': renderStateLoading(ctx, gameState); break;
        case 'menu': renderStateMenu(ctx, gameState); break;
        case 'gameplay': renderStateGameplay(ctx, gameState); break;
        case 'inventory': renderStateInventory(ctx, gameState); break;
        case 'crafting': renderStateCrafting(ctx, gameState); break;
        
        // NOUVEAUX ÉTATS
        case 'minigame_fishing': renderStateMiniGameFishing(ctx, gameState); break;
        case 'minigame_gathering': renderStateMiniGameGathering(ctx, gameState); break;
        case 'minigame_hunting': renderStateMiniGameHunting(ctx, gameState); break;

        case 'gameover': renderStateGameOver(ctx, gameState, false); break;
        case 'win': renderStateGameOver(ctx, gameState, true); break;
        default:
            ctx.fillStyle = 'red';
            ctx.fillText("ERREUR: État de jeu inconnu: " + gameState.currentState, 100, 100);
    }
}

// --- FONCTIONS DE DESSIN POUR CHAQUE ÉTAT ---
function renderStateLoading(ctx, gameState) {
    drawText(ctx, "Chargement...", C_WIDTH / 2, C_HEIGHT / 2, FONT_LG, COLOR_TEXT, 'center');
}

function renderStateMenu(ctx, gameState) {
    drawText(ctx, "GROTTE : L'ÉCHOUÉ", C_WIDTH / 2, C_HEIGHT / 3, '50px Arial', COLOR_TEXT, 'center');
    let btnStart = { x: C_WIDTH/2 - 150, y: C_HEIGHT/2, w: 300, h: 80, id: 'start_game', action: () => changeState('gameplay') };
    drawButton(ctx, "Commencer", btnStart.x, btnStart.y, btnStart.w, btnStart.h);
    gameState.ui.buttons = [btnStart];
}

function renderStateGameplay(ctx, gameState) {
    gameState.ui.buttons = [];
    drawPanel(ctx, PANEL_STATS);
    drawPanel(ctx, PANEL_MAIN);
    drawPanel(ctx, PANEL_LOG);
    renderUI_Stats(ctx, gameState);
    renderUI_Main(ctx, gameState);
    renderUI_Log(ctx, gameState);
}

function renderStateInventory(ctx, gameState) {
    renderStateGameplay(ctx, gameState);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    const p = { x: C_WIDTH / 2 - 400, y: 100, w: 800, h: 520 };
    drawPanel(ctx, p, "Inventaire");
    let btnClose = { x: p.x + p.w - 180, y: p.y + p.h - 70, w: 160, h: 50, id: 'close_inv', action: () => changeState('gameplay') };
    drawButton(ctx, "Fermer", btnClose.x, btnClose.y, btnClose.w, btnClose.h);
    gameState.ui.buttons = [btnClose];
    let y = p.y + 80;
    for (const itemID in gameState.inventaire) {
        const count = gameState.inventaire[itemID];
        const item = DB_ITEMS[itemID];
        if (item) {
            drawText(ctx, `${item.nom} (x${count})`, p.x + 20, y, FONT_MD, COLOR_TEXT);
            drawText(ctx, item.desc, p.x + 300, y, FONT_SM, COLOR_TEXT_DIM);
            y += 30;
        }
    }
}

function renderStateCrafting(ctx, gameState) {
    renderStateGameplay(ctx, gameState);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    const p = { x: C_WIDTH / 2 - 450, y: 80, w: 900, h: 560 };
    drawPanel(ctx, p, "Artisanat");
    let btnClose = { x: p.x + p.w - 180, y: p.y + p.h - 70, w: 160, h: 50, id: 'close_craft', action: () => changeState('gameplay') };
    drawButton(ctx, "Fermer", btnClose.x, btnClose.y, btnClose.w, btnClose.h);
    gameState.ui.buttons = [btnClose];
    let y = p.y + 80;
    for (const recipeID in DB_RECIPES) {
        const recipe = DB_RECIPES[recipeID];
        if (recipe.flag && gameState.crafts[recipe.flag]) continue;
        const canCraft = checkRequirements(recipe.req);
        const color = canCraft ? COLOR_TEXT : COLOR_TEXT_DIM;
        drawText(ctx, recipe.nom, p.x + 20, y, FONT_MD, color);
        let reqX = p.x + 300;
        for (const itemID in recipe.req) {
            let reqCount = recipe.req[itemID];
            let hasCount = 0;
            let reqColor = COLOR_TEXT_BAD;
            if (DB_RECIPES[itemID]) {
                hasCount = gameState.crafts[itemID] ? 1 : 0;
                reqColor = (hasCount >= reqCount) ? COLOR_TEXT_GOOD : COLOR_TEXT_BAD;
                drawText(ctx, `[${DB_RECIPES[itemID].nom}]`, reqX, y, FONT_SM, reqColor);
            } else {
                hasCount = getItemCount(itemID);
                reqColor = (hasCount >= reqCount) ? COLOR_TEXT_GOOD : COLOR_TEXT_BAD;
                drawText(ctx, `${DB_ITEMS[itemID].nom} (${hasCount}/${reqCount})`, reqX, y, FONT_SM, reqColor);
            }
            reqX += 150;
        }
        if (canCraft) {
            let btn = { x: p.x + p.w - 180, y: y - 25, w: 160, h: 30, id: `craft_${recipeID}`, action: () => handleCraft(recipeID) };
            drawButton(ctx, "Fabriquer", btn.x, btn.y, btn.w, btn.h, "small");
            gameState.ui.buttons.push(btn);
        }
        y += 40;
    }
}

function renderStateGameOver(ctx, gameState, isWin) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    const title = isWin ? "VICTOIRE !" : "GAME OVER";
    const color = isWin ? COLOR_TEXT_GOOD : COLOR_TEXT_BAD;
    drawText(ctx, title, C_WIDTH / 2, C_HEIGHT / 3, '70px Arial', color, 'center');
    drawText(ctx, gameState.gameOverMessage, C_WIDTH / 2, C_HEIGHT / 2, FONT_LG, COLOR_TEXT, 'center');
    let btnRestart = { x: C_WIDTH/2 - 150, y: C_HEIGHT/2 + 100, w: 300, h: 80, id: 'restart_game', action: () => window.location.reload() };
    drawButton(ctx, "Rejouer", btnRestart.x, btnRestart.y, btnRestart.w, btnRestart.h);
    gameState.ui.buttons = [btnRestart];
}


// --- Composants d'UI ---
function renderUI_Stats(ctx, gameState) {
    let x = PANEL_STATS.x + 20;
    let y = PANEL_STATS.y + 20;
    drawText(ctx, `Jour: ${gameState.jour} | ${String(gameState.heure).padStart(2, '0')}:00`, x, y, FONT_MD, COLOR_TEXT);
    y += 30;
    drawText(ctx, `Météo: ${gameState.meteo}`, x, y, FONT_MD, COLOR_TEXT);
    y += 50;
    renderBar(ctx, x, y, "Santé", gameState.stats.sante, COLOR_TEXT_BAD); y += 45;
    renderBar(ctx, x, y, "Nourriture", gameState.stats.nourriture, COLOR_TEXT_GOOD); y += 45;
    renderBar(ctx, x, y, "Eau", gameState.stats.eau, '#88f'); y += 45;
    renderBar(ctx, x, y, "Moral", gameState.stats.moral, '#ff8'); y += 60;
    drawText(ctx, "Conditions:", x, y, FONT_MD, COLOR_TEXT); y += 30;
    if (gameState.playerStatus.length === 0) {
        drawText(ctx, "En pleine forme", x + 10, y, FONT_SM, COLOR_TEXT_GOOD); y += 20;
    } else {
        gameState.playerStatus.forEach(status => {
            drawText(ctx, `${status.nom} (${status.duree}h)`, x + 10, y, FONT_SM, COLOR_TEXT_BAD); y += 20;
        });
    }
    y += 20;
    drawText(ctx, "Compétences:", x, y, FONT_MD, COLOR_TEXT); y += 30;
    renderSkill(ctx, x + 10, y, "Cueillette", gameState.skills.cueillette); y += 20;
    renderSkill(ctx, x + 10, y, "Chasse", gameState.skills.chasse); y += 20;
    renderSkill(ctx, x + 10, y, "Artisanat", gameState.skills.artisanat); y += 20;
}

function renderUI_Main(ctx, gameState) {
    let x = PANEL_MAIN.x + 20;
    let y = PANEL_MAIN.y + 20;
    const loc = DB_LOCATIONS[gameState.currentLocation];
    drawText(ctx, loc.nom, x, y, FONT_LG, COLOR_TEXT); y += 30;
    drawText(ctx, loc.desc, x, y, FONT_SM, COLOR_TEXT_DIM); y += 50;
    let btnX = x;
    let btnY = y;
    loc.actions.forEach(action => {
        let btn = {
            x: btnX, y: btnY, w: 380, h: 50,
            id: action.id,
            action: typeof action.action === 'string' ? window[action.action] : action.action
        };
        let label = `${action.texte} (${action.coutHeure}h)`;
        if (action.coutHeure === 0) label = action.texte;
        drawButton(ctx, label, btn.x, btn.y, btn.w, btn.h);
        gameState.ui.buttons.push(btn);
        btnY += 60;
        if (btnY > PANEL_MAIN.y + PANEL_MAIN.h - 60) {
            btnY = y;
            btnX += 400;
        }
    });
}

function renderUI_Log(ctx, gameState) {
    let x = PANEL_LOG.x + 20;
    let y = PANEL_LOG.y + 30;
    drawText(ctx, "Journal", x, y, FONT_MD, COLOR_TEXT);
    y += 25;
    let logHeight = 22;
    for (let i = 0; i < gameState.log.length && i < 5; i++) {
        const entry = gameState.log[i];
        let color = COLOR_TEXT_DIM;
        if (entry.type === 'good') color = COLOR_TEXT_GOOD;
        if (entry.type === 'bad') color = COLOR_TEXT_BAD;
        if (entry.type === 'system') color = COLOR_TEXT_SYS;
        drawText(ctx, entry.message, x, y, FONT_SM, color);
        y += logHeight;
    }
}


// --- Fonctions Utilitaires de Dessin ---
function drawPanel(ctx, p, title = null) {
    ctx.fillStyle = COLOR_PANEL;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.strokeStyle = COLOR_BORDER;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    if (title) {
        drawText(ctx, title, p.x + p.w / 2, p.y + 30, FONT_LG, COLOR_TEXT, 'center');
    }
}
function renderBar(ctx, x, y, label, stat, color) {
    const barWidth = 240;
    const barHeight = 25;
    const percent = Math.max(0, stat.val) / stat.max;
    drawText(ctx, label, x, y + barHeight / 2 + 7, FONT_MD, COLOR_TEXT);
    ctx.fillStyle = '#333';
    ctx.fillRect(x + 120, y, barWidth, barHeight);
    ctx.fillStyle = color;
    ctx.fillRect(x + 120, y, barWidth * percent, barHeight);
    drawText(ctx, `${stat.val} / ${stat.max}`, x + 120 + 10, y + barHeight / 2 + 7, FONT_SM, 'black');
}
function renderSkill(ctx, x, y, label, skill) {
    drawText(ctx, `${label} (Lvl ${skill.level})`, x, y, FONT_SM, COLOR_TEXT);
}
function drawButton(ctx, label, x, y, w, h, size = 'normal') {
    let font = (size === 'small') ? FONT_SM : FONT_MD;
    ctx.fillStyle = '#555';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLOR_BORDER;
    ctx.strokeRect(x, y, w, h);
    drawText(ctx, label, x + w / 2, y + h / 2 + 7, font, COLOR_TEXT, 'center');
}
function drawText(ctx, text, x, y, font, color, align = 'left') {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
}
/* ========================================================================
    FIN DE : "ui.js"
======================================================================== */


/* ========================================================================
    DÉBUT DE : "Moteur" (script.js) - Logique principale
======================================================================== */
/**
 * Fonction d'Initialisation
 */
function init() {
    canvas.addEventListener('click', handleInput);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // --- Chargement des Assets ---
    assets.grotte_bg = new Image();
    assets.grotte_bg.src = 'grotte.jpg';
    assets.grotte_bg.onload = () => {
        addMessage("Vous vous réveillez sur une plage... la tête vous tourne.", "system");
        addMessage("Une grotte sombre mais sèche se trouve à proximité.", "system");
        changeState('menu');
    };
    assets.grotte_bg.onerror = () => {
        console.error("ERREUR: Impossible de charger 'grotte.jpg'.");
        addMessage("Erreur: 'grotte.jpg' non trouvée. On continue sans...", "bad");
        changeState('menu');
    };
    
    // Démarrer la boucle de jeu
    gameState.lastUpdate = performance.now();
    gameLoop(gameState.lastUpdate);
}

/**
 * La Boucle de Jeu (Game Loop)
 */
function gameLoop(timestamp) {
    const deltaTime = (timestamp - gameState.lastUpdate) / 1000;
    gameState.lastUpdate = timestamp;
    update(deltaTime);
    render();
    requestAnimationFrame(gameLoop);
}

/**
 * Mettre à jour la logique du jeu (indépendant du framerate)
 */
function update(deltaTime) {
    // Gère la logique en temps réel des mini-jeux
    switch (gameState.currentState) {
        case 'minigame_fishing':
            updateMiniGameFishing(deltaTime);
            break;
        case 'minigame_gathering':
            updateMiniGameGathering(deltaTime);
            break;
        case 'minigame_hunting':
            updateMiniGameHunting(deltaTime);
            break;
    }
    // Vider l'input de clic pour qu'il ne soit traité qu'une fois
    gameState.input.click = null;
}

/**
 * Dessiner l'état actuel du jeu
 */
function render() {
    renderGame(ctx, gameState, assets);
}

/**
 * Gère les clics du joueur sur le canvas
 */
function handleInput(event) {
    if (gameState.gameOver) return;
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    const mouseX = (event.clientX - rect.left) * scaleX;
    const mouseY = (event.clientY - rect.top) * scaleY;

    // Stocker le clic pour la fonction update()
    gameState.input.click = { x: mouseX, y: mouseY };

    // Gérer les clics sur les boutons de l'UI (qui sont "statiques")
    for (let i = gameState.ui.buttons.length - 1; i >= 0; i--) {
        const btn = gameState.ui.buttons[i];
        if (mouseX > btn.x && mouseX < (btn.x + btn.w) &&
            mouseY > btn.y && mouseY < (btn.y + btn.h)) {
            
            if (btn.action) {
                btn.action();
            }
            return;
        }
    }
}

/**
 * Gère les inputs clavier
 */
function handleKeyDown(e) {
    if (e.code === 'Space') {
        gameState.input.spacePressed = true;
        // Empêche la page de défiler
        if (gameState.currentState === 'minigame_fishing' || gameState.currentState === 'minigame_gathering') {
            e.preventDefault();
            // Gérer le clic "Espace" pour le mini-jeu de cueillette
            if (gameState.currentState === 'minigame_gathering') {
                checkGatheringHit();
            }
        }
    }
}

function handleKeyUp(e) {
    if (e.code === 'Space') {
        gameState.input.spacePressed = false;
    }
}

/**
 * Change l'état du jeu (ex: 'menu' -> 'gameplay')
 */
function changeState(newState) {
    gameState.currentState = newState;
    gameState.ui.buttons = []; // Vider les boutons à chaque changement d'état
    // Réinitialiser les inputs
    gameState.input.spacePressed = false;
    gameState.input.click = null;
}

/**
 * Fait avancer le temps de X heures. C'EST LE MOTEUR DE LOGIQUE.
 */
function passerTemps(heures) {
    if (gameState.gameOver) return;
    let heuresPassees = 0;
    while (heuresPassees < heures) {
        gameState.heure++;
        if (gameState.heure === 20) {
            addMessage("La nuit tombe.", "system");
            if (gameState.currentLocation !== "grotte" && !gameState.crafts.Feu_camp) {
                changeStat("moral", -5);
                addMessage("Vous frissonnez dans le noir.", "bad");
            }
        }
        changeStat("nourriture", -0.5);
        changeStat("eau", -1);
        updatePlayerStatusEffects();
        verifierEtatJoueur();
        if (gameState.gameOver) return;
        if (gameState.heure === 24) {
            passerJourSuivant();
        }
        heuresPassees++;
    }
}

/**
 * Gère la transition vers un nouveau jour.
 */
function passerJourSuivant() {
    gameState.jour++;
    gameState.heure = 0;
    addMessage(`Jour ${gameState.jour}`, "system");
    updateMeteo();
    if (gameState.crafts.Feu_camp) {
        if (getItemCount("Bois_tendre") >= 2) {
            removeItem("Bois_tendre", 2);
            addMessage("Le feu a tenu toute la nuit.", "good");
        } else {
            delete gameState.crafts.Feu_camp;
            addMessage("Faute de bois, le feu s'est éteint.", "bad");
        }
    }
}

/**
 * Vérifie la santé, faim, soif et applique les dégâts.
 */
function verifierEtatJoueur() {
    if (gameState.gameOver) return;
    const { stats } = gameState;
    if (stats.nourriture.val <= 0) {
        addMessage("Vous mourrez de faim.", "bad");
        changeStat("sante", -1);
    }
    if (stats.eau.val <= 0) {
        addMessage("Vous mourrez de soif.", "bad");
        changeStat("sante", -2);
    }
    if (stats.moral.val <= 0) {
        addMessage("Vous perdez tout espoir.", "bad");
    }
    if (stats.sante.val <= 0) {
        handleGameOver("Vous avez succombé à vos blessures et à la faim.");
    }
}

/**
 * Change la météo aléatoirement.
 */
function updateMeteo() {
    const rand = Math.random();
    if (rand < 0.6) gameState.meteo = "Dégagé";
    else if (rand < 0.9) gameState.meteo = "Pluvieux";
    else gameState.meteo = "Froid";
    addMessage(`Le temps est ${gameState.meteo}.`, "system");
    if (gameState.meteo === "Froid" && !gameState.crafts.Abri_feuilles && !gameState.crafts.Feu_camp) {
        addMessage("Le vent glacial vous transperce !", "bad");
        addStatus("froid");
    }
}

/**
 * Change la localisation actuelle du joueur.
 */
function changeLocation(locationId) {
    if (DB_LOCATIONS[locationId]) {
        const loc = DB_LOCATIONS[gameState.currentLocation];
        const action = loc.actions.find(a => a.action.toString().includes(locationId));
        const cost = action ? action.coutHeure : 1;
        gameState.currentLocation = locationId;
        addMessage(`Vous arrivez à : ${DB_LOCATIONS[locationId].nom}`, "system");
        passerTemps(cost);
    }
}

/**
 * Ajoute un message au journal de log.
 */
function addMessage(message, type = "") {
    const logEntry = {
        message: `[J${gameState.jour} H${gameState.heure}] ${message}`,
        type: type
    };
    gameState.log.unshift(logEntry);
    if (gameState.log.length > 50) gameState.log.pop();
}

/**
 * Gère la fabrication d'un objet.
 */
function handleCraft(recipeID) {
    const recipe = DB_RECIPES[recipeID];
    if (!recipe) return;
    if (!checkRequirements(recipe.req)) {
        addMessage("Il vous manque des matériaux.", "bad");
        return;
    }
    for (const item in recipe.req) {
        if (!DB_RECIPES[item]) {
            removeItem(item, recipe.req[item]);
        }
    }
    if (recipe.flag) {
        gameState.crafts[recipe.flag] = true;
        addMessage(`Vous avez fabriqué : ${recipe.nom} !`, 'good');
    }
    if (recipe.item) {
        addItem(recipe.item, recipe.amount);
    }
    if (recipe.skill) {
        addXP(recipe.skill, recipe.xp);
    }
    changeState('crafting'); // Rafraîchit la fenêtre de craft
}

/**
 * Gère un événement spécial (ex: attaque de loup).
 */
function handleEventLoup() {
    addMessage("Un loup affamé sort des buissons et vous attaque !", 'bad');
    let reussiteFuite = 0.5 + (gameState.skills.survie.level * 0.05);
    if (gameState.crafts.Lance_pierre && Math.random() < 0.5) {
        addMessage("Vous empalez le loup avec votre lance ! Il s'enfuit en hurlant.", 'good');
        addItem("Viande_crue_grande", 1);
    } else if (Math.random() < reussiteFuite) {
        addMessage("Vous parvenez à grimper à un arbre et à lui échapper.", 'system');
    } else {
        addMessage("Le loup vous mord sauvagement avant de disparaître.", 'bad');
        changeStat("sante", -30);
        addStatus("blesse_grave");
    }
}

/**
 * Gère la fin de partie (Défaite).
 */
function handleGameOver(message) {
    if (gameState.gameOver) return;
    gameState.gameOver = true;
    gameState.gameOverMessage = message;
    changeState('gameover');
}

/**
 * Gère la fin de partie (Victoire).
 */
function handleWinGame(message) {
    if (gameState.gameOver) return;
    gameState.gameOver = true;
    gameState.gameOverMessage = message;
    changeState('win');
}

/* ========================================================================
    DÉBUT DE : "Moteur" (script.js) - Mini-Jeux
======================================================================== */

// --- 1. Mini-Jeu de Pêche ---

function startFishingMinigame(timeCost) {
    let mg = gameState.minigame;
    mg.active = true;
    mg.success = 20;
    mg.fishPos = 0.5;
    mg.fishSpeed = (Math.random() * 0.4) + 0.2;
    mg.playerBarPos = 0.5;
    mg.playerBarSpeed = 0;
    mg.timer = 10;
    mg.timeCost = timeCost;
    changeState('minigame_fishing');
}

function updateMiniGameFishing(deltaTime) {
    let mg = gameState.minigame;
    if (!mg.active) return;
    mg.timer -= deltaTime;
    const gravity = 0.9;
    const lift = -1.2;
    if (gameState.input.spacePressed) {
        mg.playerBarSpeed += lift * deltaTime;
    } else {
        mg.playerBarSpeed += gravity * deltaTime;
    }
    mg.playerBarSpeed *= 0.95; 
    mg.playerBarPos += mg.playerBarSpeed;
    if (mg.playerBarPos < 0) { mg.playerBarPos = 0; mg.playerBarSpeed = 0; }
    if (mg.playerBarPos > 1) { mg.playerBarPos = 1; mg.playerBarSpeed = 0; }
    mg.fishPos += mg.fishSpeed * deltaTime;
    if (mg.fishPos > 1 || mg.fishPos < 0) {
        mg.fishSpeed *= -1;
        mg.fishPos = Math.max(0, Math.min(1, mg.fishPos));
    }
    const playerBarHeight = 0.25;
    const fishHeight = 0.1;
    let playerMin = mg.playerBarPos - (playerBarHeight / 2);
    let playerMax = mg.playerBarPos + (playerBarHeight / 2);
    let fishMin = mg.fishPos - (fishHeight / 2);
    let fishMax = mg.fishPos + (fishHeight / 2);
    if (playerMin < fishMax && playerMax > fishMin) {
        mg.success += 15 * deltaTime;
    } else {
        mg.success -= 10 * deltaTime;
    }
    mg.success = Math.max(0, Math.min(100, mg.success));
    if (mg.success >= 100) {
        endFishingMinigame(true);
    } else if (mg.timer <= 0) {
        endFishingMinigame(false);
    }
}

function endFishingMinigame(didWin) {
    gameState.minigame.active = false;
    if (didWin) {
        addMessage("Vous avez attrapé un poisson !", 'good');
        addItem("Poisson_cru", 1);
        addXP('chasse', 5);
    } else {
        addMessage("Le poisson s'est échappé...", 'bad');
    }
    changeState('gameplay');
    passerTemps(gameState.minigame.timeCost);
}

function renderStateMiniGameFishing(ctx, gameState) {
    let mg = gameState.minigame;
    renderStateGameplay(ctx, gameState);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    const bar = { x: C_WIDTH / 2 - 25, y: C_HEIGHT * 0.1, w: 50, h: C_HEIGHT * 0.8 };
    ctx.fillStyle = 'rgba(100, 100, 100, 0.5)';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    const playerBarHeight = bar.h * 0.25;
    const playerY = bar.y + (mg.playerBarPos * bar.h) - (playerBarHeight / 2);
    ctx.fillStyle = 'rgba(100, 255, 100, 0.7)';
    ctx.fillRect(bar.x, playerY, bar.w, playerBarHeight);
    const fishHeight = bar.h * 0.1;
    const fishY = bar.y + (mg.fishPos * bar.h) - (fishHeight / 2);
    ctx.fillStyle = 'rgba(255, 255, 100, 1)';
    ctx.fillRect(bar.x, fishY, bar.w, fishHeight);
    const successBar = { x: bar.x + 80, y: bar.y, w: 30, h: bar.h };
    ctx.fillStyle = '#333';
    ctx.fillRect(successBar.x, successBar.y, successBar.w, successBar.h);
    ctx.fillStyle = '#8f8';
    let successFill = successBar.h * (mg.success / 100);
    ctx.fillRect(successBar.x, successBar.y + (successBar.h - successFill), successBar.w, successFill);
    drawText(ctx, `Temps: ${Math.ceil(mg.timer)}`, bar.x, bar.y - 20, FONT_LG, COLOR_TEXT, 'center');
    drawText(ctx, "MAINTENIR [ESPACE]", bar.x, bar.y + bar.h + 30, FONT_MD, COLOR_TEXT, 'center');
}

// --- 2. Mini-Jeu de Cueillette (Timing) ---

function startGatheringMinigame(config) {
    let mg = gameState.minigame;
    mg.active = true;
    mg.timeCost = config.timeCost;
    mg.onSuccess = config.onSuccess;
    mg.onFailure = config.onFailure;
    mg.title = config.title;
    
    mg.timingBarPos = 0;
    mg.timingBarSpeed = 0.5 + (Math.random() * 0.5); // Vitesse aléatoire
    
    // Config de difficulté
    if(config.difficulty === 'easy') {
        mg.timingBarSweetSpot = { start: 0.6, end: 0.9 };
        mg.timingBarDangerZone = { start: 0.95, end: 1.0 };
    } else if (config.difficulty === 'medium') {
        mg.timingBarSweetSpot = { start: 0.7, end: 0.85 };
        mg.timingBarDangerZone = { start: 0.9, end: 1.0 };
        mg.timingBarSpeed *= 1.2;
    } else if (config.difficulty === 'hard') {
        mg.timingBarSweetSpot = { start: 0.75, end: 0.8 };
        mg.timingBarDangerZone = { start: 0.85, end: 1.0 };
        mg.timingBarSpeed *= 1.5;
    }
    
    changeState('minigame_gathering');
}

function updateMiniGameGathering(deltaTime) {
    let mg = gameState.minigame;
    if (!mg.active) return;
    
    mg.timingBarPos += mg.timingBarSpeed * deltaTime;
    // La barre fait des allers-retours
    if (mg.timingBarPos > 1 || mg.timingBarPos < 0) {
        mg.timingBarSpeed *= -1;
        mg.timingBarPos = Math.max(0, Math.min(1, mg.timingBarPos));
    }
}

function checkGatheringHit() {
    let mg = gameState.minigame;
    if (!mg.active) return;
    
    const pos = mg.timingBarPos;
    const sweet = mg.timingBarSweetSpot;
    const danger = mg.timingBarDangerZone;

    if (pos >= sweet.start && pos <= sweet.end) {
        // Succès !
        endGatheringMinigame(true);
    } else if (pos >= danger.start && pos <= danger.end) {
        // Échec Critique !
        addMessage("CRAC ! Vous avez fait une erreur critique.", 'bad');
        endGatheringMinigame(false);
    } else {
        // Échec simple
        addMessage("Raté... Vous n'avez rien eu.", 'bad');
        endGatheringMinigame(false);
    }
}

function endGatheringMinigame(didWin) {
    gameState.minigame.active = false;
    if (didWin) {
        gameState.minigame.onSuccess();
    } else {
        gameState.minigame.onFailure();
    }
    changeState('gameplay');
    passerTemps(gameState.minigame.timeCost);
}

function renderStateMiniGameGathering(ctx, gameState) {
    let mg = gameState.minigame;
    
    renderStateGameplay(ctx, gameState);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    
    drawText(ctx, mg.title, C_WIDTH / 2, C_HEIGHT / 2 - 100, FONT_LG, COLOR_TEXT, 'center');
    drawText(ctx, "Appuyez sur [ESPACE] dans la zone verte", C_WIDTH / 2, C_HEIGHT / 2 + 100, FONT_MD, COLOR_TEXT_DIM, 'center');

    const bar = { x: C_WIDTH / 2 - 300, y: C_HEIGHT / 2, w: 600, h: 50 };
    
    // Fond
    ctx.fillStyle = '#333';
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    
    // Zone Rouge (Échec Critique)
    ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
    ctx.fillRect(bar.x + bar.w * mg.timingBarDangerZone.start, bar.y, bar.w * (mg.timingBarDangerZone.end - mg.timingBarDangerZone.start), bar.h);

    // Zone Jaune (Succès Partiel - pour l'exemple, mais on ne l'utilise pas)
    // ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
    // ...

    // Zone Verte (Succès)
    ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
    ctx.fillRect(bar.x + bar.w * mg.timingBarSweetSpot.start, bar.y, bar.w * (mg.timingBarSweetSpot.end - mg.timingBarSweetSpot.start), bar.h);
    
    // Curseur
    const cursorX = bar.x + bar.w * mg.timingBarPos;
    ctx.fillStyle = '#fff';
    ctx.fillRect(cursorX - 2, bar.y - 10, 4, bar.h + 20);
}

// --- 3. Mini-Jeu de Chasse (QTE) ---

function startHuntingMinigame(config) {
    let mg = gameState.minigame;
    mg.active = true;
    mg.timeCost = config.timeCost;
    mg.onSuccess = config.onSuccess;
    mg.onFailure = config.onFailure;
    mg.title = config.title;
    
    // Créer une cible aléatoire
    const radius = 50 + (gameState.skills.chasse.level * 2); // Cible plus grosse si skill élevé
    mg.qteTarget = {
        x: Math.random() * (C_WIDTH - 200) + 100,
        y: Math.random() * (C_HEIGHT - 200) + 100,
        radius: radius,
        timerMax: 2.0, // 2 secondes pour cliquer
        timerCurrent: 2.0
    };
    
    changeState('minigame_hunting');
}

function updateMiniGameHunting(deltaTime) {
    let mg = gameState.minigame;
    if (!mg.active || !mg.qteTarget) return;

    mg.qteTarget.timerCurrent -= deltaTime;
    
    // Le joueur a-t-il cliqué ?
    if (gameState.input.click) {
        const click = gameState.input.click;
        const target = mg.qteTarget;
        
        // Calcul de distance (Pythagore)
        const dx = click.x - target.x;
        const dy = click.y - target.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= target.radius) {
            // Touché !
            endHuntingMinigame(true);
        } else {
            // Raté !
            endHuntingMinigame(false);
        }
    }
    
    // Temps écoulé
    if (mg.qteTarget.timerCurrent <= 0) {
        endHuntingMinigame(false);
    }
}

function endHuntingMinigame(didWin) {
    gameState.minigame.active = false;
    gameState.minigame.qteTarget = null;
    
    if (didWin) {
        gameState.minigame.onSuccess();
    } else {
        gameState.minigame.onFailure();
    }
    changeState('gameplay');
    passerTemps(gameState.minigame.timeCost);
}

function renderStateMiniGameHunting(ctx, gameState) {
    let mg = gameState.minigame;
    
    renderStateGameplay(ctx, gameState);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // Léger voile
    ctx.fillRect(0, 0, C_WIDTH, C_HEIGHT);
    
    drawText(ctx, mg.title, C_WIDTH / 2, C_HEIGHT / 2 - 100, FONT_LG, COLOR_TEXT, 'center');
    
    if (!mg.qteTarget) return;
    
    const target = mg.qteTarget;
    const timerPercent = target.timerCurrent / target.timerMax;

    // Dessiner le timer (cercle extérieur qui rétrécit)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.radius + (50 * (1 - timerPercent)), 0, Math.PI * 2);
    ctx.stroke();

    // Dessiner la cible
    ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
    ctx.fill();
    
    drawText(ctx, "CLIQUEZ !", target.x, target.y + 7, FONT_MD, COLOR_TEXT, 'center');
}


// --- Démarrer le jeu ---
init();

/* ========================================================================
    FIN DU SCRIPT MONOLITHE
======================================================================== */