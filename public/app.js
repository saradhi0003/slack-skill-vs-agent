const thread = document.getElementById("thread");
const logList = document.getElementById("log-list");
const form = document.getElementById("composer");
const input = document.getElementById("message");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderMrkdwn(value) {
  const escaped = escapeHtml(value);
  return escaped
    .replace(/```([\s\S]*?)```/g, "<pre>$1</pre>")
    .replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>")
    .replace(/_([^_\n]+)_/g, "<em>$1</em>");
}

function addUserMessage(text) {
  const node = document.createElement("article");
  node.className = "msg";
  node.innerHTML = `
    <div class="avatar user">You</div>
    <div>
      <div class="who">You <span>just now</span></div>
      <div class="body">${escapeHtml(text)}</div>
    </div>
  `;
  thread.appendChild(node);
  node.scrollIntoView({ block: "end" });
}

function addBotMessage(result) {
  const path = result.decision.path;
  const skill = result.decision.skill ? ` / ${result.decision.skill}` : "";
  const cost = Number(result.cost.estimatedCostUsd).toFixed(4);
  const tools = result.toolCalls?.length
    ? `<p>Tools: ${escapeHtml(result.toolCalls.map((call) => call.name).join(", "))}</p>`
    : "<p>Tools: none. Fixed skill recipe.</p>";

  const node = document.createElement("article");
  node.className = "msg";
  node.innerHTML = `
    <div class="avatar bot">LD</div>
    <div>
      <div class="who">Lumen Desk <span>app · ${escapeHtml(result.mode)} mode</span></div>
      <div class="body">${renderMrkdwn(result.reply)}</div>
      <div class="decision">
        <strong class="path-${path}">${escapeHtml(path)}${escapeHtml(skill)}</strong>
        <p>${escapeHtml(result.decision.reason)}</p>
        <p>Estimated cost: $${cost}</p>
        ${tools}
      </div>
    </div>
  `;
  thread.appendChild(node);
  node.scrollIntoView({ block: "end" });

  const item = document.createElement("li");
  item.innerHTML = `
    <div class="path ${path}">${escapeHtml(path)}</div>
    <div>${escapeHtml(result.decision.reason)}</div>
    <div>cost $${cost}</div>
  `;
  logList.prepend(item);
}

async function sendMessage(text) {
  addUserMessage(text);
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: text }),
  });
  const payload = await response.json();
  if (!response.ok) {
    addBotMessage({
      reply: payload.error || "The demo could not route that message.",
      mode: "stub",
      decision: { path: "skill", skill: "help", reason: "The request was rejected before routing." },
      cost: { estimatedCostUsd: 0 },
      toolCalls: [],
    });
    return;
  }
  addBotMessage(payload);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  await sendMessage(text);
});

document.querySelectorAll(".samples button").forEach((button) => {
  button.addEventListener("click", async () => {
    await sendMessage(button.getAttribute("data-message") || "");
  });
});

document.querySelectorAll(".channel").forEach((link) => {
  link.addEventListener("click", async (event) => {
    event.preventDefault();
    document.querySelectorAll(".channel").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    if (link.getAttribute("href") === "#pipeline") {
      await sendMessage("Show the pipeline");
    }
  });
});

const welcome = document.createElement("article");
welcome.className = "msg";
welcome.innerHTML = `
  <div class="avatar bot">LD</div>
  <div>
    <div class="who">Lumen Desk <span>app · stub mode</span></div>
    <div class="body">Ask for an account summary or the pipeline. Those stay on the skill path. Comparisons, drafts, and QBR prep escalate to the agent.</div>
  </div>
`;
thread.appendChild(welcome);
