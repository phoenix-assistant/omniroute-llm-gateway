# 🚀 OmniRoute — LLM Gateway

Smart routing gateway for LLM APIs. OpenAI-compatible proxy that routes to the best provider based on cost, latency, or quality.

## Features

- **OpenAI-compatible** — Drop-in replacement at `/v1/chat/completions`
- **Multi-provider** — OpenAI, Anthropic, Google Gemini, Ollama
- **Smart routing** — Cheapest, fastest, best-quality, or round-robin
- **Auto-fallback** — Tries next provider on failure
- **Rate limiting** — Per API key limits
- **Config via YAML** — Simple configuration with env var overrides

## Quick Start

```bash
npm install
cp config.example.yaml config.yaml
# Edit config.yaml with your API keys
npm run build && npm start
```

```bash
curl http://localhost:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-omniroute-demo-key" \
  -d '{"messages": [{"role": "user", "content": "Hello!"}]}'
```

## Routing Strategies

| Strategy | Picks |
|----------|-------|
| `cheapest` | Lowest cost per token |
| `fastest` | Lowest latency |
| `best-quality` | Highest quality score |
| `round-robin` | Cycles through providers |

Override per-request: `"routing_strategy": "fastest"`

## Docker

```bash
docker build -t omniroute .
docker run -p 3000:3000 -v $(pwd)/config.yaml:/app/config.yaml omniroute
```

## License

MIT
