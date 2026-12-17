# Second Hand.Markowa odzież. — landing page (PL)

Статический одностраничный сайт на польском языке для магазина **Second Hand.Markowa odzież.** (`ul. Karmelicka 18, 31-128 Kraków`).

## Структура

- `index.html` — разметка страницы, SEO-метатеги, JSON-LD `ClothingStore`, встроенная карта Google Maps и точные ссылки на карточку магазина.
- `styles.css` — адаптивные стили (мобильные, планшеты, десктоп), поддержка `prefers-reduced-motion`.
- `script.js` — живой статус «Otwarte / Zamknięte» по времени Кракова (`Europe/Warsaw`), подсветка текущего дня недели, мобильное меню, кнопка копирования адреса и плавное появление секций.
- `images/` — 4 иллюстративных изображения (`Zdjęcie poglądowe`) в едином стиле (`928×1152`, формат ~4:5):
  - `hero-butik.jpg` — главный экран
  - `selekcja-tkanin.jpg` — карточка «Odzież markowa»
  - `stylizacja-atelier.jpg` — карточка «Ubrania Vintage»
  - `vintage-dodatki.jpg` — карточка «Skórzane paski i biżuteria»

## Как заменить фотографии на реальные из Google Maps

Google Maps отдаёт автозапросам ограниченный вид без раздела `Zdjęcia`, поэтому вместо подмены чужими магазинами на странице использованы иллюстративные кадры с честной подписью `Zdjęcie poglądowe` и прямой ссылкой на реальную галерею в Google Maps.

Чтобы поставить настоящие фото магазина:

1. Откройте [карточку магазина в Google Maps](https://www.google.com/maps/place/Second+Hand.Markowa+odzie%C5%BC./@50.0645794,19.9312433,17z/data=!4m6!3m5!1s0x47165bff18a5e777:0xb21ae180b33ca251!8m2!3d50.0645794!4d19.9312433!16s%2Fg%2F11yhbscw7x?hl=pl) и сохраните нужные фотографии.
2. Перезапишите файлы в папке `images/` с теми же именами (`hero-butik.jpg`, `selekcja-tkanin.jpg`, `stylizacja-atelier.jpg`, `vintage-dodatki.jpg`; лучше вертикальные ~4:5).
3. В `index.html` обновите атрибуты `alt` и уберите подписи `Zdjęcie poglądowe` (а также при желании скорректируйте текст в секции `#zdjecia` и в нижней строке подвала).
