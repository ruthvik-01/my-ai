# AI Chat WebUI

A modern AI chat interface built with Next.js 15, React 19, TypeScript, and Tailwind CSS. Designed to work with OpenAI-compatible backends hosted on AWS Lambda.

## Features

- **Streaming Support**: Real-time token streaming with SSE
- **Dark Mode**: Glassmorphism UI with dark theme by default
- **Conversation Management**: Create, rename, delete, and search conversations
- **Settings**: Configurable API URL, API key, temperature, and streaming
- **Model Selection**: Fetches and displays available models from your API
- **Markdown Support**: Full markdown rendering with code syntax highlighting
- **Keyboard Shortcuts**: Efficient keyboard navigation
- **Responsive**: Desktop-first with mobile support

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (Strict Mode)
- **State**: Zustand with localStorage persistence
- **UI**: shadcn/ui + Tailwind CSS v4
- **Animations**: Framer Motion
- **Markdown**: react-markdown + react-syntax-highlighter

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <your-repo>
cd ai-chat
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment:
```bash
cp .env.local.example .env.local
# Edit .env.local with your API details
```

4. Run development server:
```bash
npm run dev
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | Your AWS API Gateway endpoint | Yes |
| `NEXT_PUBLIC_API_KEY` | API key for authorization | No |

## API Configuration

The frontend expects an OpenAI-compatible API:

### Endpoints

- `GET /v1/models` - List available models
- `POST /v1/chat/completions` - Send chat messages

### Request Format

```json
{
  "model": "your-model-id",
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "Hello!" }
  ],
  "stream": true
}
```

### Response Format (Streaming)

```
data: {"choices":[{"delta":{"content":"Hello"}}]}

data: {"choices":[{"delta":{"content":" there"}}]}

data: [DONE]
```

## Project Structure

```
app/
  page.tsx                 # Main page
  layout.tsx               # Root layout
  globals.css              # Global styles
  api/
    chat/route.ts          # Chat API proxy
    models/route.ts        # Models API proxy

components/
  chat/
    chat-container.tsx     # Main chat container
    chat-input.tsx         # Input with auto-resize
    message-item.tsx       # Message bubble
    message-content.tsx    # Markdown rendering
    empty-state.tsx        # Welcome screen
  layout/
    sidebar.tsx            # Navigation sidebar
  settings/
    settings-dialog.tsx    # Settings modal
  model/
    model-selector.tsx     # Model dropdown
  ui/                      # shadcn components

store/
  chat-store.ts            # Chat state
  conversation-store.ts    # Conversation persistence
  settings-store.ts        # User settings
  ui-store.ts              # UI state
  model-store.ts           # Available models

services/
  api-client.ts            # Base API client
  chat-api.ts              # Chat API
  models-api.ts            # Models API

hooks/
  use-chat-stream.ts       # Streaming chat hook
  use-models.ts            # Models fetching
  use-theme.ts             # Theme management
  use-auto-resize.ts       # Textarea resize

types/                     # TypeScript types
utils/                     # Utility functions
```

## Deployment

### Vercel

1. Push to GitHub
2. Import to Vercel
3. Set environment variables
4. Deploy

The app is configured for static export:

```bash
npm run build
```

## Future Features

Planned additions that the architecture supports:

- Authentication
- RAG (Retrieval Augmented Generation)
- Tools/Function calling
- Artifacts/UI components
- Voice chat
- Image generation
- Prompt library
- Plugin system
- MCP servers

## License

MIT

## Contributing

PRs welcome!
