import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("nyx_google_access")?.value;
  if (!token) {
    return NextResponse.json({ error: "Google account not connected" }, { status: 401 });
  }

  const now = new Date().toISOString();
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=5&orderBy=startTime&singleEvents=true&timeMin=${encodeURIComponent(
      now
    )}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch calendar events" }, { status: res.status });
  }
  const data = await res.json();
  return NextResponse.json({ items: data.items || [] });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("nyx_google_access")?.value;
  if (!token) {
    return NextResponse.json({ error: "Google account not connected" }, { status: 401 });
  }

  const body = (await req.json()) as {
    summary?: string;
    startTime?: string;
    durationMinutes?: string;
  };

  const start = body.startTime ? new Date(body.startTime) : new Date(Date.now() + 3600000);
  const mins = Number(body.durationMinutes) || 30;
  const end = new Date(start.getTime() + mins * 60000);

  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: body.summary || "NYX Study Session",
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    return NextResponse.json({ error: `Calendar error: ${err}` }, { status: res.status });
  }

  return NextResponse.json({ ok: true, message: "Calendar event created." });
}
