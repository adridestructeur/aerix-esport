/* ============================================================
   AERIX — Onglet Calendrier (WEC 2027)
   Rend la page #page-calendrier à partir de window.AERIX_WEC_2027
   (fichier de données : js/09-aerix-wec-2027-data.js).
   ============================================================ */
(function () {
    "use strict";
    if (window.__aerixCalendar) return;
    window.__aerixCalendar = true;

    const ROOT_ID = "aerix-calendar-root";
    const state = { status: "all", game: "all" };
    let timer = null;
    let bound = false;
    let lastRenderNextTs = 0;
    let lastActive = false;

    /* Tracés stylisés + couleurs par circuit (viewBox 0 0 400 200). */
    const TRACKS = {
        lusail: {
            path: "M70 150 C50 120 55 85 85 70 C120 52 150 75 185 65 C220 55 250 40 285 55 C320 70 335 105 315 135 C295 165 250 170 210 160 C170 150 140 130 110 140 C95 145 82 158 70 150 Z",
            a: "#8b5cf6", b: "#22d3ee", sx: 70, sy: 150
        },
        imola: {
            path: "M45 140 C70 110 100 110 130 85 C160 60 190 50 220 70 C250 90 270 115 300 120 C335 125 360 150 345 170 C330 188 300 180 270 175 C230 168 200 185 165 180 C120 172 85 150 45 155 Z",
            a: "#f43f5e", b: "#f59e0b", sx: 45, sy: 140
        },
        silverstone: {
            path: "M55 60 L200 50 C250 48 300 65 340 100 C365 122 360 155 330 165 C290 178 250 140 210 140 C170 140 140 170 100 170 C60 170 35 145 45 115 Z",
            a: "#3b82f6", b: "#8b5cf6", sx: 55, sy: 60
        },
        spa: {
            path: "M60 165 C55 130 85 120 120 100 C155 80 190 90 225 65 C260 40 300 45 335 55 C365 64 365 100 335 120 C300 143 260 135 230 155 C195 178 150 170 110 155 C88 147 75 168 60 165 Z",
            a: "#10b981", b: "#0ea5e9", sx: 60, sy: 165
        },
        lemans: {
            path: "M20 105 L120 100 C145 99 160 70 190 70 L340 75 C375 77 380 115 350 130 L260 150 C235 155 225 175 200 170 C170 164 160 130 130 130 L20 132 Z",
            a: "#6366f1", b: "#f59e0b", sx: 20, sy: 105
        },
        interlagos: {
            path: "M90 55 C120 40 160 50 180 80 C200 110 235 120 260 100 C285 80 320 85 340 110 C360 135 350 165 320 170 C280 176 250 150 215 150 C180 150 150 175 110 170 C70 165 45 135 55 105 C60 88 70 65 90 55 Z",
            a: "#f59e0b", b: "#10b981", sx: 90, sy: 55
        },
        cota: {
            path: "M55 70 C90 55 120 65 150 90 C180 115 210 100 240 85 C270 70 310 75 340 90 C370 105 365 140 335 155 C300 172 265 160 235 165 C195 172 165 160 130 160 C95 160 60 170 45 140 C35 120 40 85 55 70 Z",
            a: "#ef4444", b: "#3b82f6", sx: 55, sy: 70
        },
        fuji: {
            path: "M40 120 L140 115 C165 114 180 80 210 80 C245 80 270 100 305 100 C340 100 370 115 365 145 C360 172 320 170 290 160 C250 147 230 165 195 165 C155 165 130 140 95 140 L40 138 Z",
            a: "#f43f5e", b: "#a855f7", sx: 40, sy: 120
        },
        bahrain: {
            path: "M70 60 C100 45 130 60 150 85 L195 135 C215 155 250 160 280 150 L330 130 C360 118 380 135 365 155 C345 180 300 180 260 175 C220 170 185 185 150 175 C110 163 95 135 75 110 C55 85 50 70 70 60 Z",
            a: "#f59e0b", b: "#ef4444", sx: 70, sy: 60
        }
    };

    function isFr() {
        return typeof currentLang === "undefined" || currentLang !== "en";
    }
    function T(fr, en) {
        return isFr() ? fr : en;
    }
    function esc(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function getData() {
        const d = window.AERIX_WEC_2027;
        if (!d) window.AERIX_WEC_2027 = { season: "2027", series: "FIA World Endurance Championship", events: [] };
        const dd = window.AERIX_WEC_2027;
        if (!Array.isArray(dd.events)) dd.events = [];
        return dd;
    }
    function validTime(v) { const t = Date.parse(v); return isNaN(t) ? 0 : t; }
    function captureStaticEvents() {
        if (window.__aerixStaticEvents) return window.__aerixStaticEvents;
        const d = window.AERIX_WEC_2027;
        const arr = (d && Array.isArray(d.events)) ? d.events.map(function (e) { return Object.assign({}, e); }) : [];
        window.__aerixStaticEvents = arr;
        return arr;
    }
    function fallbackById() {
        const map = {};
        captureStaticEvents().forEach(function (ev) { if (ev && ev.id) map[ev.id] = ev; });
        return map;
    }
    function normalizeEvent(ev, base) {
        const out = Object.assign({}, base || {}, ev || {});
        if (!validTime(out.start)) out.start = (base && base.start) || "";
        if (!validTime(out.end)) out.end = (base && base.end) || out.start || "";
        if (!out.image && base && base.image) out.image = base.image;
        return out;
    }
    function loadFromFirestore() {
        try {
            captureStaticEvents();
            if (typeof firebase === "undefined" || !firebase.firestore) return;
            const d = firebase.firestore();
            d.collection("wecEvents").orderBy("start").onSnapshot(function (snap) {
                const list = [];
                snap.forEach(function (doc) { const data = doc.data(); if (data) { data.id = data.id || doc.id; list.push(data); } });
                if (list.length) {
                    const dd = getData();
                    const byId = fallbackById();
                    const merged = list.map(function (ev) { return normalizeEvent(ev, byId[ev.id]); })
                        .filter(function (ev) { return validTime(ev.start) && validTime(ev.end); });
                    if (merged.length) {
                        dd.events = merged;
                        if (typeof render === "function") {
                            const page = document.getElementById("page-calendrier");
                            if (page && page.classList.contains("active")) render();
                        }
                        try { window.dispatchEvent(new CustomEvent("aerix-wec-updated")); } catch (e) { if (typeof window.renderHomeWecBanner === "function") window.renderHomeWecBanner(); }
                    }
                }
            }, function (e) { console.warn("Firestore calendrier indisponible:", e); });
        } catch (e) { console.warn(e); }
    }
    function locText(v) {
        if (!v) return "";
        if (typeof v === "string") return v;
        return (isFr() ? v.fr : v.en) || v.fr || v.en || "";
    }
    function localizedName(ev) {
        return locText(ev.name);
    }
    function localizedCountry(ev) {
        return locText(ev.country);
    }
    function locale() {
        return isFr() ? "fr-FR" : "en-GB";
    }

    function trackSvg(trackKey, uid) {
        const t = TRACKS[trackKey] || TRACKS.lusail;
        const g = "cal-" + String(uid).replace(/[^a-zA-Z0-9_-]/g, "");
        return '<svg class="cal-track-svg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
            '<defs>' +
            '<linearGradient id="' + g + '-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t.a + '" stop-opacity=".36"/><stop offset="1" stop-color="' + t.b + '" stop-opacity=".08"/></linearGradient>' +
            '<linearGradient id="' + g + '-line" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t.a + '"/><stop offset="1" stop-color="' + t.b + '"/></linearGradient>' +
            '<pattern id="' + g + '-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1"/></pattern>' +
            '</defs>' +
            '<rect width="400" height="200" fill="url(#' + g + '-bg)"/>' +
            '<rect width="400" height="200" fill="url(#' + g + '-grid)"/>' +
            '<path d="' + t.path + '" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>' +
            '<path d="' + t.path + '" fill="none" stroke="url(#' + g + '-line)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0 0 6px ' + t.a + ')"/>' +
            '<circle class="cal-track-dot" cx="' + t.sx + '" cy="' + t.sy + '" r="5" fill="#fff" style="filter:drop-shadow(0 0 6px ' + t.a + ')"/>' +
            '</svg>';
    }

    function flagImg(code) {
        const safe = String(code || "").replace(/[^a-z]/gi, "").toLowerCase();
        if (!safe) return "";
        return '<img src="https://flagcdn.com/w40/' + safe + '.png" alt="" width="24" height="16" loading="lazy" decoding="async">';
    }

    const ICON_CAL = '<svg class="cal-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/></svg>';
    const ICON_WARN = '<svg class="cal-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l9.2 16H2.8z"/><path d="M12 9.5v4.5M12 17h.01"/></svg>';
    const ICON_PLUS = '<svg class="cal-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18M12 12.5v4M10 14.5h4"/></svg>';

    function dayKey(d) {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit"
        }).format(d);
    }

    function fmtDateRange(ev) {
        if (!validTime(ev.start) || !validTime(ev.end)) return "";
        const d1 = new Date(ev.start), d2 = new Date(ev.end);
        const loc = locale(), tz = "Europe/Paris";
        const full = new Intl.DateTimeFormat(loc, { timeZone: tz, day: "numeric", month: "long", year: "numeric" });
        /* Moins de 24 h : une seule date (celle du départ). */
        if ((d2 - d1) < 24 * 3600000) return full.format(d1);
        const k1 = dayKey(d1), k2 = dayKey(d2);
        if (k1 === k2) return full.format(d1);
        const p1 = k1.split("-"), p2 = k2.split("-");
        if (p1[0] === p2[0] && p1[1] === p2[1]) {
            const day1 = new Intl.DateTimeFormat(loc, { timeZone: tz, day: "numeric" }).format(d1);
            const day2 = new Intl.DateTimeFormat(loc, { timeZone: tz, day: "numeric" }).format(d2);
            const monthYear = new Intl.DateTimeFormat(loc, { timeZone: tz, month: "long", year: "numeric" }).format(d1);
            return day1 + "–" + day2 + " " + monthYear;
        }
        return full.format(d1) + " – " + full.format(d2);
    }

    function fmtMonthYear(ev) {
        /* Affichage public : le mois uniquement, sans heure. */
        if (!validTime(ev && ev.start)) return "";
        var d1 = new Date(ev.start), d2 = new Date(ev.end);
        if (isNaN(d2.getTime())) d2 = d1;
        var loc = locale(), tz = "Europe/Paris";
        var mo1 = new Intl.DateTimeFormat(loc, { timeZone: tz, month: "long" }).format(d1);
        var mo2 = new Intl.DateTimeFormat(loc, { timeZone: tz, month: "long" }).format(d2);
        var y1 = new Intl.DateTimeFormat(loc, { timeZone: tz, year: "numeric" }).format(d1);
        var y2 = new Intl.DateTimeFormat(loc, { timeZone: tz, year: "numeric" }).format(d2);
        mo1 = mo1.charAt(0).toUpperCase() + mo1.slice(1);
        mo2 = mo2.charAt(0).toUpperCase() + mo2.slice(1);
        if (mo1 === mo2) return mo1;
        if (y1 === y2) return mo1 + " – " + mo2 + " " + y1;
        return mo1 + " " + y1 + " – " + mo2 + " " + y2;
    }

    function fmtDuration(ev) {
        const h = Math.round((new Date(ev.end) - new Date(ev.start)) / 3600000);
        if (h <= 0) return "";
        if (h === 24) return "24 h";
        if (h > 24) {
            const d = Math.ceil(h / 24);
            return d + (isFr() ? (d > 1 ? " jours" : " jour") : (d > 1 ? " days" : " day"));
        }
        return h + " h";
    }

    function eventState(ev, now) {
        const s = new Date(ev.start).getTime(), e = new Date(ev.end).getTime();
        if (now >= e) return "past";
        if (now >= s) return "live";
        return "upcoming";
    }

    function statusBadge(ev, st) {
        if (st === "past") return '<span class="cal-badge done">' + T("Terminé", "Finished") + '</span>';
        if (st === "live") return '<span class="cal-badge live">' + T("En cours", "Live now") + '</span>';
        if (ev.status === "confirmed") return '<span class="cal-badge confirmed">' + T("Confirmé", "Confirmed") + '</span>';
        return '<span class="cal-badge tbc">' + T("À confirmer", "To be confirmed") + '</span>';
    }

    function pad2(n) {
        return String(n).padStart(2, "0");
    }
    function cdValues(target, now) {
        const diff = Math.max(0, target - now);
        const s = Math.floor(diff / 1000);
        return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    }
    function cdBox(key, value, label) {
        return '<div class="cal-cd-box"><b class="cal-cd-' + key + '">' + value + '</b><small>' + label + '</small></div>';
    }
    function countdownHtml(target, now) {
        const v = cdValues(target, now);
        return '<div class="cal-cd" data-cal-countdown="' + target + '" role="timer" aria-live="off">' +
            cdBox("d", v.d, T("Jours", "Days")) +
            cdBox("h", pad2(v.h), T("Heures", "Hours")) +
            cdBox("m", pad2(v.m), T("Min", "Min")) +
            cdBox("s", pad2(v.s), T("Sec", "Sec")) +
            '</div>';
    }

    function renderHero(events, now) {
        let next = null;
        for (let i = 0; i < events.length; i++) {
            if (new Date(events[i].end).getTime() > now) { next = events[i]; break; }
        }
        if (!next) {
            const last = events[events.length - 1];
            lastRenderNextTs = 0;
            if (!last) return "";
            return '<section class="cal-hero" aria-labelledby="cal-hero-title">' +
                '<div class="cal-hero-visual" aria-hidden="true">' + trackSvg(last.track, "hero") + '</div>' +
                '<div class="cal-hero-content">' +
                '<div class="cal-hero-top"><span class="cal-hero-kicker">' + T("SAISON 2027 TERMINÉE", "2027 SEASON COMPLETE") + '</span></div>' +
                '<h3 class="cal-hero-title" id="cal-hero-title">' + esc(T("Rendez-vous en 2028", "See you in 2028")) + '</h3>' +
                '<p class="cal-hero-circuit">' + esc(localizedName(last)) + ' · ' + esc(last.circuit) + '</p>' +
                '</div></section>';
        }
        const st = eventState(next, now);
        const live = st === "live";
        const target = live ? new Date(next.end).getTime() : new Date(next.start).getTime();
        lastRenderNextTs = target;
        const label = live
            ? T("EN COURS", "LIVE NOW")
            : (next.round === "Prologue" ? T("PROCHAIN RENDEZ-VOUS", "NEXT APPOINTMENT") : T("PROCHAINE ENDURANCE", "NEXT ENDURANCE"));
        return '<section class="cal-hero" aria-labelledby="cal-hero-title">' +
            '<div class="cal-hero-visual" aria-hidden="true">' + (next.image ? '<img class="cal-hero-img" src="' + esc(next.image) + '" alt="" loading="lazy" decoding="async">' : trackSvg(next.track, "hero")) + '</div>' +
            '<div class="cal-hero-content">' +
            '<div class="cal-hero-top"><span class="cal-hero-kicker">' + label + '</span>' + statusBadge(next, st) + '</div>' +
            '<h3 class="cal-hero-title" id="cal-hero-title">' + esc(localizedName(next)) + '</h3>' +
            '<p class="cal-hero-circuit">' + esc(next.circuit) + ' · <span class="cal-flag">' + flagImg(next.flag) + esc(localizedCountry(next)) + '</span></p>' +
            '<div class="cal-hero-meta">' +
            '<span class="cal-chip">' + ICON_CAL + fmtMonthYear(next) + '</span>' +
            '<span class="cal-chip">' + esc(next.round) + '</span>' +
            '</div>' +
            '<div class="cal-cd-wrap">' +
            '<div class="cal-cd-label">' + (live ? T("FIN DANS", "ENDS IN") : T("DÉBUT DANS", "STARTS IN")) + '</div>' +
            countdownHtml(target, now) +
            '</div>' +
            '</div>' +
            '</section>';
    }

    function shortRound(ev) {
        return ev.round === "Prologue" ? "P" : String(ev.round || "");
    }

    function renderList(events, now) {
        const filtered = events.filter(function (ev) {
            if (state.status !== "all" && (ev.status || "tbc") !== state.status) return false;
            if (state.game !== "all" && (ev.game || "Le Mans Ultimate") !== state.game) return false;
            return true;
        });
        if (!filtered.length) {
            return '<div class="cal-empty">' + T("Aucune manche ne correspond à ce filtre.", "No round matches this filter.") + '</div>';
        }
        const items = filtered.map(function (ev) {
            const st = eventState(ev, now);
            const cls = st === "past" ? " is-past" : st === "live" ? " is-live" : "";
            const addLabel = T("Ajouter " + localizedName(ev) + " à mon agenda", "Add " + localizedName(ev) + " to my calendar");
            return '<li class="cal-item' + cls + '">' +
                '<div class="cal-rail" aria-hidden="true"><span class="cal-node">' + esc(shortRound(ev)) + '</span></div>' +
                '<article class="cal-card">' +
                '<div class="cal-visual" aria-hidden="true">' + (ev.image ? '<img class="cal-card-img" src="' + esc(ev.image) + '" alt="" loading="lazy" decoding="async">' : trackSvg(ev.track, "e-" + ev.id)) + '</div>' +
                '<div class="cal-card-body">' +
                '<div class="cal-card-top"><span class="cal-round-tag">' + esc(ev.round) + ' · ' + esc(ev.game || "Le Mans Ultimate") + '</span>' + statusBadge(ev, st) + '</div>' +
                '<h3 class="cal-card-title">' + esc(localizedName(ev)) + '</h3>' +
                '<p class="cal-card-circuit">' + esc(ev.circuit) + '</p>' +
                '<div class="cal-card-meta">' +
                '<span class="cal-flag">' + flagImg(ev.flag) + esc(localizedCountry(ev)) + '</span>' +
                '<span class="cal-meta-item">' + ICON_CAL + fmtMonthYear(ev) + '</span>' +
                                '</div>' +
                '<button type="button" class="cal-ics" data-cal-ics="' + esc(ev.id) + '" aria-label="' + esc(addLabel) + '">' + ICON_PLUS + T("Ajouter à mon agenda", "Add to my calendar") + '</button>' +
                '</div>' +
                '</article>' +
                '</li>';
        }).join("");
        return '<ol class="cal-list">' + items + '</ol>';
    }

    function renderFilters(events) {
        const statusBtns = [
            { id: "all", label: T("Toutes", "All") },
            { id: "tbc", label: T("À confirmer", "To be confirmed") },
            { id: "confirmed", label: T("Confirmées", "Confirmed") }
        ];
        const games = [];
        events.forEach(function (ev) {
            const g = ev.game || "Le Mans Ultimate";
            if (games.indexOf(g) === -1) games.push(g);
        });
        if (state.game !== "all" && games.indexOf(state.game) === -1) state.game = "all";
        let html = '<div class="cal-filters">' +
            '<div class="cal-filter-group" role="group" aria-label="' + T("Filtrer par statut", "Filter by status") + '">' +
            statusBtns.map(function (b) {
                return '<button type="button" class="cal-filter-btn" data-cal-status="' + b.id + '" aria-pressed="' + (state.status === b.id ? "true" : "false") + '">' + b.label + '</button>';
            }).join("") +
            '</div>';
        if (games.length > 1) {
            html += '<div class="cal-filter-group" role="group" aria-label="' + T("Filtrer par discipline", "Filter by discipline") + '">' +
                '<button type="button" class="cal-filter-btn" data-cal-game="all" aria-pressed="' + (state.game === "all" ? "true" : "false") + '">' + T("Toutes disciplines", "All disciplines") + '</button>' +
                games.map(function (g) {
                    return '<button type="button" class="cal-filter-btn" data-cal-game="' + esc(g) + '" aria-pressed="' + (state.game === g ? "true" : "false") + '">' + esc(g) + '</button>';
                }).join("") +
                '</div>';
        }
        html += '</div>';
        return html;
    }

    function icsDate(d) {
        return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    }
    function icsEsc(s) {
        return String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
    }
    function downloadIcs(id) {
        const data = getData();
        const ev = (data.events || []).find(function (e) { return e.id === id; });
        if (!ev) return;
        const name = localizedName(ev);
        const ics = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//AERIX Esport//WEC 2027//" + (isFr() ? "FR" : "EN"),
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            "UID:aerix-wec-2027-" + ev.id + "@aerix-esport.com",
            "DTSTAMP:" + icsDate(new Date()),
            "DTSTART:" + icsDate(new Date(ev.start)),
            "DTEND:" + icsDate(new Date(ev.end)),
            "SUMMARY:" + icsEsc("AERIX Esport — " + name),
            "LOCATION:" + icsEsc(ev.circuit + ", " + localizedCountry(ev)),
            "DESCRIPTION:" + icsEsc(ev.round + " · " + (ev.game || "Le Mans Ultimate") + " · " + T("Calendrier WEC 2027 AERIX Esport", "AERIX Esport WEC 2027 calendar")),
            "END:VEVENT",
            "END:VCALENDAR"
        ].join("\r\n");
        const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "aerix-wec-2027-" + ev.id + ".ics";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    function tick() {
        const nodes = document.querySelectorAll("[data-cal-countdown]");
        if (!nodes.length) return;
        const now = Date.now();
        nodes.forEach(function (el) {
            const target = Number(el.getAttribute("data-cal-countdown"));
            if (!target) return;
            const v = cdValues(target, now);
            const set = function (k, val) {
                const c = el.querySelector(".cal-cd-" + k);
                if (c && c.textContent !== String(val)) c.textContent = String(val);
            };
            set("d", v.d);
            set("h", pad2(v.h));
            set("m", pad2(v.m));
            set("s", pad2(v.s));
        });
        if (lastRenderNextTs && now >= lastRenderNextTs) {
            lastRenderNextTs = 0;
            render();
        }
    }

    function render() {
        const root = document.getElementById(ROOT_ID);
        if (!root) return;
        const data = getData();
        const events = (data.events || []).filter(function (ev) {
            return validTime(ev.start) && validTime(ev.end);
        }).slice().sort(function (a, b) {
            return validTime(a.start) - validTime(b.start);
        });
        const now = Date.now();
        const season = data.season || "2027";
        const count = events.length;

        const header = '<header class="cal-header">' +
            '<p class="cal-kicker">AERIX ESPORT · ENDURANCE</p>' +
            '<h2 class="cal-title">' + T("Calendrier", "Calendar") + ' <span>WEC ' + esc(season) + '</span></h2>' +
            '<p class="cal-subtitle">' + T(
                "Retrouve les " + count + " rendez-vous de la saison WEC " + season + " d’AERIX Esport.",
                "Find all " + count + " rounds of AERIX Esport’s " + season + " WEC season."
            ) + '</p>' +
            '</header>';

        const notice = data.notice
            ? '<div class="cal-notice" role="note">' + ICON_WARN + '<span>' + esc(isFr() ? data.notice.fr : data.notice.en) + '</span></div>'
            : "";

        let updated = "";
        if (data.updated) {
            try {
                updated = new Intl.DateTimeFormat(locale(), { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" }).format(new Date(data.updated + "T12:00:00"));
            } catch (e) { updated = data.updated; }
        }

        const footer = '<div class="cal-foot">' +
            '<span>' + T("Dates indicatives.", "Dates for information only.") + '</span>' +
            (updated ? '<span>' + T("Dernière mise à jour : ", "Last updated: ") + esc(updated) + '</span>' : "") +
            '</div>';

        root.innerHTML = header + notice + renderHero(events, now) + renderFilters(events) + renderList(events, now) + footer;
        if (!timer) timer = setInterval(tick, 1000);
        tick();
    }

    function bindEvents() {
        const root = document.getElementById(ROOT_ID);
        if (!root || bound) return;
        bound = true;
        root.addEventListener("click", function (e) {
            const btn = e.target && e.target.closest ? e.target.closest("button") : null;
            if (!btn) return;
            const s = btn.getAttribute("data-cal-status");
            if (s) { state.status = s; render(); return; }
            const g = btn.getAttribute("data-cal-game");
            if (g) { state.game = g; render(); return; }
            const ics = btn.getAttribute("data-cal-ics");
            if (ics) downloadIcs(ics);
        });
    }

    function init() {
        loadFromFirestore();
        const page = document.getElementById("page-calendrier");
        if (!page) return;
        const root = document.getElementById(ROOT_ID);
        if (!root) return;
        lastActive = page.classList.contains("active");
        if (lastActive) render();
        bindEvents();
        if (typeof MutationObserver !== "undefined") {
            new MutationObserver(function () {
                const active = page.classList.contains("active");
                if (active && !lastActive) render();
                lastActive = active;
            }).observe(page, { attributes: true, attributeFilter: ["class"] });
            new MutationObserver(function () {
                if (page.classList.contains("active")) render();
            }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
        }
    }

    window.renderCalendarPage = render;
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
