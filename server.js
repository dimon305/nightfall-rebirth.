import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3001);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: '1mb' }));

const recentRequests = new Map();
function simpleRateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const previous = recentRequests.get(key) || [];
  const active = previous.filter((stamp) => now - stamp < 60_000);
  if (active.length >= 20) return res.status(429).json({ error: 'Слишком много запросов. Подожди минуту.' });
  active.push(now);
  recentRequests.set(key, active);
  next();
}

app.get('/api/status', (_req, res) => {
  res.json({ configured: Boolean(process.env.OPENAI_API_KEY), model: process.env.AI_MODEL || 'gpt-6.2-astra' });
});

app.post('/api/chat', simpleRateLimit, async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'ИИ ещё не подключён. Добавь OPENAI_API_KEY в файл .env на сервере.' });

  const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const safeMessages = messages
    .filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
    .slice(-24)
    .map((item) => ({ role: item.role, content: item.content.slice(0, 12000) }));
  if (!safeMessages.length || safeMessages.at(-1).role !== 'user') {
    return res.status(400).json({ error: 'Отправь сообщение, чтобы начать диалог.' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-6.2-astra',
        reasoning: { effort: process.env.AI_REASONING_EFFORT || 'high' },
        max_output_tokens: 12000,
        instructions: 'Ты полезный, точный и вдумчивый ИИ-помощник. Особенно внимательно решай сложные задачи и задачи программирования. Если пишешь код, проверяй его на логические ошибки. Отвечай на языке пользователя.',
        input: safeMessages.map(({ role, content }) => ({ role, content: [{ type: 'input_text', text: content }] })),
        store: false
      })
    });
    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || `Ошибка AI API (${response.status})`;
      return res.status(response.status === 401 ? 502 : response.status).json({ error: message });
    }
    const answer = (data.output || [])
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === 'output_text')
      .map((item) => item.text)
      .join('\n\n');
    if (!answer) return res.status(502).json({ error: 'Модель не вернула текстовый ответ. Попробуй ещё раз.' });
    res.json({ answer, model: process.env.AI_MODEL || 'gpt-6.2-astra' });
  } catch (error) {
    console.error('AI request failed:', error);
    res.status(500).json({ error: 'Не удалось связаться с ИИ. Проверь подключение сервера и попробуй снова.' });
  }
});

if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(port, () => console.log(`Glass AI server running on http://localhost:${port}`));
