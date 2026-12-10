// Copyright (C) 2015-2026 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
(function () {
  if (window.location.pathname.startsWith("/ai-chat") || document.getElementById("sof-chat-btn")) return;

  const styles = document.createElement("style");
  styles.textContent = `
    #sof-chat-btn{position:fixed;bottom:24px;right:24px;z-index:9999;border:2px solid #fff;border-radius:28px;padding:12px 18px;background:#001c6b;color:#fff;font:700 14px Arial,sans-serif;box-shadow:0 6px 18px #0005;cursor:pointer}
    #sof-chat-box{position:fixed;bottom:82px;right:24px;z-index:10000;width:360px;max-width:calc(100vw - 48px);height:500px;max-height:calc(100dvh - 110px);display:none;flex-direction:column;overflow:hidden;border:1px solid #fff;border-radius:14px;background:#001c6b;color:#fff;font:14px/1.45 Arial,sans-serif;box-shadow:0 12px 32px #0007}
    #sof-chat-box.open{display:flex}
    #sof-chat-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;background:#00144d;border-bottom:1px solid #fff;font-weight:700}
    #sof-chat-head button{color:inherit;background:transparent;border:0;font-size:18px;cursor:pointer}
    .sof-header-actions{display:flex;align-items:center;gap:8px}
    .sof-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border-radius:6px}
    #sof-chat-human{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#00144d;border-bottom:1px solid #fff;font-size:12px}
    #sof-chat-human strong{margin-right:auto}
    #sof-chat-human a{color:#fff;text-decoration:none;border:1px solid #fff;border-radius:16px;padding:4px 8px}
    #sof-chat-messages{display:flex;flex:1;min-height:0;flex-direction:column;gap:9px;overflow:auto;padding:12px;background:#002387}
    .sof-chat-msg{max-width:86%;padding:9px 12px;border-radius:10px;overflow-wrap:anywhere;white-space:pre-wrap}
    .sof-chat-bot{align-self:flex-start;background:#00144d;border:1px solid #fff;color:#fff}
    .sof-chat-user{align-self:flex-end;background:#fff;color:#001c6b}
    #sof-chat-quick{display:flex;flex-wrap:wrap;gap:7px;padding:8px 10px;background:#002387}
    #sof-chat-quick button{padding:7px 10px;border:1px solid #fff;border-radius:18px;background:#001c6b;color:#fff;font-size:12px;font-weight:700;cursor:pointer}
    #sof-chat-form{display:flex;border-top:1px solid #fff;background:#00144d}
    #sof-chat-input{flex:1;min-width:0;padding:12px;border:0;outline:0;background:transparent;color:#fff;font:inherit}
    #sof-chat-input::placeholder{color:#fff}
    #sof-chat-form button{padding:0 16px;border:0;background:#001c6b;color:#fff;font-weight:700;cursor:pointer}
    @media(max-width:480px){#sof-chat-box{right:12px;bottom:76px;width:calc(100vw - 24px);max-width:none;height:min(560px,calc(100dvh - 100px))}#sof-chat-btn{right:12px;bottom:12px}}
  `;
  document.head.appendChild(styles);

  const widget = document.createElement("section");
  widget.id = "sof-chat-box";
  widget.setAttribute("role", "dialog");
  widget.setAttribute("aria-label", "School Of Freelancing AI Support");
  widget.innerHTML = `
    <div id="sof-chat-head"><span>Ask AI Support</span><span class="sof-header-actions"><button type="button" class="sof-icon-btn" id="sof-chat-expand" aria-label="Open full-screen AI chat"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button><button type="button" class="sof-icon-btn" id="sof-chat-close" aria-label="Close chat">×</button></span></div>
    <div id="sof-chat-human"><strong>Live Human · 24/7</strong><a href="https://wa.me/8801748973769" target="_blank" rel="noopener">WhatsApp</a><a href="https://t.me/SchoolOfFreelancingTraining" target="_blank" rel="noopener">Telegram</a></div>
    <div id="sof-chat-messages" aria-live="polite"><div class="sof-chat-msg sof-chat-bot">Hi! Choose a topic or ask us about our training and technical support.</div></div>
    <div id="sof-chat-quick"><button type="button" data-kind="training">Freelancing Training</button><button type="button" data-kind="support">Technical Support</button></div>
    <form id="sof-chat-form"><input id="sof-chat-input" type="text" placeholder="Ask a question..." aria-label="Your message" required><button type="submit">Send</button></form>
  `;
  document.body.appendChild(widget);

  const toggle = document.createElement("button");
  toggle.id = "sof-chat-btn";
  toggle.type = "button";
  toggle.textContent = "💬 Ask AI Support";
  toggle.setAttribute("aria-expanded", "false");
  document.body.appendChild(toggle);

  const messages = widget.querySelector("#sof-chat-messages");
  const input = widget.querySelector("#sof-chat-input");
  const quick = widget.querySelector("#sof-chat-quick");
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
    item.className = `sof-chat-msg sof-chat-${role}`;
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
  widget.querySelector("#sof-chat-close").addEventListener("click", () => {
    widget.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  });
  widget.querySelector("#sof-chat-expand").addEventListener("click", () => {
    window.open("/ai-chat/", "SOF_AIChat", `popup=yes,width=${screen.availWidth},height=${screen.availHeight},left=0,top=0,resizable=yes,scrollbars=yes`);
  });
  quick.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => askCategory(button.dataset.kind)));
  widget.querySelector("#sof-chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = "";
    send(value);
  });
})();
