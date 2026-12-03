
"use strict";

const CONFIG = {
    API_BASE_URL:
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1"
            ? "http://localhost:5000/api"
            : "https://fasttrack-backend-i4zi.onrender.com/api",

    SUPABASE_URL: "YOUR_ACTUAL_SUPABASE_URL",

    SUPABASE_ANON_KEY: "YOUR_ACTUAL_SUPABASE_ANON_KEY",

    STORAGE_KEYS: {
        LANGUAGE: "fasttrack_lang"
    }
};

if (
    window.supabase &&
    CONFIG.SUPABASE_URL &&
    CONFIG.SUPABASE_ANON_KEY &&
    !CONFIG.SUPABASE_URL.includes("YOUR_ACTUAL") &&
    !CONFIG.SUPABASE_ANON_KEY.includes("YOUR_ACTUAL")
) {
    window.supabaseClient = window.supabase.createClient(
        CONFIG.SUPABASE_URL,
        CONFIG.SUPABASE_ANON_KEY
    );
}