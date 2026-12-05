# NomadAtlas — Seyahat Günlüğü ve Ülke Rehberi

Gezginlerin ülke ve şehirleri keşfettiği, gezi günlüğü tutup toplulukla paylaştığı, seyahat planı ve hazırlık listesi oluşturduğu bir web uygulaması.

> **Ders:** BLM22441 — Web Programlama · **Konu:** #14 Seyahat Günlüğü ve Ülke Rehberi · **Öğrenci No:** 2221221020
>
> **Canlı adres:** http://13.61.176.176 · Thymeleaf vitrini: http://13.61.176.176/vitrin

---

## İçindekiler

- [Özellikler](#özellikler)
- [Teknolojiler](#teknolojiler)
- [Mimari](#mimari)
- [Veritabanı](#veritabanı)
- [Güvenlik ve Erişim Kontrolü](#güvenlik-ve-erişim-kontrolü)
- [API Uç Noktaları](#api-uç-noktaları)
- [Kullanılan Dış API'ler](#kullanılan-dış-apiler)
- [Kurulum](#kurulum)
- [Canlıya Alma (AWS)](#canlıya-alma-aws)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Proje Yapısı](#proje-yapısı)
- [Ödev Kriterleri](#ödev-kriterleri)

---

## Özellikler

**Keşfet (ülke ve şehir rehberi)**
- Ülke → şehir → ilçe seçimi; popüler şehirler ve çevrim içi şehir arama
- Şehir sayfasında harita (Leaflet + OpenStreetMap), canlı hava durumu ve 7 günlük tahmin
- Wikipedia'dan şehre, bölgeye ve ülkeye özgü **yöresel yemekler** (Türkçe açıklamalarla)
- İstanbul'dan en ucuz uçuş fiyatları (Travelpayouts)

**Gezi günlükleri**
- Fotoğraflı günlük yazma, düzenleme, silme; *herkese açık* ya da *sadece bana özel*
- Topluluk akışı, arama, "En Yeni / En Beğenilen" sıralaması
- Günlüklere **beğeni** ve **yorum**
- Her herkese açık günlük için sunucu tarafında üretilen, paylaşılabilir sayfa (`/gunluk/{id}`)

**Seyahat planları**
- Hedef ülke ve tarihle plan oluşturma, düzenleme, silme; geri sayım
- Her plan için hazırlık listesi (yapılacaklar) ve ilerleme çubuğu

**Hesap**
- Kayıt / giriş (JWT), profil sayfası: gezilen ülkeler, istatistikler, sıradaki yolculuk, şifre değiştirme

**Yönetim paneli (sadece ADMIN)**
- Site istatistikleri; kullanıcıları listeleme, rol verme/alma, silme
- Tüm günlükleri (gizliler dahil) ve son yorumları görüp uygunsuz içeriği kaldırma

**Thymeleaf vitrini**
- `/vitrin` adresinde herkese açık günlüklerin sunucu tarafında render edilen vitrini ve `/gunluk/{id}` günlük detay sayfaları

---

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | Java 21, Spring Boot 3.3 (Web, Data JPA, Security, Thymeleaf) |
| Kimlik doğrulama | Spring Security + JWT (jjwt 0.12), BCrypt şifre özeti |
| Veritabanı | MySQL 8, Hibernate (JPA) |
| Sunucu tarafı sayfalar | Thymeleaf (ortak `layout` parçası, `site.css`) |
| Frontend | React 19, Vite, Axios, Leaflet |
| Derleme | Maven, npm |

---

## Mimari

```mermaid
flowchart TB
    U([Kullanıcı / Tarayıcı])

    subgraph FE["React (Vite)"]
        UI[Sayfalar ve bileşenler]
        AX["api.js (Axios)<br/>Authorization: Bearer token"]
    end

    subgraph BE["Spring Boot"]
        F[JwtAuthFilter]
        SC[SecurityConfig<br/>erişim kuralları]
        C[Controller katmanı]
        S[Service katmanı<br/>iş kuralları + sahiplik kontrolü]
        R[Repository katmanı<br/>Spring Data JPA]
        T[Thymeleaf şablonları]
    end

    DB[(MySQL)]
    EXT[[Dış API'ler<br/>Wikipedia, Open-Meteo,<br/>Travelpayouts, MyMemory ...]]

    U --> UI --> AX -->|JSON / REST| F --> SC --> C --> S --> R --> DB
    U -->|"/vitrin, /gunluk/{id}"| C --> T
    UI --> EXT
    S --> EXT
```

**Katmanlar**
- **Controller** (`controller/`): HTTP isteklerini karşılar, giriş yapan kullanıcıyı `@AuthenticationPrincipal` ile alır, işi servise devreder.
- **Service** (`service/`): İş kuralları burada. Örneğin bir günlüğü sadece sahibi ya da yönetici değiştirebilir; plan silinince hazırlık maddeleri de silinir.
- **Repository** (`repository/`): Spring Data JPA arayüzleri; sorgular metot adlarından türetilir, toplu sayımlar için `@Query` kullanılır.
- **Model** (`model/`): JPA varlıkları (tablolar).

---

## Veritabanı

6 tablo, tümü JPA varlıklarından (`spring.jpa.hibernate.ddl-auto=update`) otomatik oluşur.

```mermaid
erDiagram
    USERS ||--o{ TRAVEL_JOURNALS : yazar
    USERS ||--o{ COMMENTS : yazar
    USERS ||--o{ TRIP_PLANS : olusturur
    USERS ||--o{ JOURNAL_LIKES : begenir
    TRAVEL_JOURNALS ||--o{ COMMENTS : alir
    TRAVEL_JOURNALS ||--o{ JOURNAL_LIKES : alir
    TRIP_PLANS ||--o{ TODO_ITEMS : icerir

    USERS {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar password "BCrypt"
        varchar role "USER | ADMIN"
    }
    TRAVEL_JOURNALS {
        bigint id PK
        varchar title
        varchar country_name
        varchar city
        varchar notes
        varchar photo_url
        date visit_date
        bit is_public
        bigint user_id FK
    }
    COMMENTS {
        bigint id PK
        varchar content
        datetime created_at
        bigint user_id FK
        bigint journal_id FK
    }
    JOURNAL_LIKES {
        bigint id PK
        bigint user_id FK "UK(user_id, journal_id)"
        bigint journal_id FK
        datetime created_at
    }
    TRIP_PLANS {
        bigint id PK
        varchar title
        varchar target_country
        date planned_date
        bigint user_id FK
    }
    TODO_ITEMS {
        bigint id PK
        varchar task
        bit completed
        bigint trip_plan_id FK
    }
```

**İlişkiler**
- **Bire-çok:** Bir kullanıcının birden çok günlüğü, planı ve yorumu olur; bir günlüğün birden çok yorumu, bir planın birden çok hazırlık maddesi olur.
- **Çoka-çok:** Kullanıcı ↔ Günlük ilişkisi `journal_likes` ara tablosuyla kurulur. `(user_id, journal_id)` benzersiz kısıtı aynı günlüğün iki kez beğenilmesini engeller.
- **Silme sırası:** Yabancı anahtarlar yüzünden önce bağlı kayıtlar silinir (ör. günlük silinirken önce yorumları ve beğenileri). Bu işlemler `@Transactional` ile tek işlem olarak yapılır.

---

## Güvenlik ve Erişim Kontrolü

- **Kimlik doğrulama:** Giriş başarılı olunca backend HMAC-SHA256 ile imzalı bir **JWT** üretir (24 saat geçerli). React bunu her isteğe `Authorization: Bearer <token>` başlığıyla ekler. Sunucu oturum tutmaz (stateless).
- **Şifreler** veritabanında düz metin değil **BCrypt** özeti olarak saklanır; hiçbir API yanıtında dönmez.
- **Rol** istemciden alınmaz: kayıt olan herkes `USER` olur. İlk yönetici sunucu ayarlarından (`app.admin.*`) oluşturulur. `JwtAuthFilter` rolü her istekte veritabanından okur; bu yüzden yetki değişikliği ya da hesap silme token'ın süresi dolmadan hemen geçerli olur.
- **Sahiplik kontrolü** servis katmanında yapılır: başkasının günlüğünü veya planını değiştirmeye çalışan kullanıcı `403` alır.
- CSRF koruması kapalıdır (token cookie'de değil başlıkta taşındığı için gerekmez). CORS sadece tanımlı frontend adreslerine açıktır.

| İşlem | Ziyaretçi | USER | ADMIN |
|---|:-:|:-:|:-:|
| Ülke/şehir rehberi, herkese açık günlükler, Thymeleaf vitrini | ✅ | ✅ | ✅ |
| Günlük/plan oluşturma, yorum, beğeni, profil | ❌ 401 | ✅ | ✅ |
| Başkasının günlüğünü/planını düzenleme ve silme | ❌ | ❌ 403 | ✅ (günlük) |
| Başkasının gizli günlüğünü görme | ❌ | ❌ 404 | ✅ |
| Yönetim paneli (`/api/admin/**`) | ❌ 401 | ❌ 403 | ✅ |

---

## API Uç Noktaları

Temel adres: `http://localhost:8081/api` · 🔓 giriş gerekmez · 🔒 giriş gerekir · 👑 sadece ADMIN

| Metot | Adres | Açıklama | |
|---|---|---|---|
| POST | `/auth/register` | Kayıt; `{ token, user }` döner | 🔓 |
| POST | `/auth/login` | Giriş; `{ token, user }` döner | 🔓 |
| GET | `/auth/me` | Token'daki kullanıcı | 🔒 |
| GET | `/journals/public` | Herkese açık günlükler (beğeni/yorum sayılarıyla) | 🔓 |
| GET | `/journals/popular?limit=5` | En çok beğenilen günlükler | 🔓 |
| GET | `/journals/me` | Kendi günlüklerim (gizliler dahil) | 🔒 |
| POST · PUT · DELETE | `/journals`, `/journals/{id}` | Günlük oluştur / güncelle / sil (sahibi) | 🔒 |
| POST | `/journals/{id}/like` | Beğen / beğeniyi geri al | 🔒 |
| GET | `/comments/journal/{journalId}` | Günlüğün yorumları | 🔓 |
| POST · DELETE | `/comments?journalId=`, `/comments/{id}` | Yorum ekle / sil (yazan, günlük sahibi ya da admin) | 🔒 |
| GET · POST · PUT · DELETE | `/plans/me`, `/plans`, `/plans/{id}` | Seyahat planları (sahibi) | 🔒 |
| GET · POST · PUT · DELETE | `/todos/plan/{planId}`, `/todos?planId=`, `/todos/{id}/toggle`, `/todos/{id}` | Hazırlık maddeleri | 🔒 |
| GET | `/profile/me` | Profil ve istatistikler | 🔒 |
| PUT | `/profile/password` | Şifre değiştir | 🔒 |
| GET | `/countries/{name}` | Ülke bilgisi (Open-Meteo geocoding üzerinden) | 🔓 |
| GET | `/flights/cheapest` | En ucuz uçuş fiyatları (Travelpayouts) | 🔓 |
| GET | `/admin/stats`, `/admin/users`, `/admin/journals`, `/admin/comments` | Yönetim listeleri | 👑 |
| PUT | `/admin/users/{id}/role` | Rol değiştir (`USER` / `ADMIN`) | 👑 |
| DELETE | `/admin/users/{id}`, `/admin/journals/{id}`, `/admin/comments/{id}` | Kullanıcı (tüm içeriğiyle) / günlük / yorum sil | 👑 |

**Thymeleaf sayfaları:** `GET /vitrin` (vitrin; yerelde `/` da çalışır) · `GET /gunluk/{id}` (günlük detayı; gizliyse 404 sayfası)

Hatalar her zaman `{ "error": "Türkçe açıklama" }` biçiminde döner.

---

## Kullanılan Dış API'ler

| Servis | Nerede | Ne için |
|---|---|---|
| [Open-Meteo](https://open-meteo.com) Geocoding + Forecast | Backend + React | Şehir/ülke konumu, bölge bilgisi, hava durumu |
| [Wikipedia](https://www.wikipedia.org) (TR/EN) ve [Wikidata](https://www.wikidata.org) | React | Yöresel yemekler, şehir açıklamaları, ilçeler |
| [Travelpayouts / Aviasales](https://www.travelpayouts.com) | Backend | En ucuz uçuş fiyatları (token gerekir) |
| [MyMemory](https://mymemory.translated.net) | React | İngilizce yemek açıklamalarının Türkçe çevirisi |
| [OpenStreetMap](https://www.openstreetmap.org) + Leaflet | React | Harita |
| [flagcdn](https://flagcdn.com) | React | Ülke bayrakları |
| [country-state-city](https://www.npmjs.com/package/country-state-city) | React | Ülke, il ve şehir listeleri |

Dış API yanıtları tarayıcıda (`localStorage`) önbelleğe alınır; böylece aynı şehir ikinci kez açıldığında istek atılmaz.

---

## Kurulum

### Gereksinimler
- JDK 21
- Maven (ya da IntelliJ / VS Code'un yerleşik Maven'ı)
- Node.js 20+
- MySQL 8

### 1. Veritabanı

```sql
CREATE USER 'seyahat_user'@'localhost' IDENTIFIED BY '1234';
GRANT ALL PRIVILEGES ON seyahat_db.* TO 'seyahat_user'@'localhost';
```

`seyahat_db` veritabanı ve tablolar uygulama ilk açıldığında otomatik oluşturulur.

### 2. Gizli ayarlar

`backend/src/main/resources/application-secrets.properties` dosyasını oluşturun. Bu dosya `.gitignore`'dadır ve commit'lenmez:

```properties
# JWT imza anahtarı: en az 32 karakterlik rastgele bir metin
app.jwt.secret=buraya-en-az-32-karakterlik-rastgele-bir-anahtar

# İlk yönetici hesabı (uygulama açılırken yoksa oluşturulur)
app.admin.username=admin
app.admin.password=guclu-bir-sifre

# İsteğe bağlı: uçuş fiyatları için Travelpayouts API token'ı
travelpayouts.token=
```

### 3. Backend

```bash
cd backend
mvn spring-boot:run
```

Backend `http://localhost:8081` adresinde açılır. Thymeleaf vitrini: `http://localhost:8081/vitrin`.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

React uygulaması `http://localhost:5173` adresinde açılır.

İsteğe bağlı olarak `frontend/.env.example` dosyasını `frontend/.env.local` olarak kopyalayıp `VITE_MYMEMORY_EMAIL` değerini doldurun. Bu, çeviri servisinin günlük ücretsiz kotasını artırır.

---

## Canlıya Alma (AWS)

Tüm sistem tek bir **AWS EC2** sunucusunda **Docker Compose** ile çalışır:

```mermaid
flowchart LR
    B([Tarayıcı]) -->|HTTP :80| N
    subgraph EC2["AWS EC2 (Ubuntu + Docker)"]
        N["web: Nginx<br/>React derlemesi"] -->|"/api, /vitrin, /gunluk"| S["backend: Spring Boot<br/>Java 21"]
        S --> D[("db: MySQL 8.4<br/>kalıcı volume")]
    end
```

- **web** — React uygulaması derlenip Nginx ile sunulur; `/api`, `/vitrin`, `/gunluk` istekleri backend'e iletilir. React ve API aynı adreste olduğu için CORS gerekmez.
- **backend** — `backend/Dockerfile` ile Maven içinde derlenir, sadece JRE içeren küçük bir imajla çalışır.
- **db** — MySQL verisi `db-data` volume'ünde durur; konteynerler yeniden kurulsa da veriler kalır.
- Tüm şifreler sunucudaki `.env` dosyasından gelir (örnek: [`deploy/.env.example`](deploy/.env.example)); git'e girmez.

**Adımlar**

1. AWS'de Ubuntu 24.04 EC2 sunucusu açın (`t3.micro`, 20 GB disk). Güvenlik grubunda **22 (SSH, sadece kendi IP'niz)** ve **80 (HTTP, herkes)** açık olsun; `.pem` anahtarını indirin.
2. Sunucuyu bir kez hazırlayın (swap + Docker):
   ```bash
   scp -i anahtar.pem deploy/server-setup.sh ubuntu@SUNUCU_IP:
   ssh -i anahtar.pem ubuntu@SUNUCU_IP 'bash server-setup.sh'
   ```
3. Rastgele güçlü şifrelerle canlı ayar dosyasını üretin (`deploy/.env.production`, git'e girmez):
   ```bash
   bash deploy/make-env.sh http://SUNUCU_IP
   ```
4. Gönderin ve başlatın (her güncellemede yalnızca bu adım tekrarlanır):
   ```bash
   bash deploy/deploy.sh ubuntu@SUNUCU_IP anahtar.pem
   ```

Kayıtları izlemek için sunucuda: `cd ~/nomadatlas/app && docker compose -p nomadatlas logs -f backend`

---

## Ortam Değişkenleri

Bulutta (deploy) dosya yerine ortam değişkenleri kullanılır:

| Değişken | Taraf | Açıklama | Varsayılan |
|---|---|---|---|
| `JWT_SECRET` | Backend | JWT imza anahtarı (≥ 32 karakter) | — (yoksa geçici anahtar) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_EMAIL` | Backend | İlk yönetici hesabı | — |
| `CORS_ORIGINS` | Backend | İzin verilen frontend adresleri (virgülle) | `http://localhost:5173` |
| `FRONTEND_URL` | Backend | Thymeleaf sayfalarındaki React bağlantısı | `http://localhost:5173` |
| `TRAVELPAYOUTS_TOKEN` | Backend | Uçuş fiyatı API token'ı | — |
| `SPRING_DATASOURCE_URL` / `_USERNAME` / `_PASSWORD` | Backend | Veritabanı bağlantısı | `application.properties` |
| `VITE_API_URL` | Frontend (derleme) | Backend API adresi | `http://localhost:8081/api` |
| `VITE_MYMEMORY_EMAIL` | Frontend (derleme) | Çeviri kotası için e-posta | — |

---

## Proje Yapısı

```
docker-compose.yml     db + backend + web konteynerleri
deploy/                server-setup.sh, make-env.sh, deploy.sh, .env.example

backend/Dockerfile     Maven ile derleme → JRE ile çalıştırma
backend/src/main/
├── java/com/seyahat/
│   ├── config/        SecurityConfig, ApiExceptionHandler, AdminInitializer
│   ├── security/      JwtService, JwtAuthFilter, AuthUser
│   ├── controller/    REST controller'lar + HomeController (Thymeleaf)
│   ├── service/       İş kuralları ve yetki kontrolleri
│   ├── repository/    Spring Data JPA arayüzleri
│   └── model/         JPA varlıkları (6 tablo)
└── resources/
    ├── templates/     index.html, journal.html, fragments/layout.html, error/404.html
    ├── static/css/    site.css
    └── application.properties

frontend/
├── Dockerfile         Node ile derleme → Nginx ile sunma
├── nginx.conf         Statik dosyalar + /api yönlendirmesi
├── scripts/           split-cities.mjs (şehir verisini ülke başına dosyalara böler)
└── src/
    ├── api.js         Axios örneği, JWT ekleme, oturum yönetimi
    ├── App.jsx        Menü ve sayfa geçişleri
    ├── components/    Journals, Plans, Profile, Admin, CountryGuide, DestinationDetail ...
    └── utils/         destinationService.js (dış API'ler ve önbellek)
```

---

## Ödev Kriterleri

| Kriter | Karşılığı |
|---|---|
| **Veritabanı** (≥ 5 tablo, ilişkiler, CRUD) | 6 tablo; bire-çok ve çoka-çok (`journal_likes`) ilişkiler; günlük, plan, madde ve yorum için tam CRUD |
| **Spring Boot** (JDK 19+, Controller/Service) | Spring Boot 3.3, Java 21; Controller → Service → Repository katmanları |
| **React + Thymeleaf** | React SPA (Keşfet, Günlükler, Planlar, Profil, Yönetim) + Thymeleaf vitrin ve günlük detay sayfaları |
| **API entegrasyonu** | Open-Meteo, Wikipedia/Wikidata, Travelpayouts, MyMemory, OpenStreetMap |
| **Güvenlik / yetkilendirme** | JWT, BCrypt, rol tabanlı erişim (USER/ADMIN), servis katmanında sahiplik kontrolü |
| **Bulut** | http://13.61.176.176 — AWS EC2 (eu-north-1) üzerinde Docker Compose (MySQL + Spring Boot + Nginx/React) — bkz. [Canlıya Alma](#canlıya-alma-aws) |
| **Git** | Anlamlı, İngilizce commit mesajlarıyla ilerleyen geçmiş |
