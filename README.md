# YukNazorat — transport va logistika boshqaruv tizimi

## Havolalar

- GitHub repository: https://github.com/bahriddinkamolitdinov998-droid/hackathon
- Deploy qilingan ilova: https://hackathon-nine-smoky.vercel.app
- Swagger hujjatlari: https://hackathon-nine-smoky.vercel.app/api-docs

## Muammo, kim uchun va yechim

Kichik logistika kompaniyalarida yuk buyurtmalari ko'pincha Excel yoki chatlarda yuritiladi. Natijada qaysi yuk qaysi mashinaga biriktirilgani, mashina sig'imi yetarlimi va yetkazib berish holati noma'lum bo'lib qoladi.

**Kim uchun:** dispatchyerlar, logistika menejerlari va avtopark boshqaruvchilari.

**Yechim:** yuklar va transport vositalari bitta tizimda bog'lanadi. Har bir yuk mashinaga biriktiriladi, uning og'irligi mashina sig'imi bilan solishtiriladi, holati (kutilmoqda / yo'lda / yetkazilgan) boshqariladi. Ro'yxat, filtr, qidiruv, statistika, tun/kunduz rejimi, CSV eksport va mobil mos interfeys mavjud.

## Texnologiyalar

- Frontend: React 19 + Vite 8 (hash routing, fetch API)
- Backend: Express 5 + Joi + cors + dotenv (avvalgi `lesson-dars-one` loyihasidagi uslub: `controllers`, `routes`, `model`, `validation`, Swagger hujjatlari)
- Ma'lumotlar bazasi: MongoDB + Mongoose (`lesson-dars-one` dagi `MONGO_URL`), kolleksiyalar: `vehicles`, `shipments`; `shipments.vehicleId` → `vehicles._id`
- Hujjatlar: `/api-docs` (Swagger UI)
- Test: `node:test` (model qatlami stublanadi, MongoDB talab qilmaydi), lint: ESLint

Backend tuzilmasi:

```text
server/
  index.js                    # dotenv + server ishga tushirish
  app.js                      # middleware, route va xato handling
  db.js                       # MongoDB ulanish, requireDb va seed
  errors.js                   # HttpError + markazlashtirilgan xato javobi
  controllers/*.controller.js # biznes mantiq va try/catch wrapper
  routes/*Route.js            # Joi validatsiyasi + Swagger izohlari
  model/*Schema.js            # ma'lumotlar bazasi bilan ishlash
  validation/*Validation.js   # Joi sxemalari
  middleware/validation.js    # validationShchema
```

## Ishga tushirish

Talab: Node.js 20+ va `lesson-dars-one` dagi MongoDB ulanish satri (`MONGO_URL`).

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001/api
- Swagger hujjatlari: http://localhost:3001/api-docs
- Postman importi uchun spec: http://localhost:3001/api-docs/swagger.json
- Tayyor Postman kolleksiyasi: `postman/YukNazorat.postman_collection.json`
- `npm run dev` server va frontendni birga ishga tushiradi; Vite `/api` so'rovlarini serverga proxy qiladi.

Boshqa buyruqlar:

```bash
npm test          # API testlari
npm run lint      # kod tekshiruvi
npm run build     # frontend build (dist/)
npm start         # API + tayyor frontendni bitta portda ishga tushiradi
```

## So'nggi nuqtalar (REST API)

Barcha javoblar JSON. Ro'yxat va obyekt javoblari `{ "data": ... }` shaklida, xatolar `{ "error": "..." }` shaklida.

