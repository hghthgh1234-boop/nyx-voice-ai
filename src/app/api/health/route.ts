import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    aiConfigured: Boolean(process.env.AI_API_KEY?.trim()),
    elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
    voiceId: process.env.ELEVENLABS_VOICE_ID?.trim() || "1jR8l3dNgd4OQs6kxgaF",
    googleOAuthConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
    ),
  });
}
