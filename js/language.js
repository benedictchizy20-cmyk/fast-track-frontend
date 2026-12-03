const translations = {
    en: { navHome: "Home", navServices: "Services", navFleet: "Our Fleet", navPortal: "Operator Portal", badgeGlobal: "Next-Gen Cargo Logistics", heroTitle: "Real-Time Global Express Tracking", heroSubtitle: "Monitor your high-priority air and ocean freight movements live with precise telemetry.", btnTrack: "Track Now", btnBack: "Back to Home", titleServices: "Engineered For Fast Logistics" },
    es: { navHome: "Inicio", navServices: "Servicios", navFleet: "Nuestra Flota", navPortal: "Portal", badgeGlobal: "Logística Global", heroTitle: "Seguimiento en Tiempo Real", heroSubtitle: "Monitoree sus envíos con telemetría precisa.", btnTrack: "Rastrear", btnBack: "Volver", titleServices: "Diseñado para Logística" },
    fr: { navHome: "Accueil", navServices: "Services", navFleet: "Flotte", navPortal: "Portail", badgeGlobal: "Logistique", heroTitle: "Suivi en Direct", heroSubtitle: "Suivez vos envois en direct.", btnTrack: "Suivre", btnBack: "Retour", titleServices: "Conçu pour la Logistique" },
    de: { navHome: "Startseite", navServices: "Dienste", navFleet: "Flotte", navPortal: "Portal", badgeGlobal: "Logistik", heroTitle: "Echtzeit-Verfolgung", heroSubtitle: "Überwachen Sie Fracht in Echtzeit.", btnTrack: "Suchen", btnBack: "Zurück", titleServices: "Für Logistik" }
};

function detectUserLanguage() {
    const cached = localStorage.getItem(CONFIG.STORAGE_KEYS.LANGUAGE);
    if (cached && translations[cached]) return cached;
    const primary = (window.navigator.language || 'en').split('-')[0];
    return translations[primary] ? primary : 'en';
}

function changeLanguage(langKey) {
    const lang = translations[langKey] || translations['en'];
    localStorage.setItem(CONFIG.STORAGE_KEYS.LANGUAGE, langKey);
    document.getElementById('i18n-nav-home').innerText = lang.navHome;
    document.getElementById('i18n-nav-services').innerText = lang.navServices;
    document.getElementById('i18n-nav-fleet').innerText = lang.navFleet;
    document.getElementById('i18n-nav-portal').innerText = lang.navPortal;
    document.getElementById('i18n-badge-global').innerText = lang.badgeGlobal;
    document.getElementById('i18n-hero-title').innerText = lang.heroTitle;
    document.getElementById('i18n-hero-subtitle').innerText = lang.heroSubtitle;
    document.getElementById('i18n-btn-track').innerText = lang.btnTrack;
    document.getElementById('i18n-btn-back').innerText = lang.btnBack;
    document.getElementById('i18n-title-services').innerText = lang.titleServices;
}