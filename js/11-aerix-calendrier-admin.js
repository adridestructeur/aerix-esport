/* ============================================================
   AERIX — Admin Calendrier WEC 2027
   Gère les manches dans Firestore (collection "wecEvents").
   ============================================================ */
(function () {
    "use strict";
    if (window.__aerixCalAdmin) return;
    window.__aerixCalAdmin = true;

    const COLLECTION = "wecEvents";
    let events = [];
    let pendingImage = "";

    function db() { return (typeof firebase !== "undefined" && firebase.firestore) ? firebase.firestore() : null; }
    function isFr() { return typeof currentLang === "undefined" || currentLang !== "en"; }
    function T(fr, en) { return isFr() ? fr : en; }
    function esc(v) { return String(v == null ? "" : v).replace(/[&<>\"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function toast(m, t) { try { showToast(m, t || "success"); } catch (e) { console.log(m); } }
    function hasAccess() { try { return typeof hasAdminAccess === "function" ? hasAdminAccess() : false; } catch (e) { return false; } }

    function parisOffsetMinutes(date) {
        return (new Date(date.toLocaleString("en-US", { timeZone: "Europe/Paris" })).getTime() - date.getTime()) / 60000;
    }
    function wallToUtc(naive) {
        if (!naive) return "";
        const parts = naive.split("T");
        const date = parts[0], time = parts[1] || "00:00";
        const ymd = date.split("-").map(Number);
        const hm = time.split(":").map(Number);
        let utc = Date.UTC(ymd[0], ymd[1] - 1, ymd[2], hm[0] || 0, hm[1] || 0);
        const off = parisOffsetMinutes(new Date(utc));
        utc -= off * 60000;
        const off2 = parisOffsetMinutes(new Date(utc));
        if (off2 !== off) utc -= (off2 - off) * 60000;
        return new Date(utc).toISOString();
    }
    function utcToWall(iso) {
        if (!iso) return "";
        const d = new Date(iso);
        if (isNaN(d.getTime())) return "";
        const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
        const parts = fmt.formatToParts(d);
        const get = function (t) { const p = parts.find(function (x) { return x.type === t; }); return p ? p.value : ""; };
        return get("year") + "-" + get("month") + "-" + get("day") + "T" + get("hour") + ":" + get("minute");
    }

    function validTime(v) { const t = Date.parse(v); return isNaN(t) ? 0 : t; }
    function staticById() {
        const map = {};
        const arr = (window.__aerixStaticEvents && Array.isArray(window.__aerixStaticEvents))
            ? window.__aerixStaticEvents
            : ((window.AERIX_WEC_2027 && Array.isArray(window.AERIX_WEC_2027.events)) ? window.AERIX_WEC_2027.events : []);
        arr.forEach(function (ev) { if (ev && ev.id) map[ev.id] = ev; });
        return map;
    }
    function normalizeAdminEvent(ev, base) {
        const out = Object.assign({}, base || {}, ev || {});
        if (!validTime(out.start)) out.start = (base && base.start) || "";
        if (!validTime(out.end)) out.end = (base && base.end) || out.start || "";
        return out;
    }

    async function loadEvents() {
        const d = db();
        const status = document.getElementById("admin-cal-sync-status");
        if (!d) { if (status) status.textContent = "Firebase indisponible."; return; }
        try {
            const snap = await d.collection(COLLECTION).orderBy("start").get();
            events = [];
            const byId = staticById();
            snap.forEach(function (doc) {
                const data = doc.data();
                if (data) { data.id = data.id || doc.id; events.push(normalizeAdminEvent(data, byId[data.id])); }
            });
            if (status) status.textContent = events.length + " manche(s) chargée(s).";
            renderList();
            if (events.length === 0 && !window.__aerixCalAutoImporting) {
                window.__aerixCalAutoImporting = true;
                adminCalAutoImport().finally(function () { window.__aerixCalAutoImporting = false; });
            }
        } catch (e) {
            console.error(e);
            if (status) status.textContent = "Erreur de chargement (règles Firestore ?).";
        }
    }

    function adminMonthYear(ev) {
        if (!validTime(ev && ev.start)) return isFr() ? "Date manquante" : "Missing date";
        var start = ev.start;
        var end = validTime(ev.end) ? ev.end : ev.start;
        var loc = isFr() ? "fr-FR" : "en-GB", tz = "Europe/Paris";
        var f1 = new Intl.DateTimeFormat(loc, { timeZone: tz, month: "long", year: "numeric" }).format(new Date(start));
        var f2 = new Intl.DateTimeFormat(loc, { timeZone: tz, month: "long", year: "numeric" }).format(new Date(end));
        return f1 === f2 ? f1 : f1 + " – " + f2;
    }

    function renderList() {
        const host = document.getElementById("admin-list-calendrier");
        if (!host) return;
        if (!events.length) {
            host.innerHTML = '<p class="text-xs text-gray-500">Aucune manche. Ajoute-en une ci-dessous.</p>';
            return;
        }
        host.innerHTML = events.map(function (ev) {
            return '<div class="glass-panel rounded-2xl p-4 border border-white/10 flex flex-col md:flex-row md:items-center gap-4">' +
                '<div class="flex-1 min-w-0">' +
                '<div class="flex items-center gap-2 flex-wrap">' +
                '<span class="text-xs font-black text-aerix-purple">' + esc(ev.round) + '</span>' +
                '<span class="text-sm font-bold text-white">' + esc((ev.name && (isFr() ? ev.name.fr : ev.name.en)) || "") + '</span>' +
                '<span class="text-xs text-gray-500">' + esc(ev.circuit) + '</span>' +
                '</div>' +
                '<div class="text-xs text-gray-400 mt-1">' + esc(adminMonthYear(ev)) + ' · ' + esc(ev.status) + ' · ' + esc(ev.game) + '</div>' +
                '</div>' +
                (ev.image ? '<img src="' + esc(ev.image) + '" alt="" class="w-16 h-10 object-cover rounded-lg border border-white/10">' : '') +
                '<div class="flex gap-2">' +
                '<button type="button" onclick="adminCalEdit(\'' + esc(ev.id) + '\')" class="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-bold hover:bg-white/10">Modifier</button>' +
                '<button type="button" onclick="adminCalDelete(\'' + esc(ev.id) + '\')" class="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-bold hover:bg-red-500/20">Supprimer</button>' +
                '</div>' +
                '</div>';
        }).join("");
    }

    window.adminCalEdit = function (id) {
        const ev = events.find(function (e) { return e.id === id; });
        if (!ev) return;
        document.getElementById("admin-cal-edit-id").value = ev.id;
        document.getElementById("admin-cal-round").value = ev.round || "";
        document.getElementById("admin-cal-status").value = ev.status || "tbc";
        document.getElementById("admin-cal-name-fr").value = (ev.name && ev.name.fr) || "";
        document.getElementById("admin-cal-name-en").value = (ev.name && ev.name.en) || "";
        document.getElementById("admin-cal-circuit").value = ev.circuit || "";
        document.getElementById("admin-cal-country-fr").value = (ev.country && ev.country.fr) || "";
        document.getElementById("admin-cal-country-en").value = (ev.country && ev.country.en) || "";
        document.getElementById("admin-cal-flag").value = ev.flag || "";
        document.getElementById("admin-cal-track").value = ev.track || "lusail";
        document.getElementById("admin-cal-game").value = ev.game || "Le Mans Ultimate";
        document.getElementById("admin-cal-start").value = utcToWall(ev.start);
        document.getElementById("admin-cal-end").value = utcToWall(ev.end);
        pendingImage = ev.image || "";
        const wrap = document.getElementById("admin-cal-image-preview-wrap");
        const img = document.getElementById("admin-cal-image-preview");
        if (pendingImage) { img.src = pendingImage; wrap.classList.remove("hidden"); } else { wrap.classList.add("hidden"); }
        document.getElementById("admin-cal-form-title").textContent = "Modifier la manche";
        document.getElementById("admin-cal-cancel-btn").classList.remove("hidden");
    };

    window.adminCalResetForm = function () {
        document.getElementById("admin-cal-edit-id").value = "";
        ["admin-cal-round", "admin-cal-name-fr", "admin-cal-name-en", "admin-cal-circuit", "admin-cal-country-fr", "admin-cal-country-en", "admin-cal-flag"].forEach(function (id) { const el = document.getElementById(id); if (el) el.value = ""; });
        document.getElementById("admin-cal-status").value = "tbc";
        document.getElementById("admin-cal-track").value = "lusail";
        document.getElementById("admin-cal-game").value = "Le Mans Ultimate";
        document.getElementById("admin-cal-start").value = "";
        document.getElementById("admin-cal-end").value = "";
        pendingImage = "";
        const wrap = document.getElementById("admin-cal-image-preview-wrap");
        if (wrap) wrap.classList.add("hidden");
        const input = document.getElementById("admin-cal-image");
        if (input) input.value = "";
        document.getElementById("admin-cal-form-title").textContent = "Ajouter une manche";
        document.getElementById("admin-cal-cancel-btn").classList.add("hidden");
    };

    window.adminCalClearImage = function () {
        pendingImage = "";
        const wrap = document.getElementById("admin-cal-image-preview-wrap");
        if (wrap) wrap.classList.add("hidden");
        const input = document.getElementById("admin-cal-image");
        if (input) input.value = "";
    };

    window.adminCalSave = async function () {
        if (!hasAccess()) { toast("Accès refusé.", "error"); return; }
        const d = db();
        if (!d) { toast("Firebase indisponible.", "error"); return; }
        const editId = document.getElementById("admin-cal-edit-id").value.trim();
        const round = document.getElementById("admin-cal-round").value.trim();
        const nameFr = document.getElementById("admin-cal-name-fr").value.trim();
        const nameEn = document.getElementById("admin-cal-name-en").value.trim();
        const circuit = document.getElementById("admin-cal-circuit").value.trim();
        const countryFr = document.getElementById("admin-cal-country-fr").value.trim();
        const countryEn = document.getElementById("admin-cal-country-en").value.trim();
        const flag = document.getElementById("admin-cal-flag").value.trim().toLowerCase();
        const track = document.getElementById("admin-cal-track").value;
        const game = document.getElementById("admin-cal-game").value;
        const status = document.getElementById("admin-cal-status").value;
        const startWall = document.getElementById("admin-cal-start").value;
        const endWall = document.getElementById("admin-cal-end").value;
        if (!startWall || !endWall) {
            toast(isFr() ? "Renseigne les dates de début et de fin." : "Fill in the start and end dates.", "error");
            return;
        }
        if (validTime(wallToUtc(endWall)) < validTime(wallToUtc(startWall))) {
            toast(isFr() ? "La date de fin doit être après le début." : "The end date must be after the start date.", "error");
            return;
        }
        const id = editId || ("r-" + Date.now());
        const ev = {
            id: id,
            round: round,
            name: { fr: nameFr, en: nameEn || nameFr },
            circuit: circuit,
            country: { fr: countryFr || circuit, en: countryEn || countryFr || circuit },
            flag: flag,
            track: track,
            game: game,
            start: wallToUtc(startWall),
            end: wallToUtc(endWall),
            status: status,
            image: pendingImage || ""
        };
        try {
            await d.collection(COLLECTION).doc(id).set(ev);
            toast("Manche enregistrée.", "success");
            await loadEvents();
            adminCalResetForm();
        } catch (e) {
            console.error(e);
            toast("Échec de l'enregistrement (règles Firestore ?).", "error");
        }
    };

    window.adminCalDelete = async function (id) {
        if (!hasAccess()) { toast("Accès refusé.", "error"); return; }
        if (!confirm("Supprimer cette manche ?")) return;
        const d = db();
        if (!d) return;
        try {
            await d.collection(COLLECTION).doc(id).delete();
            toast("Manche supprimée.", "success");
            await loadEvents();
        } catch (e) {
            console.error(e);
            toast("Échec de la suppression.", "error");
        }
    };

    function applyCalendarImage(dataUrl) {
        if (!dataUrl) return;
        if (dataUrl.length > 45e4) { toast("Image trop lourde.", "error"); return; }
        pendingImage = dataUrl;
        const wrap = document.getElementById("admin-cal-image-preview-wrap");
        const img = document.getElementById("admin-cal-image-preview");
        if (img) img.src = pendingImage;
        if (wrap) wrap.classList.remove("hidden");
    }

    function handleImageInput(event) {
        const input = event.target;
        const file = input.files && input.files[0];
        if (!file) return;
        if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
            input.value = "";
            return toast("Format non accepté. Utilise PNG, JPG ou WebP.", "error");
        }
        /* Studio de recadrage existant du site (Cropper.js) : format bannière/carte. */
        const cropFn = (typeof window !== "undefined" && typeof window.openCropper === "function")
            ? window.openCropper
            : (typeof openCropper === "function" ? openCropper : null);
        if (cropFn) {
            input.value = "";
            cropFn(file, 2, function (cropped) {
                applyCalendarImage(cropped);
            }, 1600, 0.82, { mode: "fill", bg: "auto" });
            return;
        }
        console.warn("Studio de recadrage indisponible, image traitée sans recadrage.");
        const reader = new FileReader();
        reader.onload = async function () {
            try {
                const raw = String(reader.result || "");
                const optimized = (typeof optimizeImageListForFirestore === "function")
                    ? (await optimizeImageListForFirestore([raw], 4e5))[0] || ""
                    : raw;
                if (!optimized || optimized.length > 45e4) {
                    toast("Image trop lourde.", "error");
                    return;
                }
                applyCalendarImage(optimized);
            } catch (e) {
                console.error(e);
                toast("Erreur image.", "error");
            }
        };
        reader.onerror = function () { toast("Erreur de lecture du fichier.", "error"); };
        reader.readAsDataURL(file);
    }

    window.renderAdminCalendar = function () {
        if (!hasAccess()) return;
        loadEvents();
    };

    async function adminCalAutoImport() {
        const d = db();
        const data = window.AERIX_WEC_2027;
        if (!d || !data || !Array.isArray(data.events) || !data.events.length) return;
        try {
            let ok = 0, fail = 0, firstErr = null;
            for (let i = 0; i < data.events.length; i++) {
                const src = data.events[i];
                const doc = {};
                Object.keys(src).forEach(function (k) { doc[k] = src[k]; });
                if (!doc.image) doc.image = "";
                try {
                    await d.collection(COLLECTION).doc(doc.id).set(doc);
                    ok++;
                } catch (e) {
                    fail++;
                    if (!firstErr) firstErr = e;
                    console.error("import fail", doc.id, e);
                }
            }
            const msg = ok + " manche(s) importée(s)" + (fail ? ", " + fail + " échec(s)" : "") + ".";
            toast(msg, fail ? "error" : "success");
            if (firstErr) console.error(firstErr);
            await loadEvents();
        } catch (e) {
            console.error(e);
            toast("Erreur import : " + (e && e.message ? e.message : e), "error");
        }
    }
    window.adminCalAutoImport = adminCalAutoImport;

    window.adminCalImportFromFile = async function (file) {
        if (!file) return;
        if (!hasAccess()) { toast("Accès refusé.", "error"); return; }
        const d = db();
        if (!d) { toast("Firebase indisponible.", "error"); return; }
        let text;
        try { text = await file.text(); } catch (e) { toast("Lecture du fichier impossible.", "error"); return; }
        let parsed;
        try { parsed = JSON.parse(text); } catch (e) { toast("JSON invalide.", "error"); return; }
        let list = [];
        if (Array.isArray(parsed)) list = parsed;
        else if (parsed && Array.isArray(parsed.events)) list = parsed.events;
        else if (parsed && typeof parsed === "object") list = [parsed];
        if (!list.length) { toast("Aucune manche trouvée dans le fichier.", "error"); return; }
        await loadEvents();
        const existing = new Set(events.map(function (e) { return e.id; }));
        let added = 0, skipped = 0, failed = 0, firstErr = null;
        for (let i = 0; i < list.length; i++) {
            const src = list[i];
            if (!src || !src.id) { failed++; continue; }
            if (existing.has(src.id)) { skipped++; continue; }
            const doc = {};
            Object.keys(src).forEach(function (k) { doc[k] = src[k]; });
            if (!doc.image) doc.image = "";
            try {
                await d.collection(COLLECTION).doc(doc.id).set(doc);
                added++;
            } catch (e) {
                failed++;
                if (!firstErr) firstErr = e;
                console.error("import fail", src.id, e);
            }
        }
        const msg = added + " manche(s) importée(s), " + skipped + " déjà présente(s)" + (failed ? ", " + failed + " échec(s)" : "") + ".";
        toast(msg, failed ? "error" : "success");
        if (firstErr) console.error(firstErr);
        await loadEvents();
        const input = document.getElementById("adminCalImportFile");
        if (input) input.value = "";
    };

    window.adminCalImportDefaults = async function () {
        if (!hasAccess()) { toast("Accès refusé.", "error"); return; }
        const d = db();
        if (!d) { toast("Firebase indisponible.", "error"); return; }
        const data = (typeof window !== "undefined" && window.AERIX_WEC_2027) ? window.AERIX_WEC_2027 : null;
        if (!data || !Array.isArray(data.events) || !data.events.length) {
            toast("Données statiques introuvables (09-aerix-wec-2027-data.js).", "error");
            return;
        }
        await loadEvents();
        const existing = new Set(events.map(function (e) { return e.id; }));
        let added = 0, skipped = 0, failed = 0, firstErr = null;
        try {
            for (let i = 0; i < data.events.length; i++) {
                const src = data.events[i];
                if (existing.has(src.id)) { skipped++; continue; }
                const doc = {};
                Object.keys(src).forEach(function (k) { doc[k] = src[k]; });
                if (!doc.image) doc.image = "";
                try {
                    await d.collection(COLLECTION).doc(doc.id).set(doc);
                    added++;
                } catch (e) {
                    failed++;
                    if (!firstErr) firstErr = e;
                    console.error("import fail", src.id, e);
                }
            }
            const msg = added + " manche(s) importée(s), " + skipped + " déjà présente(s)" + (failed ? ", " + failed + " échec(s)" : "") + ".";
            toast(msg, failed ? "error" : "success");
            if (firstErr) console.error(firstErr);
            await loadEvents();
        } catch (e) {
            console.error(e);
            toast("Échec de l'import (règles Firestore ?) : " + (e && e.message ? e.message : e), "error");
        }
    };

    document.addEventListener("DOMContentLoaded", function () {
        const input = document.getElementById("admin-cal-image");
        if (input) input.addEventListener("change", handleImageInput);
    });
    if (document.readyState !== "loading") {
        const input = document.getElementById("admin-cal-image");
        if (input) input.addEventListener("change", handleImageInput);
    }
})();
