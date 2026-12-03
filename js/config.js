const CONFIG = {
    API_BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000/api'
        : 'https://api.fasttrackexpress.com/api',

    // Supabase Public Keys (Safe for frontend client initialization)
    SUPABASE_URL: 'https://your-supabase-project.supabase.co',
    SUPABASE_ANON_KEY: 'your-public-anon-key',

    STORAGE_KEYS: {
        LANGUAGE: 'fasttrack_lang'
    }
};

// Initialize global Supabase browser client if keys are provided
if (window.supabase && CONFIG.SUPABASE_URL && !CONFIG.SUPABASE_URL.includes('your-supabase')) {
    window.supabaseClient = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
}