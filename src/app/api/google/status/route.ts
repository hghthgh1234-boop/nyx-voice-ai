import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const hasAccess = Boolean(req.cookies.get("nyx_google_access")?.value);
  return NextResponse.json({ connected: hasAccess });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("nyx_google_access");
  res.cookies.delete("nyx_google_refresh");
  return res;
}
