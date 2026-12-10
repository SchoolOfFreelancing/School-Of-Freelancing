// Copyright (C) 2015-2026 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
(function () {
  if (document.getElementById("sof-global-chat-btn")) return;

  const styles = document.createElement("style");
  styles.textContent = `
    #sof-global-chat-btn{position:fixed;left:24px;bottom:24px;z-index:12000;border:2px solid #93c5fd;border-radius:28px;padding:12px 18px;background:#fff;color:#001c6b;font:700 14px Arial,sans-serif;box-shadow:0 6px 18px #0005;cursor:pointer}
    #sof-global-chat{position:fixed;left:24px;bottom:82px;z-index:12000;width:360px;max-width:calc(100vw - 48px);height:500px;max-height:calc(100dvh - 110px);display:none;flex-direction:column;overflow:hidden;border:1px solid #3b82f6;border-radius:14px;background:#001c6b;color:#fff;font:14px/1.45 Arial,sans-serif;box-shadow:0 12px 32px #0007}
    #sof-global-chat.open{display:flex}
    #sof-global-chat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;background:#00144d;border-bottom:1px solid #1e40af;font-weight:700}
    #sof-global-chat-head button{color:inherit;background:transparent;border:0;font-size:18px;cursor:pointer}
    #sof-global-chat-human{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#00144d;border-bottom:1px solid #1e40af;font-size:12px}
    #sof-global-chat-human strong{margin-right:auto}
    #sof-global-chat-human a{color:#fff;text-decoration:none;border:1px solid #60a5fa;border-radius:16px;padding:4px 8px}
    #sof-global-chat-messages{display:flex;flex:1;min-height:0;flex-direction:column;gap:9px;overflow:auto;padding:12px;background:#002387}
    .sof-global-msg{max-width:86%;padding:9px 12px;border-radius:10px;overflow-wrap:anywhere;white-space:pre-wrap}
    .sof-global-bot{align-self:flex-start;background:#00144d;border:1px solid #2563eb;color:#fff}
    .sof-global-user{align-self:flex-end;background:#fff;color:#001c6b}
    #sof-global-chat-quick{display:flex;flex-wrap:wrap;gap:7px;padding:8px 10px;background:#002387}
    #sof-global-chat-quick button{padding:7px 10px;border:1px solid #60a5fa;border-radius:18px;background:#1e40af;color:#fff;font-size:12px;font-weight:700;cursor:pointer}
    #sof-global-chat-form{display:flex;border-top:1px solid #1e40af;background:#00144d}
    #sof-global-chat-input{flex:1;min-width:0;padding:12px;border:0;outline:0;background:transparent;color:#fff;font:inherit}
    #sof-global-chat-input::placeholder{color:#bfdbfe}
    #sof-global-chat-form button{padding:0 16px;border:0;background:#2563eb;color:#fff;font-weight:700;cursor:pointer}
    @media(max-width:480px){#sof-global-chat{left:12px;bottom:76px;width:calc(100vw - 24px);max-width:none;height:min(560px,calc(100dvh - 100px))}#sof-global-chat-btn{left:12px;bottom:12px}}
  `;
  document.head.appendChild(styles);

  const widget = document.createElement("section");
  widget.id = "sof-global-chat";
  widget.setAttribute("role", "dialog");
  widget.setAttribute("aria-label", "School Of Freelancing AI Support");
  widget.innerHTML = `
    <div id="sof-global-chat-head"><span>Ask AI Support</span><span><button type="button" id="sof-global-chat-expand" aria-label="Open full-screen AI chat">⛶</button><button type="button" id="sof-global-chat-close" aria-label="Close chat">×</button></span></div>
    <div id="sof-global-chat-human"><strong>Live Human · 24/7</strong><a href="https://wa.me/8801748973769" target="_blank" rel="noopener">WhatsApp</a><a href="https://t.me/SchoolOfFreelancingTraining" target="_blank" rel="noopener">Telegram</a></div>
    <div id="sof-global-chat-messages" aria-live="polite"><div class="sof-global-msg sof-global-bot">Hi! Choose a topic or ask us about our training and technical support.</div></div>
    <div id="sof-global-chat-quick"><button type="button" data-kind="training">Freelancing Training</button><button type="button" data-kind="support">Technical Support</button></div>
    <form id="sof-global-chat-form"><input id="sof-global-chat-input" type="text" placeholder="Ask a question..." aria-label="Your message" required><button type="submit">Send</button></form>
  `;
  document.body.appendChild(widget);

  const toggle = document.createElement("button");
  toggle.id = "sof-global-chat-btn";
  toggle.type = "button";
  toggle.textContent = "💬 Ask AI Support";
  toggle.setAttribute("aria-expanded", "false");
  document.body.appendChild(toggle);

  const messages = widget.querySelector("#sof-global-chat-messages");
  const input = widget.querySelector("#sof-global-chat-input");
  const quick = widget.querySelector("#sof-global-chat-quick");
  const history = [];

  function linkify(value) {
    const escaped = value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    return escaped.replace(/(https:\/\/[^\s<]+|\+8801748973769|@SchoolOfFreelancingTraining)/g, (match) => {
      let url = match;
      if (match === "+8801748973769") url = "https://wa.me/8801748973769";
      if (match === "@SchoolOfFreelancingTraining") url = "https://t.me/SchoolOfFreelancingTraining";
      return `<a href="${url}" target="_blank" rel="noopener">${match}</a>`;
    });
  }

  function addMessage(value, role) {
    const item = document.createElement("div");
    item.className = `sof-global-msg sof-global-${role}`;
    if (role === "bot") item.innerHTML = linkify(value);
    else item.textContent = value;
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
    return item;
  }

  function askCategory(kind) {
    quick.remove();
    const prompt = kind === "training" ? "Which Freelancing Training are you interested in?" : "Which Technical support you need?";
    addMessage(prompt, "bot");
    history.push({ role: "assistant", content: prompt });
    input.focus();
  }

  async function send(value) {
    const text = value.trim();
    if (!text) return;
    if (quick.isConnected) quick.remove();
    addMessage(text, "user");
    history.push({ role: "user", content: text });
    const pending = addMessage("Thinking...", "bot");
    input.disabled = true;
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history }) });
      const data = await response.json();
      const answer = data.response || "Please contact us via WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining).";
      pending.innerHTML = linkify(answer);
      history.push({ role: "assistant", content: answer });
    } catch {
      pending.innerHTML = linkify("Connection error. Please contact us via WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining).");
    } finally {
      input.disabled = false;
      input.focus();
    }
  }

  toggle.addEventListener("click", () => {
    const open = widget.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    if (open) input.focus();
  });
  widget.querySelector("#sof-global-chat-close").addEventListener("click", () => {
    widget.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  });
  widget.querySelector("#sof-global-chat-expand").addEventListener("click", () => {
    window.open("/ai-chat/", "SOF_AIChat", `popup=yes,width=${screen.availWidth},height=${screen.availHeight},left=0,top=0,resizable=yes,scrollbars=yes`);
  });
  quick.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => askCategory(button.dataset.kind)));
  widget.querySelector("#sof-global-chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = "";
    send(value);
  });
})();
