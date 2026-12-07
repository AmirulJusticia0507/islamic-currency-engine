# Deploy dashboard ke Vercel

## Konfigurasi project

- **Root Directory:** `frontend-dashboard`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

Tambahkan environment variable `VITE_API_URL` dengan URL publik backend dan prefix `/api`, misalnya `https://api.example.com/api`, lalu deploy ulang. Tanpa variabel ini, dashboard menggunakan `/api` pada domain yang sama.

Vercel hanya meng-host dashboard statis dalam konfigurasi ini. Backend saat ini memanggil `listen()` dan melakukan koneksi serta sinkronisasi database saat startup; SQLite lokal tidak persisten di serverless. Host backend secara terpisah pada layanan Node yang persisten, gunakan PostgreSQL/CockroachDB terkelola, dan atur CORS backend untuk mengizinkan domain dashboard Vercel.

## PWA

Dashboard menyediakan web manifest, ikon, dan service worker yang memperbarui aset aplikasi. Service worker hanya melakukan precache file hasil build; permintaan API dan data autentikasi tidak disimpan offline.
