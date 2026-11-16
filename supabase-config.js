/* Konfigurasi Supabase untuk Main Online.
   Kunci "publishable" memang aman ditaruh di sisi klien. */
window.AW_SUPABASE = {
  url: 'https://dymwpttcrqjqgdbqpiyu.supabase.co',
  anonKey: 'sb_publishable_UXehNzYIjCqGpG4QKM0Z9g_QT7-k6Tv'
};

/* Opsional: server relay TURN bila voice tidak tersambung di jaringan tertentu.
   Contoh: window.AW_TURN=[{urls:'turn:alamat-turn:443',username:'USER',credential:'PASS'}]; */
window.AW_TURN=[];
