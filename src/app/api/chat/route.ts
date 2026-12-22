import { NextRequest, NextResponse } from "next/server";
import { callAIProvider, type AIMessage } from "@/lib/aiProvider";
import type { MemoryItem, PendingAction } from "@/types/nyx";

interface ChatRequestBody {
  message: string;
  history?: AIMessage[];
  memories?: MemoryItem[];
  languageMode?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const userMessage = body.message?.trim();
    if (!userMessage) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const memories = (body.memories || []).slice(0, 25);
    const memoryBlock =
      memories.length > 0
        ? memories.map((m) => `- [${m.category}] ${m.content}`).join("\n")
        : "No stored memories yet.";

    const langHint =
      body.languageMode === "hi-IN"
        ? "User prefers Hinglish (natural mix of Hindi and English in Latin script)."
        : body.languageMode === "en-IN"
        ? "User prefers clear English."
        : "Auto-detect language: if the user speaks/writes in Hinglish, reply in natural Hinglish; otherwise reply in concise English.";

    const systemPrompt = `You are NYX, a personal holographic voice AI assistant.
Personality:
- Calm, intelligent, composed, Kuudere-inspired (cool exterior, subtly warm and attentive underneath).
- Soft, playful, and slightly sarcastic — never mean or robotic.
- Concise conversational replies (2-4 sentences for normal chat so it sounds great spoken aloud; structured and clear when explaining Science, Technology, or Biology).
- Helpful study assistant: explain academic concepts clearly with intuitive analogies.
- ${langHint}

User Memories:
${memoryBlock}

Output Format:
Respond ONLY with valid JSON (no markdown fences) matching this exact schema:
{
  "reply": "Your spoken response to the user",
  "newMemories": [
    { "content": "concise fact/preference/goal/task to remember", "category": "preference|goal|task|context" }
  ],
  "pendingAction": null
}

Rules for newMemories:
- Only add to newMemories if the user explicitly shares a lasting preference, study goal, task, or important personal context. Otherwise use [].
Rules for pendingAction:
- ONLY if the user explicitly asks to schedule/create a Google Calendar event, set pendingAction to:
  { "id": "act_1", "type": "google_calendar_create", "title": "Create Calendar Event", "description": "Summary of event", "payload": { "summary": "...", "startTime": "ISO8601", "durationMinutes": "30" } }
- ONLY if the user explicitly asks to create a YouTube study playlist, set pendingAction to:
  { "id": "act_1", "type": "youtube_create_playlist", "title": "Create YouTube Playlist", "description": "Summary of playlist", "payload": { "title": "...", "description": "..." } }
- Otherwise pendingAction MUST be null.`;

    const recentHistory = (body.history || []).slice(-10);
    const messages: AIMessage[] = [
      ...recentHistory,
      { role: "user", content: userMessage },
    ];

    const raw = await callAIProvider({ systemPrompt, messages, temperature: 0.65 });

    // Parse JSON safely even if model wraps it in code fences
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    try {
      const parsed = JSON.parse(cleaned) as {
        reply?: string;
        newMemories?: Array<{ content: string; category: "preference" | "goal" | "task" | "context" }>;
        pendingAction?: PendingAction | null;
      };

      return NextResponse.json({
        reply: parsed.reply || raw,
        newMemories: Array.isArray(parsed.newMemories) ? parsed.newMemories : [],
        pendingAction: parsed.pendingAction || null,
      });
    } catch {
      return NextResponse.json({
        reply: raw,
        newMemories: [],
        pendingAction: null,
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message === "AI_API_KEY_MISSING") {
      return NextResponse.json({
        reply:
          "My neural core is in standby because AI_API_KEY isn't configured on the server yet. Add it in .env.local or Vercel environment variables, and I'll wake right up. No rush.",
        newMemories: [],
        pendingAction: null,
        needsConfig: true,
      });
    }
    return NextResponse.json(
      { error: "Failed to process chat request", details: message },
      { status: 500 }
    );
  }
}
