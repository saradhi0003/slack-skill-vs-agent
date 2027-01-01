import { NextResponse } from "next/server";
import { allowRequest, handleChatBody } from "../../../src/demo/handler";

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || "local";
  if (!allowRequest(ip)) {
    return NextResponse.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const result = await handleChatBody(body);
    return NextResponse.json(result.payload, { status: result.status });
  } catch {
    return NextResponse.json({ error: "Send JSON with a message field." }, { status: 400 });
  }
}
