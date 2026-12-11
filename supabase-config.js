/**
 * Supabase Configuration Module
 * គ្រប់គ្រងការភ្ជាប់ទៅកាន់ Supabase ដោយស្វ័យប្រវត្តិ ឬប្រើប្រាស់ LocalStorage ជាជំនួយ
 */
const SUPABASE_STORAGE_KEYS = {
    URL: 'nlg_supabase_url',
    KEY: 'nlg_supabase_key'
};
// ដាក់តម្លៃពិតរបស់ Supabase ចូលទៅក្នុង localStorage
localStorage.setItem(
  SUPABASE_STORAGE_KEYS.URL,
  'https://lggykgivpkqugvvmswcv.supabase.co'
);

localStorage.setItem(
  SUPABASE_STORAGE_KEYS.KEY,
  'lggykgivpkqugvvmswcv'
);

let supabaseClient = null;

function initSupabaseClient() {
    const savedUrl = localStorage.getItem(SUPABASE_STORAGE_KEYS.URL) || '';
    const savedKey = localStorage.getItem(SUPABASE_STORAGE_KEYS.KEY) || '';

    if (savedUrl && savedKey && typeof window.supabase !== 'undefined') {
        try {
            supabaseClient = window.supabase.createClient(savedUrl, savedKey);
            updateSyncBadge(true, 'Supabase Cloud Connected');
            return supabaseClient;
        } catch (err) {
            console.error('Supabase Init Error:', err);
            updateSyncBadge(false, 'Local Mode (Offline)');
        }
    } else {
        updateSyncBadge(true, 'Local Storage Active');
    }
    return null;
}

function updateSyncBadge(isConnected, label) {
    const badge = document.getElementById('sync-status-badge');
    if (!badge) return;
    badge.innerHTML = `<i class="fa-solid fa-circle"></i> ${label}`;
    badge.style.color = isConnected ? '#00f59b' : '#ff007f';
}

// Initialize on load
window.addEventListener('DOMContentLoaded', () => {
    initSupabaseClient();
});
