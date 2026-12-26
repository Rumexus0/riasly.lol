<div align="center">

<img src="app/icon.svg" alt="riasly logo" width="64" height="64" />

# riasly

**Aradığın her şey, burada.**

İçerik üreticileri ve oyuncular için açık kaynak, kendi sunucunda barındırılabilen **link-in-bio + güvenli dosya barındırma** platformu.

<p>
  <a href="README.md">English</a> ·
  <a href="README.tr.md"><strong>Türkçe</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/i18n-EN_%7C_TR-8B5CF6?style=flat-square" alt="i18n EN/TR" />
  <img src="https://img.shields.io/badge/Lisans-MIT-22C55E?style=flat-square" alt="MIT Lisansı" />
</p>

<p>
  <a href="#hızlı-başlangıç">Hızlı başlangıç</a> ·
  <a href="#özellikler">Özellikler</a> ·
  <a href="#komutlar">Komutlar</a> ·
  <a href="CONTRIBUTING.md">Katkı</a> ·
  <a href="SECURITY.md">Güvenlik</a>
</p>

</div>

---

Bu belge, İngilizce [README.md](README.md) için Türkçe özettir. Ayrıntılı mimari, dağıtım ve ortam değişkeni açıklamaları için ana belgeye bakabilirsiniz.

## Özellikler

| Alan | Kapsam |
| --- | --- |
| **Herkese Açık Profiller** (`/[handle]`) | Gradyanlar, özel imleç, efektler, video/görsel/ses arka planları, çoklu sekmeler |
| **Widget Merkezi** | YouTube, Spotify, SoundCloud, Twitch + Discord, GitHub, Telegram, Roblox, Steam/CS, Last.fm, hava durumu ve saat dilimi kartları (asla ham HTML kabul etmez) |
| **Dosya Barındırma** | Web kökü (`public/`) **dışında** saklanan, kota yönetimli (varsayılan 5 GB ücretsiz, limitsiz premium) ve `/api/files` / `/api/media` üzerinden sunulan dosyalar |
| **Discord Entegrasyonu** | Canlı durum kartı ("Oynuyor…") — opsiyonel gateway bot worker veya Lanyard yedeği |
| **Güvenlik & Kimlik Doğrulama** | Auth.js v5 (30 günlük kalıcı oturum çerezleri), e-posta doğrulama, TOTP 2FA + bcrypt yedek kodları, şifre sıfırlamada tüm oturumları iptal etme, anti-squat kullanıcı adı kuralları |
| **Çift Dil (i18n)** | %100 İngilizce ve Türkçe parite (`check:i18n` ile CI ve `prebuild` kontrolü) |

## Hızlı Başlangıç

**Gereksinimler:** Node.js ≥ 22.9 (`.nvmrc`: `24`) ve MySQL 8.

```bash
nvm use
cp .env.example .env    # en az DATABASE_URL ve AUTH_SECRET değerlerini girin
npm ci
npm run db:push         # veritabanı şemasını uygular
npm run templates:build # 65 yerel 4K şablon dosyasını üretir
npm run dev             # web sunucusu + Discord presence worker
```

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Next.js geliştirme sunucusu + Discord worker başlatır |
| `npm run build` | `prebuild` (`check:i18n`) + üretim derlemesi |
| `npm run check:i18n` | EN/TR sözlük paritesini ve ICU mesajlarını doğrular |
| `npm run lint` | ESLint kontrolü |
| `npm run test` | Vitest birim, güvenlik ve mimari testleri |
| `npm run typecheck` | TypeScript tip kontrolü (`tsc --noEmit`) |
| `npm run templates:verify` | 65 şablonun yerel renderlarını doğrular |

## Ücretsiz & Tam Özellikli Yayınlama (Docker / Oracle Cloud Always Free)

Tüm sistemler (MySQL 8, Next.js 15, Discord presence worker, disk dosya depolama, `ffmpeg-static` 4K render, otomatik HTTPS) tek sunucuda **sıfır kod değişikliğiyle** çalışır:

```bash
git clone https://github.com/Rumexus0/riasly.lol.git
cd riasly.lol
cp .env.example .env
# AUTH_SECRET, AUTH_URL, NEXT_PUBLIC_APP_URL, DOMAIN ve MYSQL_ROOT_PASSWORD doldurun
docker compose up -d --build
docker compose exec web npm run templates:build   # tek seferlik: 65 şablonu üretir
```

## Katkı & Güvenlik

- Katkı süreci ve kod kuralları için: [CONTRIBUTING.md](CONTRIBUTING.md) ve [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Güvenlik açıklarını **herkese açık issue olarak açmayın**; lütfen [SECURITY.md](SECURITY.md) üzerinden özel bildirin.

## Lisans

[MIT](LICENSE) — yalnızca kaynak kodu kapsar. Ad, logo ve üçüncü taraf varlıklar (Discord rozetleri, Mixkit/Wallhaven görselleri, Satoshi fontu, ffmpeg-static) kapsam dışıdır.
