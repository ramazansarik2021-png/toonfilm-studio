// Verbindung zur Datenbank. Der "publishable key" darf öffentlich sein,
// Änderungen erlaubt die Datenbank nur angemeldeten Admins.
window.TF_URL='https://jjhlinlgcvlftqjfectt.supabase.co';
window.TF_KEY='sb_publishable_F9ZKMEAs-1S8iZen0KRdIA_XRAMhJkK';
window.tfClient=window.supabase?window.supabase.createClient(TF_URL,TF_KEY):null;
