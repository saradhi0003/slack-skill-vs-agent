"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Path = "skill" | "agent";

interface ChatResult {
  reply: string;
  mode: "stub" | "live";
  decision: { path: Path; skill?: string; reason: string };
  cost: { estimatedCostUsd: number };
  toolCalls: Array<{ name: string }>;
}

interface ThreadItem {
  id: string;
  role: "user" | "bot" | "welcome";
  text: string;
  result?: ChatResult;
}

const SAMPLES = [
  { label: "Account summary", message: "Account summary for Brightwell Logistics" },
  { label: "Pipeline", message: "Show the pipeline" },
  { label: "Account brief", message: "Account brief for Cedar & Oak Retail" },
  { label: "Compare and recommend", message: "Compare Brightwell Logistics and Northstar Freight and recommend who to call first" },
  { label: "Stalled deals + draft", message: "Which deals are stalled, and draft a follow-up for the riskiest one" },
  { label: "QBR prep", message: "Help me prepare for tomorrow's QBR" },
];

function renderMrkdwn(value: string) {
  const escaped = value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return escaped
    .replace(/```([\s\S]*?)```/g, "<pre>$1</pre>")
    .replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>")
    .replace(/_([^_\n]+)_/g, "<em>$1</em>");
}

export default function HomePage() {
  const [items, setItems] = useState<ThreadItem[]>([
    {
      id: "welcome",
      role: "welcome",
      text: "Ask for an account summary or the pipeline. Those stay on the skill path. Comparisons, drafts, and QBR prep escalate to the agent.",
    },
  ]);
  const [log, setLog] = useState<ChatResult[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const threadRef = useRef<HTMLElement>(null);

  useEffect(() => {
    threadRef.current?.lastElementChild?.scrollIntoView({ block: "end" });
  }, [items]);

  async function sendMessage(message: string) {
    const text = message.trim();
    if (!text || busy) return;
    setBusy(true);
    setItems((current) => [...current, { id: `u-${Date.now()}`, role: "user", text }]);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const payload = await response.json();
      const result: ChatResult = response.ok
        ? payload
        : {
            reply: payload.error || "The demo could not route that message.",
            mode: "stub",
            decision: { path: "skill", skill: "help", reason: "The request was rejected before routing." },
            cost: { estimatedCostUsd: 0 },
            toolCalls: [],
          };
      setItems((current) => [...current, { id: `b-${Date.now()}`, role: "bot", text: result.reply, result }]);
      if (response.ok) setLog((current) => [result, ...current]);
    } finally {
      setBusy(false);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft;
    setDraft("");
    await sendMessage(text);
  }

  return (
    <div className="app">
      <aside className="rail">
        <div className="workspace">
          <span className="mark">L</span>
          <div>
            <strong>Lumen &amp; Co.</strong>
            <p>Fictional sales desk</p>
          </div>
        </div>
        <nav>
          <p className="nav-label">Channels</p>
          <a className="channel active" href="#sales-desk"># sales-desk</a>
          <a
            className="channel"
            href="#pipeline"
            onClick={(event) => {
              event.preventDefault();
              void sendMessage("Show the pipeline");
            }}
          >
            # pipeline
          </a>
        </nav>
        <div className="rail-note">Stub mode. Synthetic CRM. No Slack or Anthropic keys required.</div>
      </aside>

      <main className="stage">
        <header className="top">
          <div>
            <h1># sales-desk</h1>
            <p>Skill lookups stay cheap. The router escalates only when the work needs several steps.</p>
          </div>
          <span className="badge">stub mode</span>
        </header>

        <section className="samples" aria-label="Sample messages">
          {SAMPLES.map((sample) => (
            <button key={sample.label} type="button" onClick={() => void sendMessage(sample.message)}>
              {sample.label}
            </button>
          ))}
        </section>

        <section className="thread" id="thread" aria-live="polite" ref={threadRef}>
          {items.map((item) => (
            <article className="msg" key={item.id}>
              <div className={`avatar ${item.role === "user" ? "user" : "bot"}`}>
                {item.role === "user" ? "You" : "LD"}
              </div>
              <div>
                <div className="who">
                  {item.role === "user" ? "You" : "Lumen Desk"}{" "}
                  <span>{item.role === "user" ? "just now" : `app · ${item.result?.mode ?? "stub"} mode`}</span>
                </div>
                {item.role === "bot" ? (
                  <div className="body" dangerouslySetInnerHTML={{ __html: renderMrkdwn(item.text) }} />
                ) : (
                  <div className="body">{item.text}</div>
                )}
                {item.result ? (
                  <div className="decision">
                    <strong className={`path-${item.result.decision.path}`}>
                      {item.result.decision.path}
                      {item.result.decision.skill ? ` / ${item.result.decision.skill}` : ""}
                    </strong>
                    <p>{item.result.decision.reason}</p>
                    <p>Estimated cost: ${item.result.cost.estimatedCostUsd.toFixed(4)}</p>
                    <p>
                      {item.result.toolCalls.length
                        ? `Tools: ${item.result.toolCalls.map((call) => call.name).join(", ")}`
                        : "Tools: none. Fixed skill recipe."}
                    </p>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </section>

        <form className="composer" id="composer" onSubmit={(event) => void onSubmit(event)}>
          <label className="sr-only" htmlFor="message">Message Lumen Desk</label>
          <input
            id="message"
            name="message"
            maxLength={500}
            autoComplete="off"
            placeholder="Message # sales-desk"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" disabled={busy}>Send</button>
        </form>
      </main>

      <aside className="log">
        <h2>Router log</h2>
        <p>Each request records the path, the reason, and a rough cost.</p>
        <ol id="log-list">
          {log.map((entry, index) => (
            <li key={`${entry.decision.reason}-${index}`}>
              <div className={`path ${entry.decision.path}`}>{entry.decision.path}</div>
              <div>{entry.decision.reason}</div>
              <div>cost ${entry.cost.estimatedCostUsd.toFixed(4)}</div>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
