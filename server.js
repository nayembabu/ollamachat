const express = require('express');
const path = require('path');
const fetch = globalThis.fetch; // Node 18+ has global fetch

const app = express();
const PORT = process.env.PORT || 3000;
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// List locally installed models
app.get('/api/models', async (req, res) => {
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`);
    const data = await r.json();
    res.json({ models: data.models || [] });
  } catch (e) {
    res.status(500).json({ error: 'Ollama not reachable. Is it running?', detail: String(e) });
  }
});

// Streaming chat using Ollama's generate endpoint
app.post('/api/chat', async (req, res) => {
  const { model, messages } = req.body;
  if (!model) return res.status(400).json({ error: 'model is required' });

  // Convert messages -> Ollama prompt (simple concatenation)
  const prompt = (messages || [])
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n') + '\nAssistant:';

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const r = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: true }),
    });

    if (!r.body || !r.body.getReader) {
      // Non-streaming fallback
      const data = await r.json();
      res.write(data.response || '');
      res.end();
      return;
    }

    const reader = r.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      // Ollama streams JSON lines like { "response": "..." }
      for (const line of chunk.split('\n')) {
        const t = line.trim();
        if (!t) continue;
        try {
          const j = JSON.parse(t);
          if (j.response) res.write(j.response);
        } catch (_) {
          /* ignore partial */
        }
      }
    }
    res.end();
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// Export the full conversation as a downloadable Markdown file.
// Body: { title, messages: [{role, content}] }
app.post('/api/export', (req, res) => {
  const { title = 'OllamaChat Conversation', messages = [] } = req.body || {};
  const lines = [`# ${title}`, '', `> Exported from OllamaChat on ${new Date().toISOString()}`, ''];
  for (const m of messages) {
    const who = m.role === 'user' ? '🧑 You' : '🦙 Assistant';
    lines.push(`### ${who}`, '', m.content || '', '');
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="ollamachat-${Date.now()}.md"`);
  res.send(lines.join('\n'));
});

app.listen(PORT, () => {
  console.log(`OllamaChat running at http://localhost:${PORT}`);
  console.log(`Using Ollama at ${OLLAMA_URL}`);
});
