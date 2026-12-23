export interface AIMessage {
  role: "user" | "assistant";
  content: string;
}

type Provider = "openai" | "gemini" | "groq" | "openrouter" | "anthropic";

function detectProvider(apiKey: string): Provider {
  const explicit = process.env.AI_PROVIDER?.toLowerCase().trim() as Provider | undefined;
  if (explicit && ["openai", "gemini", "groq", "openrouter", "anthropic"].includes(explicit)) {
    return explicit;
  }
  if (apiKey.startsWith("AIza") || apiKey.startsWith("AQ.")) return "gemini";
  if (apiKey.startsWith("gsk_")) return "groq";
  if (apiKey.startsWith("sk-ant-")) return "anthropic";
  if (apiKey.startsWith("sk-or-")) return "openrouter";
  return "openai";
}

export async function callAIProvider({
  systemPrompt,
  messages,
  temperature = 0.7,
}: {
  systemPrompt: string;
  messages: AIMessage[];
  temperature?: number;
}): Promise<string> {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("AI_API_KEY_MISSING");
  }

  const provider = detectProvider(apiKey);
  const customModel = process.env.AI_MODEL?.trim();

  if (provider === "gemini") {
    const candidates = customModel
      ? [customModel]
      : ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.7-flash", "gemini-3.8-flash"];

    let lastError = "";
    for (const model of candidates) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig: { temperature, maxOutputTokens: 700 },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }
      const errText = await res.text();
      lastError = `Gemini API error (${res.status}): ${errText}`;
      const retryable = res.status === 404 || res.status === 429 || res.status >= 500;
      if (!retryable) {
        throw new Error(lastError);
      }
    }
    throw new Error(lastError);
  }

  if (provider === "anthropic") {
    const model = customModel || "claude-3-5-haiku-latest";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 700,
        temperature,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    return data?.content?.[0]?.text || "";
  }

  // OpenAI-compatible providers: openai, groq, openrouter
  const endpointMap: Record<"openai" | "groq" | "openrouter", string> = {
    openai: "https://api.openai.com/v1/chat/completions",
    groq: "https://api.groq.com/openai/v1/chat/completions",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
  };
  const defaultModelMap: Record<"openai" | "groq" | "openrouter", string> = {
    openai: "gpt-4o-mini",
    groq: "llama-3.3-70b-versatile",
    openrouter: "google/gemini-2.0-flash-001",
  };

  const res = await fetch(endpointMap[provider], {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: customModel || defaultModelMap[provider],
      temperature,
      max_tokens: 700,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${provider} API error (${res.status}): ${errText}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
}
