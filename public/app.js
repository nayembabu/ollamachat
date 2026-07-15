const chat = document.getElementById('chat');
const input = document.getElementById('input');
const sendBtn = document.getElementById('send');
const exportBtn = document.getElementById('export');
const themeBtn = document.getElementById('theme');
const modelSel = document.getElementById('model');
const statusEl = document.getElementById('status');

let messages = [];

// Theme persistence
const savedTheme = localStorage.getItem('ollamachat-theme');
if (savedTheme === 'light') document.body.classList.add('light');
themeBtn.addEventListener('click', () => {
  document.body.classList.toggle('light');
  localStorage.setItem('ollamachat-theme', document.body.classList.contains('light') ? 'light' : 'dark');
});

async function loadModels() {
  statusEl.textContent = 'Loading models…';
  try {
    const r = await fetch('/api/models');
    const data = await r.json();
    const models = (data.models || []).map((m) => m.name);
    modelSel.innerHTML = '';
    if (models.length === 0) {
      modelSel.innerHTML = '<option>No local models found</option>';
      statusEl.textContent = 'No local models. Run: ollama pull qwen2.5-coder:7b';
      return;
    }
    for (const name of models) {
      const o = document.createElement('option');
      o.value = name;
      o.textContent = name;
      modelSel.appendChild(o);
    }
    statusEl.textContent = `${models.length} local model(s) ready.`;
  } catch (e) {
    statusEl.textContent = 'Failed to load models: ' + e.message;
  }
}

function addBubble(role, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

async function send() {
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  messages.push({ role: 'user', content: text });
  addBubble('user', text);

  const model = modelSel.value;
  const aiBubble = addBubble('ai', '…');
  aiBubble.classList.add('thinking');
  sendBtn.disabled = true;

  try {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages }),
    });
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let acc = '';
    aiBubble.classList.remove('thinking');
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += decoder.decode(value, { stream: true });
      aiBubble.textContent = acc;
      chat.scrollTop = chat.scrollHeight;
    }
    messages.push({ role: 'assistant', content: acc });
  } catch (e) {
    aiBubble.classList.remove('thinking');
    aiBubble.textContent = 'Error: ' + e.message;
  } finally {
    sendBtn.disabled = false;
  }
}

async function exportChat() {
  if (messages.length === 0) {
    statusEl.textContent = 'Nothing to export yet.';
    return;
  }
  const resp = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'OllamaChat Conversation', messages }),
  });
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ollamachat-${Date.now()}.md`;
  a.click();
  URL.revokeObjectURL(url);
  statusEl.textContent = 'Chat exported ✓';
}

sendBtn.addEventListener('click', send);
exportBtn.addEventListener('click', exportChat);
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    send();
  }
});

loadModels();
