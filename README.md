# 🦙 OllamaChat

A **privacy-first, 100% local** AI chat interface that talks to [Ollama](https://ollama.com) running on your own machine. No API keys, no cloud, no telemetry — your conversations never leave your computer.

![privacy](https://img.shields.io/badge/privacy-100%25%20local-blue)
![license](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- 🔒 **Fully offline** — runs against your local Ollama instance
- 🤖 **Any model** — automatically lists every model you have pulled
- 💬 **Streaming responses** — token-by-token, just like ChatGPT
- 🧩 **Zero build step** — plain Node.js + vanilla JS, no webpack/vite
- 🪶 **Tiny** — a single Express server and a few static files
- 🌓 **Theme toggle** — light / dark with localStorage persistence
- ⬇️ **Export** — save any conversation as Markdown, fully offline

## 🚀 Quick start

```bash
# 1. Install Ollama and pull a model
ollama pull qwen2.5-coder:7b

# 2. Clone and install
git clone https://github.com/nayembabu/ollamachat.git
cd ollachat
npm install

# 3. Run
npm start
```

Open <http://localhost:3000> and start chatting.

## ⚙️ Configuration

| Env var     | Default               | Description              |
|-------------|-----------------------|--------------------------|
| `PORT`      | `3000`                | Web server port          |
| `OLLAMA_URL`| `http://127.0.0.1:11434` | Ollama base URL       |

## 📦 How it works

The browser calls `/api/chat`, which forwards the conversation to Ollama's
`/api/generate` endpoint and streams the response back to the page. No data
is ever sent to a third party.

## 🤝 Contributing

PRs welcome! This is a learning-friendly project.

## 📄 License

MIT © Nayem Babu
