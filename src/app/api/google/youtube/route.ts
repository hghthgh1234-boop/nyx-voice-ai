import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("nyx_google_access")?.value;
  if (!token) {
    return NextResponse.json({ error: "Google account not connected" }, { status: 401 });
  }

  const res = await fetch(
    "https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=5",
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!res.ok) {
    return NextResponse.json({ error: "Failed to fetch YouTube playlists" }, { status: res.status });
  }
  const data = await res.json();
  return NextResponse.json({ items: data.items || [] });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("nyx_google_access")?.value;
  if (!token) {
    return NextResponse.json({ error: "Google account not connected" }, { status: 401 });
  }

  const body = (await req.json()) as { title?: string; description?: string };
  const res = await fetch(
    "https://www.googleapis.com/youtube/v3/playlists?part=snippet,status",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        snippet: {
          title: body.title || "NYX Study Playlist",
          description: body.description || "Curated with NYX",
        },
        status: { privacyStatus: "private" },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    return NextResponse.json({ error: `YouTube error: ${err}` }, { status: res.status });
  }

  return NextResponse.json({ ok: true, message: "Private YouTube playlist created." });
}
