# Quiz Constructor — Frontend

Пользовательский интерфейс для сервера [quiz-constructor-server](https://github.com/aylanall/quiz-constructor-server).

## Возможности
- Подключение к серверу по введённому адресу.
- Сохранение адреса сервера в `localStorage`.
- Просмотр, создание, редактирование и удаление викторин.
- Прохождение викторин и просмотр результатов.

## Запуск локально
Требуется Node.js 22.12 или новее.

```bash
npm install
npm run dev
```

## Проверки

```bash
npm test
npm run lint
npm run build
```

## Сервер Docker

Имя образа сервера: `ghcr.io/aylanall/quiz-constructor-server:latest`

```bash
docker pull ghcr.io/aylanall/quiz-constructor-server:latest
docker run -d --name quiz-constructor -p 8000:8000 -v quiz_constructor_data:/data ghcr.io/aylanall/quiz-constructor-server:latest
```

После запуска укажи в интерфейсе адрес `http://localhost:8000`.

## Публикация

GitHub Actions запускает тесты и ESLint при Pull Request в `main`, а после успешных проверок собирает и публикует сайт в GitHub Pages.

Автоматические тесты и проверка оформления запускаются при создании Pull Request.
