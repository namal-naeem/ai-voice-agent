# AI Voice Agent

An AI-powered voice assistant that allows users to communicate naturally through voice. The application converts spoken input into text, processes it using Google's Gemini model, and responds with generated speech.

## Features

- **Voice Recording:** Record user input directly through the browser.
- **Speech-to-Text:** Convert spoken audio into text using Deepgram Nova-3.
- **AI-Powered Responses:** Generate intelligent responses using Google Gemini.
- **Text-to-Speech:** Convert AI-generated responses into audio using Deepgram Aura-2.
- **Conversation History:** Maintain conversation context across multiple interactions during the current session.
- **Clear Conversation:** Reset the conversation history and recorded content.

## Tech Stack

- Next.js
- React
- TypeScript
- Google Gemini API
- Deepgram API
- Tailwind CSS

## Project Structure

```text
ai-voice-agent/
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts
│   │   ├── deepgram-token/
│   │   │   └── route.ts
│   │   ├── speak/
│   │   │   └── route.ts
│   │   └── transcribe/
│   │       └── route.ts
│   ├── page.tsx
│   └── ...
├── public/
├── .env.local
├── .gitignore
├── package.json
└── README.md
```

## Installation

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/ai-voice-agent.git
cd ai-voice-agent
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env.local` file in the root directory:

```env
GEMINI_API_KEY=your_gemini_api_key
DEEPGRAM_API_KEY=your_deepgram_api_key
```

Add your own API keys from Google AI Studio and Deepgram.

**4. Run the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API authentication |
| `DEEPGRAM_API_KEY` | Deepgram API authentication |

## Security

- API keys are stored in `.env.local`.
- Environment files are excluded from Git using `.gitignore`.
- API requests involving secret keys are handled through server-side API routes.
- Never expose or commit API keys to a public repository.

## License

This project is available for educational and portfolio purposes.