# Deploy dashboard ke Vercel

## Konfigurasi project

- **Root Directory:** `frontend-dashboard`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

Tambahkan environment variable `VITE_API_URL` dengan URL publik backend dan prefix `/api`, misalnya `https://api.example.com/api`, pada environment Production (dan Preview bila diperlukan), lalu deploy ulang. Nilainya menjadi bagian bundle publik, jadi jangan pernah menaruh secret di variabel `VITE_*`.

Vercel hanya meng-host dashboard statis dalam konfigurasi ini. Backend saat ini memanggil `listen()` dan melakukan koneksi serta sinkronisasi database saat startup; SQLite lokal tidak persisten di serverless. Host backend secara terpisah pada layanan Node yang persisten, gunakan PostgreSQL/CockroachDB terkelola, lalu isi `CORS_ORIGINS` backend dengan origin dashboard (contoh `https://nama-project.vercel.app`). Daftar variabel backend lengkap ada di `backend-core/.env.example`; salin sebagai `.env` untuk lokal atau masukkan nilainya ke pengaturan environment platform backend.

Untuk backend production, set `NODE_ENV=production`, `DB_DIALECT=postgres`, kredensial database, `JWT_SECRET`, `CURRENCY_SECRET_KEY`, path kunci RSA, `CORS_ORIGINS`, dan `PORT` sesuai penyedia. Gunakan secret acak yang berbeda untuk JWT dan HMAC; simpan pasangan RSA persisten sebagai secret/file platform agar kunci tanda tangan tidak berubah saat restart. Jangan commit `.env` atau private key.

## PWA

Dashboard menyediakan web manifest, ikon, dan service worker yang memperbarui aset aplikasi. Service worker hanya melakukan precache file hasil build; permintaan API dan data autentikasi tidak disimpan offline.