| Usul | Manzil | Tavsif |
| --- | --- | --- |
| GET | `/api/health` | Server holati |
| GET | `/api/stats` | Boshqaruv paneli raqamlari |
| GET | `/api/vehicles?status=available` | Mashinalar ro'yxati (filtr: `status`) |
| GET | `/api/vehicles/:id` | Bitta mashina |
| POST | `/api/vehicles` | Mashina yaratish (201) |
| PUT | `/api/vehicles/:id` | Mashinani tahrirlash |
| DELETE | `/api/vehicles/:id` | Mashina o'chirish (204) |
| GET | `/api/shipments?status=pending&vehicleId=1&q=toshkent` | Yuklar ro'yxati (filtr va qidiruv) |
| GET | `/api/shipments/:id` | Bitta yuk |
| POST | `/api/shipments` | Yuk yaratish (201) |
| PUT | `/api/shipments/:id` | Yukni tahrirlash |
| PATCH | `/api/shipments/:id` | Faqat holatni o'zgartirish |
| DELETE | `/api/shipments/:id` | Yuk o'chirish (204) |

Mashina yaratish namunasi:

```json
{
  "name": "Mercedes Actros",
  "plate": "01A123AA",
  "driver": "Aziz Karimov",
  "capacityKg": 24000,
  "status": "available"
}
```

Yuk yaratish namunasi:

```json
{
  "cargo": "Elektronika",
  "weightKg": 8500,
  "fromCity": "Toshkent",
  "toCity": "Samarqand",
  "vehicleId": 1,
  "status": "pending"
}
```

Status kodlari: `200` muvaffaqiyatli ko'rish/yangilash, `201` yaratish, `204` o'chirish, `400` noto'g'ri ma'lumot, `404` topilmadi, `409` biznes qoidasi yoki takroriy qiymat, `413` katta so'rov, `500` server xatosi.

Validatsiya xatosi namunasi:

```json
{
  "error": "Kiritilgan ma'lumotlar noto'g'ri",
  "details": { "capacityKg": "Sig'im musbat butun son bo'lishi kerak" }
}
```

## Biznes qoidalari

- Mashinaga biriktirilgan faol (yetkazilmagan) yuklarning jami og'irligi uning sig'imidan oshmasligi kerak. Buzilsa `409` qaytariladi.
- `maintenance` holatidagi mashinaga yangi faol yuk biriktirib bo'lmaydi.
- Faol yuklari bor mashinani ta'mirlash holatiga o'tkazish yoki sig'imini kamaytirib qo'yish mumkin emas.
- Yuk o'chirilmagan mashina o'chirilmaydi (kontrollerdagi bog'liqlik tekshiruvi).
- Og'irlik va sig'im faqat musbat butun son; davlat raqami takrorlanmaydi; shahar va yuk nomlari majburiy.

## Konfiguratsiya

`.env` fayli gitignore qilingan; ulanish satri faqat u yerda saqlanadi:

```env
PORT=3001
MONGO_URL=mongodb+srv://user:password@cluster.mongodb.net/yuknazorat
SEED_DB=true
CORS_ORIGIN=*
```

Boshlang'ich namuna: 15 ta mashina va 10 ta yuk. `SEED_DB=false` qilib qo'ysangiz namuna ma'lumotlari qo'shilmaydi. `CORS_ORIGIN` vergul bilan ajratilgan manzillar ro'yxati yoki `*`.

Agar `MONGO_URL` ga ulanib bo'lmasa (masalan, Atlas IP ruxsat bermasa), server avtomatik ravishda mahalliy SQLite fayliga (`data/logistics.db`) o'tadi va API `503` qaytarmay ishlaydi. Konsolda `MongoDB unavailable, local DB is used` xabari chiqadi.

## Deploy

**Vercel:** `vercel.json` va `api/index.js` qo'shilgan. Vercel `npm run build` bilan frontendni yig'adi, `/api/*` so'rovlarini Express funksiyasiga yuboradi. Platforma Environment Variables qismiga `MONGO_URL` va `CORS_ORIGIN` (Vercel domeni) qo'shish kerak; `.env` deployga kirmaydi.

**Node server:** `npm ci && npm run build && npm start` — bitta jarayon ham API, ham `dist/` frontendni xizmat qiladi (Render/Railway/Fly.io uchun qulay).

Deploy qilingan havola topshirishda qo'shiladi.
