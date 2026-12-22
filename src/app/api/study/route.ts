import { NextRequest, NextResponse } from "next/server";
import { callAIProvider } from "@/lib/aiProvider";

interface StudyRequestBody {
  mode: "explain" | "quiz" | "flashcards" | "plan";
  topic: string;
  days?: number;
}

export async function POST(req: NextRequest) {
  try {
    const { mode, topic, days = 5 } = (await req.json()) as StudyRequestBody;
    if (!topic?.trim()) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }

    let systemPrompt = "";
    if (mode === "explain") {
      systemPrompt = `You are NYX, a calm, intelligent, slightly playful Kuudere study assistant specializing in Science, Technology, and Biology.
Explain the topic clearly with intuition and key takeaways. Support English or Hinglish if requested. Respond with valid JSON:
{ "explanation": "clear structured explanation", "keyPoints": ["point 1", "point 2", "point 3"] }`;
    } else if (mode === "quiz") {
      systemPrompt = `You are NYX, a science & tech study assistant. Generate a 4-question multiple-choice quiz on the topic.
Respond ONLY with valid JSON:
{ "questions": [{ "question": "...", "options": ["A", "B", "C", "D"], "correctIndex": 0, "explanation": "..." }] }`;
    } else if (mode === "flashcards") {
      systemPrompt = `You are NYX, a study assistant. Generate 5 concise high-yield flashcards on the topic.
Respond ONLY with valid JSON:
{ "flashcards": [{ "front": "Question or term", "back": "Clear concise answer", "topic": "${topic}" }] }`;
    } else {
      systemPrompt = `You are NYX, a study planner. Create a ${days}-day revision plan for the topic.
Respond ONLY with valid JSON:
{ "plan": [{ "day": "Day 1", "focus": "Core theme", "tasks": ["task 1", "task 2"] }] }`;
    }

    const raw = await callAIProvider({
      systemPrompt,
      messages: [{ role: "user", content: `Topic: ${topic}` }],
      temperature: 0.5,
    });

    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    return NextResponse.json(JSON.parse(cleaned));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Study generation error";
    if (message === "AI_API_KEY_MISSING") {
      return NextResponse.json(
        { error: "Configure AI_API_KEY in .env.local or Vercel to generate AI study materials." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
