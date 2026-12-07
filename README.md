# Glass AI

Минималистичный AI-чат в стиле Liquid Glass.

## Запуск локально

1. Установите Node.js 20 или новее.
2. Скопируйте `.env.example` в `.env`.
3. Создайте API key в OpenAI Platform и укажите его в `OPENAI_API_KEY` в `.env`.
4. Укажите доступный вашей учётной записи API model ID в `AI_MODEL`.
5. В терминале выполните:

```bash
npm install
npm run dev
```

Откройте адрес Vite, который появится в терминале (обычно http://localhost:5173).

## Важно об оплате

ChatGPT Plus/Free и OpenAI API — отдельные продукты и биллинг. Сам сайт не включает API-кредиты. Не публикуйте `.env` и не помещайте API key во frontend.

## Production

Сборка интерфейса: `npm run build`. Для полноценного AI-чата нужен Node.js сервер с `OPENAI_API_KEY`; одного GitHub Pages недостаточно, поскольку Pages не запускает `server.js`.
