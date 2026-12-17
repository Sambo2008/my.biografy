# My Little World — технический дизайн

## Стек и запуск
- Three.js + JavaScript ES Modules, Vite для разработки и production-сборки.
- `WebGLRenderer`, WebGL 2, ACES Filmic tonemapping, SRGB output и направленные тени.
- Модели и текстурные детали генерируются локальным кодом; сторонние игровые ассеты не загружаются.

```sh
cd my-little-world
npm install
npm run dev
```

Production-сборка: `npm run build`.

## Структура
- `my-little-world/index.html` — оболочка, canvas и HUD.
- `my-little-world/src/main.js` — renderer, свет, camera controls, resize и render loop.
- `my-little-world/src/scene/village.js` — площадь, постройки, фонтан и композиция окружения.
- `my-little-world/src/scene/environment.js` — reusable builders для неба, солнца, холмов, облаков, травяного canvas texture, instanced meadow деталей, дорожек и объединения статических mesh.
- `my-little-world/src/style.css` — адаптивный HUD и состояния загрузки.

## Окружение и визуализация
Земля — широкая текстурированная площадка с процедурно нарисованной CanvasTexture. На дальнем краю размещены instanced low-poly холмы, градиентное sky dome, солнце и облака. Повторяющиеся травинки, цветы, кусты, камни, кроны деревьев и холмы создаются через `InstancedMesh`; основные деревья имеют несколько цветовых вариантов. Два извилистых тропинных сегмента соединяют лужайки и центральную площадь. Центр сохраняет процедурный фонтан с анимированной водой.

Статичные геометрии объединяются по совместимым материалам: проверка сцены показывает 53 merged static draw calls, 4 instanced meadow batches и 63 оставшихся mesh/instance nodes суммарно. Динамические meshes воды/искр остаются отдельными.

## Камера и управление
`PerspectiveCamera` + `OrbitControls`: drag/touch drag — осмотр, колесо/pinch — zoom, кнопка «Исходный вид» — сброс камеры. `ResizeObserver` и `window.resize` подстраивают WebGL canvas. Внутренний render resolution ограничен примерно 2 мегапикселями, pixel ratio — 1.5, чтобы ограничивать нагрузку на high-DPI экранах.

## Проверки этапа
- `npm run build` проходит.
- Headless Chromium с программным WebGL 2 отрисовывает сцену на 1440×900; загрузочный экран скрывается, `gl.getError()` возвращает `NO_ERROR`, ошибок/предупреждений страницы не было.
- Пройдены browser-input проверки вращения/zoom/reset и mobile viewport; на 1440×900 в SwiftShader измерено около 25 FPS. Это показатель программного рендеринга данного sandbox, не замер на физической видеокарте.

## Ограничения
Оптимизация помогает удерживать небольшой prototype world, но мобильные устройства и реальные видеокарты требуют отдельного профилирования. Сейчас нет персонажей/NPC, физики, взаимодействий и сохранений.
