# Second Hand.Markowa odzież. — сайт-визитка (PL)

Статический лендинг на польском языке для магазина **Second Hand.Markowa odzież.** (`ul. Karmelicka 18/u8, 31-128 Kraków`).

## Файлы

- `index.html` — разметка всех секций (`#start`, `#o-sklepie`, `#asortyment`, `#zdjecia`, `#opinie`, `#kontakt`, `#pytania`), JSON-LD `ClothingStore`, лайтбокс галереи.
- `styles.css` — адаптивные стили (мобильные, планшеты, десктоп) с поддержкой `prefers-reduced-motion`.
- `script.js` — статус «Otwarte / Zamknięte» по времени `Europe/Warsaw`, подсветка текущего дня, мобильное меню, копирование адреса, лайтбокс, форма отзывов (`localStorage`) и плавное появление блоков.

## Основные данные на сайте

- **График работы** (задан вручную владельцем):
  - Poniedziałek–Piątek: `11:00–17:30`
  - Sobota: `10:30–15:30`
  - Niedziela: `Zamknięte`
- **Адрес:** `ul. Karmelicka 18/u8, 31-128 Kraków`
- **Телефон:** `+48 577 536 228`
- **Instagram:** [@sekond_hand_taniaodziez_krakow](https://www.instagram.com/sekond_hand_taniaodziez_krakow/)

## Фотографии

Все сгенерированные ИИ изображения удалены. Вместо них на странице размещены:

- **10 реальных фотографий**, загруженных владельцем в профиль Google Maps (первые 3 также показаны в триптихе первого экрана; все 10 открываются в лайтбоксе).
- **1 фото фасада** дома `ul. Karmelicka 18` из Google Street View (июнь 2025) в блоке контактов.
- Ссылка на полную галерею из **31 фото** в Google Maps.

> **Важно:** изображения подгружаются напрямую с серверов Google (`lh3.googleusercontent.com/grass-cs/...` и `streetviewpixels-pa.googleapis.com`). Если Google со временем обновит или закроет эти ссылки, скачайте нужные `.jpg` из профиля Google Maps в папку `images/` рядом с `index.html` и замените атрибуты `src` (например, `./images/photo-1.jpg`). При ошибке загрузки плитки аккуратно показывают заглушку.

## Отзывы на сайте

В секции `#opinie` отображаются 3 цитаты из Google Maps и интерактивная форма **«Podziel się swoją opinią»** (оценка 1–5 звёзд, имя, текст, валидация, счётчик символов).

Поскольку сайт полностью статический (без сервера и базы данных), добавленные отзывы сохраняются локально в `localStorage` браузера посетителя (`shmo_krakow_reviews_v1`), помечаются как `Dodano na stronie (lokalnie)` и не изменяют официальный рейтинг Google (`4,6 / 5 · 10 opinii`). После отправки появляется ссылка для копирования текста и публикации этого же отзыва в Google Maps. Чтобы отзывы видели все посетители сайта, потребуется подключить бэкенд или внешний сервис (например, Supabase, Firebase или форму-обработчик).

## Локальный запуск

```bash
python3 -m http.server 4173 --directory second-hand-markowa-odziez
```

Затем откройте `http://localhost:4173`.
