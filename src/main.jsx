import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUp, Check, ChevronDown, Copy, Menu, MessageSquarePlus, Moon, Plus, Settings2, Sparkles, Sun, Trash2, X, Zap } from 'lucide-react';
import './styles.css';

const starters = [
  { icon: '⌘', title: 'Напиши код', text: 'Помоги создать приложение и объясни архитектуру' },
  { icon: '✳', title: 'Разбери сложную тему', text: 'Объясни сложную тему просто, но подробно' },
  { icon: '↗', title: 'Придумай идею', text: 'Предложи необычную идею для моего проекта' },
  { icon: '◈', title: 'Улучши текст', text: 'Помоги сделать мой текст яснее и сильнее' }
];
const makeChat = () => ({ id: crypto.randomUUID(), title: 'Новый диалог', messages: [], updatedAt: Date.now() });

function App() {
  const [chats, setChats] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem('glass-ai-chats') || '[]'); return saved.length ? saved : [makeChat()]; }
    catch { return [makeChat()]; }
  });
  const [activeId, setActiveId] = useState(() => chats[0]?.id);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ configured: false, model: 'gpt-6.2-astra' });
  const [sidebar, setSidebar] = useState(false);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(true);
  const [copied, setCopied] = useState('');
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const active = chats.find((chat) => chat.id === activeId) || chats[0];

  useEffect(() => { localStorage.setItem('glass-ai-chats', JSON.stringify(chats)); }, [chats]);
  useEffect(() => { fetch('/api/status').then((r) => r.json()).then(setStatus).catch(() => {}); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [active?.messages, busy]);

  function updateActive(updater) {
    setChats((old) => old.map((chat) => chat.id === activeId ? updater(chat) : chat));
  }
  function newChat() {
    const chat = makeChat(); setChats((old) => [chat, ...old]); setActiveId(chat.id); setDraft(''); setSidebar(false); inputRef.current?.focus();
  }
  function deleteChat(id, event) {
    event?.stopPropagation();
    const remaining = chats.filter((chat) => chat.id !== id);
    const next = remaining.length ? remaining : [makeChat()];
    setChats(next); if (activeId === id) setActiveId(next[0].id);
  }
  async function send(text = draft) {
    const content = text.trim(); if (!content || busy) return;
    const userMessage = { role: 'user', content, id: crypto.randomUUID() };
    const previous = active.messages;
    const updated = [...previous, userMessage];
    updateActive((chat) => ({ ...chat, title: previous.length ? chat.title : content.slice(0, 34), messages: updated, updatedAt: Date.now() }));
    setDraft(''); setBusy(true);
    try {
      const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: updated.map(({ role, content: value }) => ({ role, content: value })) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось получить ответ.');
      updateActive((chat) => ({ ...chat, messages: [...chat.messages, { role: 'assistant', content: data.answer, id: crypto.randomUUID() }], updatedAt: Date.now() }));
      setStatus((s) => ({ ...s, configured: true, model: data.model || s.model }));
    } catch (error) {
      updateActive((chat) => ({ ...chat, messages: [...chat.messages, { role: 'error', content: error.message, id: crypto.randomUUID() }] }));
    } finally { setBusy(false); inputRef.current?.focus(); }
  }
  async function copy(text, id) {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(''), 1400); } catch {}
  }
  function onKeyDown(event) { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } }

  return <main className={dark ? 'app dark' : 'app light'}>
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <aside className={`sidebar glass ${sidebar ? 'show' : ''}`}>
      <div className="brand"><div className="brand-mark"><Sparkles size={17}/></div><span>glass<span className="brand-thin">.ai</span></span><button className="icon-btn sidebar-close" onClick={() => setSidebar(false)} aria-label="Закрыть"><X size={18}/></button></div>
      <button className="new-chat" onClick={newChat}><Plus size={17}/> Новый диалог <span className="shortcut">⌘ K</span></button>
      <div className="side-label">ИСТОРИЯ</div>
      <div className="chat-list">{chats.map((chat) => <button key={chat.id} className={`chat-item ${activeId === chat.id ? 'selected' : ''}`} onClick={() => { setActiveId(chat.id); setSidebar(false); }}><MessageSquarePlus size={15}/><span>{chat.title}</span><span className="delete-chat" onClick={(e) => deleteChat(chat.id, e)}><Trash2 size={14}/></span></button>)}</div>
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">B</div><div className="profile-text"><b>Мой помощник</b><span>Личное пространство</span></div><button className="icon-btn" onClick={() => setSettings(true)} aria-label="Настройки"><Settings2 size={17}/></button></div></div>
    </aside>
    {sidebar && <button className="mobile-scrim" onClick={() => setSidebar(false)} aria-label="Закрыть меню"/>}
    <section className="workspace">
      <header className="topbar"><div className="top-left"><button className="icon-btn menu-btn" onClick={() => setSidebar(true)} aria-label="Открыть меню"><Menu size={19}/></button><span className="top-title">{active?.title || 'Новый диалог'}</span><ChevronDown size={14} className="muted-icon"/></div><div className="top-actions"><div className={`connection ${status.configured ? 'online' : ''}`}><span className="status-dot"/>{status.configured ? 'ИИ подключён' : 'Ожидает настройки'}</div><button className="icon-btn" onClick={() => setDark(!dark)} aria-label="Сменить тему">{dark ? <Sun size={17}/> : <Moon size={17}/>}</button><button className="icon-btn" onClick={() => setSettings(true)} aria-label="Настройки"><Settings2 size={17}/></button></div></header>
      <div className="conversation">
        {active?.messages.length === 0 ? <div className="welcome"><div className="welcome-orb"><div className="orb-core"><Sparkles size={27}/></div></div><div className="eyebrow"><span/> ВАШ ИИ-ПОМОЩНИК</div><h1>Идеи становятся<br/><span>реальностью.</span></h1><p className="welcome-copy">Задай вопрос, придумай что-то новое или создай<br className="desktop-break"/> проект. Начнём с чистого листа.</p><div className="suggestions">{starters.map((item) => <button className="suggestion glass" key={item.title} onClick={() => send(item.text)}><span className="suggestion-icon">{item.icon}</span><span><b>{item.title}</b><small>{item.text}</small></span><ArrowUp size={15} className="suggestion-arrow"/></button>)}</div></div> : <div className="messages">{active?.messages.map((message) => <article key={message.id} className={`message ${message.role}`}><div className="message-avatar">{message.role === 'user' ? 'B' : message.role === 'error' ? '!' : <Sparkles size={15}/>}</div><div className="message-body"><div className="message-author">{message.role === 'user' ? 'Вы' : message.role === 'error' ? 'Ошибка' : 'Glass AI'}</div><div className="message-content">{message.content.split(/```/).map((part, index) => index % 2 ? <pre key={index}><code>{part.replace(/^\w*\n/, '')}</code></pre> : <p key={index}>{part}</p>)}</div>{message.role !== 'user' && <button className="copy-btn" onClick={() => copy(message.content, message.id)}>{copied === message.id ? <Check size={13}/> : <Copy size={13}/>} {copied === message.id ? 'Скопировано' : 'Копировать'}</button>}</div></article>)}{busy && <div className="typing"><div className="message-avatar"><Sparkles size={15}/></div><div><span className="typing-label">Glass AI думает</span><div className="typing-dots"><i/><i/><i/></div></div></div>}<div ref={endRef}/></div>}
      </div>
      <div className="composer-wrap"><div className="composer glass"><textarea ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} placeholder="Спроси о чём угодно..." rows={1} aria-label="Сообщение"/><div className="composer-bottom"><div className="composer-hint"><span className="hint-dot"/> {status.configured ? `Модель · ${status.model}` : 'ИИ появится после подключения API'}</div><button className="send-btn" onClick={() => send()} disabled={!draft.trim() || busy} aria-label="Отправить"><ArrowUp size={18}/></button></div></div><div className="disclaimer">Glass AI может ошибаться. Проверяй важную информацию.</div></div>
    </section>
    {settings && <div className="modal-backdrop" onClick={() => setSettings(false)}><section className="settings-modal glass" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">ПЕРСОНАЛИЗАЦИЯ</span><h2>Настройки</h2></div><button className="icon-btn" onClick={() => setSettings(false)}><X size={18}/></button></div><div className="setting-row"><div><b>Внешний вид</b><small>Переключить светлую и тёмную тему</small></div><button className="theme-toggle" onClick={() => setDark(!dark)}>{dark ? <Moon size={15}/> : <Sun size={15}/>} {dark ? 'Тёмная' : 'Светлая'}</button></div><div className="setting-row"><div><b>Статус ИИ</b><small>{status.configured ? 'Сервер подключён и готов отвечать' : 'Добавь API-ключ в .env на сервере'}</small></div><span className={`setting-status ${status.configured ? 'ready' : ''}`}>{status.configured ? 'Готов' : 'Не настроен'}</span></div><div className="setup-note"><Zap size={16}/><div><b>Как подключить ИИ</b><p>Скопируй <code>.env.example</code> в <code>.env</code>, добавь свой <code>OPENAI_API_KEY</code> и запусти сервер. Ключ хранится только на сервере и не попадает в браузер.</p></div></div><button className="modal-done" onClick={() => setSettings(false)}>Готово</button></section></div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
