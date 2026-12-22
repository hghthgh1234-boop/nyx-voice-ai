# NYX — Personal Holographic Voice AI Assistant

NYX is a futuristic, mobile-first Next.js (App Router, TypeScript, Tailwind CSS) PWA voice assistant with a sound-reactive holographic orb, English & Hinglish voice support, ElevenLabs streaming TTS, Kuudere-inspired AI personality, Study Mode, Memory Management, and optional Google Calendar & YouTube OAuth integration.

---

## Local Development

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your server-side keys in `.env.local` (never commit `.env.local` to GitHub):
   - `AI_API_KEY` — OpenAI, Gemini (`AIza...`), Groq (`gsk_...`), OpenRouter (`sk-or-...`), or Anthropic (`sk-ant-...`)
   - `ELEVENLABS_API_KEY` — ElevenLabs API key for streaming voice synthesis
   - `ELEVENLABS_VOICE_ID` — Defaults to `1jR8l3dNgd4OQs6kxgaF`
   - Optional: `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` for Calendar & YouTube OAuth
3. Run the development server:
   ```bash
   npm install
   npm run dev
   ```

---

## Deploying to Vercel

1. Push this repository to GitHub (verify `.env.local` is ignored by `.gitignore`).
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. In **Project Settings → Environment Variables**, add:
   - `AI_API_KEY`
   - `ELEVENLABS_API_KEY`
   - `ELEVENLABS_VOICE_ID` = `1jR8l3dNgd4OQs6kxgaF`
   - *(Optional)* `AI_PROVIDER` (`openai` | `gemini` | `groq` | `openrouter` | `anthropic`) and `AI_MODEL`
   - *(Optional)* `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` = `https://<your-vercel-domain>/api/google/callback`
4. Click **Deploy**. Vercel automatically builds Next.js App Router and serves the PWA over HTTPS (required for Web Speech API & Android PWA installation).

---

## Installing NYX on Android (PWA)

1. Open your deployed Vercel URL (`https://...`) in **Google Chrome** on Android.
2. Tap the **⋮ (Menu)** button in Chrome and select **Add to Home screen** or **Install app**.
3. Confirm **Install**. NYX will launch in standalone full-screen mode with its holographic icon.
4. For budget Android devices, enable **Low-Resource Animation Mode** in the **Settings** tab to reduce particle count and disable heavy backdrop blurs.
