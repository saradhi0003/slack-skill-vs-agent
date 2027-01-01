import { NextResponse } from "next/server";
import { allowDemoRequest, bodyTooLarge, handleChatBody } from "../../../src/demo/handler";

export async function POST(request: Request) {
  if (!allowDemoRequest()) {
    return NextResponse.json({ error: "Too many requests. Wait a minute and try again." }, { status: 429 });
  }

  try {
    const raw = await request.text();
    if (bodyTooLarge(raw)) {
      return NextResponse.json({ error: "Message is too long." }, { status: 413 });
    }
    const body = raw ? JSON.parse(raw) : {};
    const result = await handleChatBody(body);
    return NextResponse.json(result.payload, { status: result.status });
  } catch {
    return NextResponse.json({ error: "Send JSON with a message field." }, { status: 400 });
  }
}
