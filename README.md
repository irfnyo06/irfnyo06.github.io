# Portfolio Irfan Hakimi

Laman portfolio statik: HTML, CSS dan JavaScript biasa, tanpa build. Gaya diilhamkan oleh monopo.vn.

Laman: https://irfnyo06.github.io/portfolio/ · Repo: https://github.com/irfnyo06/portfolio

## Struktur fail

```
Portfolio/
├── index.html                 Semua kandungan laman
├── README.md
└── assets/
    ├── css/
    │   ├── tokens.css         Warna, saiz teks, jarak, gerakan
    │   ├── base.css           Reset, tipografi, animasi masuk
    │   ├── components.css     Kursor, header, butang pil, lencana, cincin 3D
    │   └── sections.css       Hero, kerja, manifesto, tiang, galeri, tentang, hubungi
    ├── js/
    │   ├── hero-shader.js     Latar cecair + bebola kaca di hero (WebGL)
    │   └── main.js            Skrol licin, animasi, manifesto, galeri, kursor
    └── img/
        ├── irfan.jpg          Foto profil (bahagian About)
        ├── irfan-floor.jpg    Gambar penuh (bahagian Approach)
        ├── irfan-stool.jpg    Potret berblazer (Contact)
        ├── irfan-portrait.jpg Potret tutup muka (Manifesto)
        ├── moment-*.jpg       Tiga gambar galeri jubin INNOCOM2026 (booth, team, presenting)
        └── projects/          Tangkapan skrin projek
            ├── banner-laserar.jpg, banner-firodos.jpg, banner-duit.jpg   Banner kad projek (karusel Work)
            ├── laserar-wide.jpg, duit-wide.jpg   Gambar lebar (simpanan)
            ├── laserar*.jpg, duit*.jpg, firodos-rally*.jpg   Gambar segi empat (galeri jubin)
            ├── laserar/   Skrin app LaserAR satu demi satu (galeri seret)
            ├── duit/      Skrin app Duit satu demi satu
            └── firodos/   Screenshot game Firodos Rally
```

Pustaka luar (CDN): fon Poppins (Google Fonts) dan Lenis untuk skrol licin. Kalau tiada internet, laman tetap jalan dengan skrol biasa.

## Cara jalankan

Buka melalui server:

- XAMPP: hidupkan Apache, buka `http://localhost/Portfolio/`
- Atau: `C:\xampp\php\php.exe -S localhost:8080` dalam folder ini, buka `http://localhost:8080/`

## Letak gambar

| Gambar | Simpan sebagai | Kemudian |
|---|---|---|
| Foto anda | `assets/img/irfan.jpg` | Keluar sendiri di bahagian Tentang |
| LaserAR | `assets/img/projects/laserar.jpg`, `laserar-2.jpg`, `laserar-3.jpg` | Sudah ada (screenshot app daripada banner INNOCOM2026) |
| Duit | `assets/img/projects/duit.jpg`, `duit-2.jpg` | Sudah ada (screenshot daripada duit-app-a2d78.web.app) |
| Gambar penuh (bahagian Approach) | `assets/img/beyond.jpg` | Tukar `src` dalam `.beyond__media` |
| Galeri jubin | mana-mana | Ganti `<figure class="tile ph …">` dengan `<figure class="tile"><img src="…" alt=""></figure>` |

## Kemas kini teks

Semua teks laman dalam Bahasa Inggeris, terus dalam `index.html`.
