/* ============================================================
   AERIX — Calendrier WEC 2027
   Fichier de données facile à modifier.
   ------------------------------------------------------------
   Pour changer une date : modifie "start" et/ou "end".
   Format : AAAA-MM-JJTHH:MM:SS+HH:MM (heure locale du circuit).
   Pour changer un statut : "tbc" (à confirmer) ou "confirmed".
   Pour changer le jeu : "Le Mans Ultimate" ou "iRacing".
   Le visuel du circuit est choisi avec "track".
   Tracés disponibles : lusail, imola, silverstone, spa, lemans,
   interlagos, cota, fuji, bahrain.
   Pour mettre une photo à la place du tracé SVG : ajoute
   "image": "img/calendrier/nom.webp" (ou une URL) dans la manche.
   Si le champ est absent, le tracé SVG est affiché.
   ============================================================ */
window.AERIX_WEC_2027 = {
    season: "2027",
    series: "FIA World Endurance Championship",
    updated: "2026-12-19",

    /* Bandeau affiché en haut de la page */
    notice: {
        fr: "Calendrier prévisionnel 2027 — dates non officielles, susceptibles de changer.",
        en: "Provisional 2027 calendar — unofficial dates, subject to change."
    },

    events: [
        {
            id: "prologue",
            round: "Prologue",
            name: { fr: "Prologue officiel", en: "Official Prologue" },
            circuit: "Lusail International Circuit",
            country: { fr: "Qatar", en: "Qatar" },
            flag: "qa",
            track: "lusail",
            game: "Le Mans Ultimate",
            start: "2027-03-21T09:00:00+01:00",
            end: "2027-03-22T18:00:00+01:00",
            status: "tbc"
        },
        {
            id: "r1-qatar",
            round: "R1",
            name: { fr: "1812 km du Qatar", en: "Qatar 1812 km" },
            circuit: "Lusail International Circuit",
            country: { fr: "Qatar", en: "Qatar" },
            flag: "qa",
            track: "lusail",
            game: "Le Mans Ultimate",
            start: "2027-03-27T14:00:00+01:00",
            end: "2027-03-28T00:00:00+01:00",
            status: "tbc"
        },
        {
            id: "r2-imola",
            round: "R2",
            name: { fr: "6 Heures d'Imola", en: "6 Hours of Imola" },
            circuit: "Autodromo Enzo e Dino Ferrari",
            country: { fr: "Italie", en: "Italy" },
            flag: "it",
            track: "imola",
            game: "Le Mans Ultimate",
            start: "2027-04-11T14:00:00+02:00",
            end: "2027-04-11T20:00:00+02:00",
            status: "tbc"
        },
        {
            id: "r3-silverstone",
            round: "R3",
            name: { fr: "6 Heures de Silverstone", en: "6 Hours of Silverstone" },
            circuit: "Silverstone Circuit",
            country: { fr: "Royaume-Uni", en: "United Kingdom" },
            flag: "gb",
            track: "silverstone",
            game: "Le Mans Ultimate",
            start: "2027-04-25T14:00:00+02:00",
            end: "2027-04-25T20:00:00+02:00",
            status: "tbc"
        },
        {
            id: "r4-spa",
            round: "R4",
            name: { fr: "6 Heures de Spa-Francorchamps", en: "6 Hours of Spa-Francorchamps" },
            circuit: "Circuit de Spa-Francorchamps",
            country: { fr: "Belgique", en: "Belgium" },
            flag: "be",
            track: "spa",
            game: "Le Mans Ultimate",
            start: "2027-05-15T14:00:00+02:00",
            end: "2027-05-15T20:00:00+02:00",
            status: "tbc"
        },
        {
            id: "r5-lemans",
            round: "R5",
            name: { fr: "24 Heures du Mans", en: "24 Hours of Le Mans" },
            circuit: "Circuit de la Sarthe",
            country: { fr: "France", en: "France" },
            flag: "fr",
            track: "lemans",
            game: "Le Mans Ultimate",
            start: "2027-06-12T15:00:00+02:00",
            end: "2027-06-13T15:00:00+02:00",
            status: "tbc"
        },
        {
            id: "r6-saopaulo",
            round: "R6",
            name: { fr: "6 Heures de São Paulo", en: "6 Hours of São Paulo" },
            circuit: "Autódromo José Carlos Pace",
            country: { fr: "Brésil", en: "Brazil" },
            flag: "br",
            track: "interlagos",
            game: "Le Mans Ultimate",
            start: "2027-07-11T14:00:00-03:00",
            end: "2027-07-11T20:00:00-03:00",
            status: "tbc"
        },
        {
            id: "r7-cota",
            round: "R7",
            name: { fr: "Lone Star Le Mans", en: "Lone Star Le Mans" },
            circuit: "Circuit of the Americas",
            country: { fr: "États-Unis", en: "United States" },
            flag: "us",
            track: "cota",
            game: "Le Mans Ultimate",
            start: "2027-09-12T14:00:00-05:00",
            end: "2027-09-12T20:00:00-05:00",
            status: "tbc"
        },
        {
            id: "r8-fuji",
            round: "R8",
            name: { fr: "6 Heures de Fuji", en: "6 Hours of Fuji" },
            circuit: "Fuji Speedway",
            country: { fr: "Japon", en: "Japan" },
            flag: "jp",
            track: "fuji",
            game: "Le Mans Ultimate",
            start: "2027-09-26T14:00:00+09:00",
            end: "2027-09-26T20:00:00+09:00",
            status: "tbc"
        },
        {
            id: "r9-bahrain",
            round: "R9",
            name: { fr: "8 Heures de Bahreïn", en: "8 Hours of Bahrain" },
            circuit: "Bahrain International Circuit",
            country: { fr: "Bahreïn", en: "Bahrain" },
            flag: "bh",
            track: "bahrain",
            game: "Le Mans Ultimate",
            start: "2027-11-06T14:00:00+03:00",
            end: "2027-11-06T22:00:00+03:00",
            status: "tbc"
        }
    ]
};
