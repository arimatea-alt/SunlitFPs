# SUNLIT GREENHOUSE — 3D Roguelike Web FPS

Game First-Person Shooter (FPS) 3D bergaya **Roguelike** berlatar rumah kaca raksasa bermandikan cahaya matahari. Dibangun dengan **HTML, CSS, JavaScript, dan Three.js** tanpa proses build, siap di-upload ke GitHub dan dimainkan langsung lewat **GitHub Pages**.

## Fitur Utama
- **Map Greenhouse Procedural Noise (112×112)**:
  - **Lantai Marmer Mengkilap (PBR)**: Menggunakan 2D fBm Procedural Noise untuk tekstur urat marmer, roughness map, bump map, dan `clearcoat` tinggi yang memantulkan cahaya langit & matahari.
  - **Kaca Rumah Kaca Realistis**: Dinding dan atap menggunakan `MeshPhysicalMaterial` dengan `PMREM` sky environment map, refleksi matahari, rangka baja konservatori, dan tekstur kelembapan kaca halus.
  - **Tata Letak Organik Procedural Noise**: Penempatan planter, peti kayu, pilar, serta variasi warna dan ukuran pepohonan/bunga digenerasi dengan fBm noise.
- **Musuh Memakai Senjata yang Sama**:
  - Model 3D **Assault Rifle** dan **Shotgun** yang sama dipasang di tangan musuh lengkap dengan animasi recoil, muzzle flash, dan pola tembak masing-masing (burst Rifle untuk Trooper/Heavy, spread 5 pellet Shotgun jarak dekat untuk Rusher).
- **Sistem FPS Roguelike**:
  - Musuh yang kalah menjatuhkan **EXP Orb** dengan efek **Magnet**.
  - Naik level membuka **3 kartu upgrade acak** (`1` / `2` / `3` atau klik) dari 10 upgrade stackable (*Hollow Point*, *Overclocked Trigger*, *Vitality Bloom*, *Wind Runner*, *Deadeye Precision*, *Siphon Rounds*, *Botanical Magnet*, *Extended Mag*, *Split Barrel*, *Thorn Armor*).

## Cara Upload & Main via GitHub Pages (GitHub Web Mode)
1. Buat repository baru di [GitHub](https://github.com/new) (set ke **Public**).
2. Upload seluruh file di folder ini (`index.html`, `style.css`, `game.js`, `README.md`) ke root branch `main`.
3. Buka **Settings** → **Pages**, pilih **Deploy from a branch** → branch `main` → folder `/ (root)` → klik **Save**.
4. Buka link `https://<username>.github.io/<nama-repo>/` untuk langsung bermain di browser.
