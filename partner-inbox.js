/* Shared Partner Inbox — only the explicitly shared message table is accessed. */
(function () {
  const SUPABASE_URL = "https://yvoaqoldfqknwrrelswh.supabase.co";
  const SUPABASE_KEY = "sb_publishable_Y-IJuTcDrlUuUnXB-Onvng_ayim_Xd-";
  const PAIR_ID = "d4c9b4a2-0e6a-492d-9b85-359bae9e21c4";
  const ALLOWED_EMAILS = ["ky.monette@gmail.com", "sroban93@yahoo.com"];
  const TYPES = [
    ["message", "Just a message"],
    ["love_note", "Love note"],
    ["appreciation", "Appreciation"],
    ["check_in", "How I'm doing"],
    ["need_right_now", "What I need right now"],
    ["memory", "A shared memory"]
  ];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  const fmt = s => {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleString([], {
      month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit"
    });
  };
  const state = { client:null, user:null, messages:[], loading:false, sending:false, composeOpen:true, error:"", note:"", unread:0, channel:null, draft:{feeling:"",need:"",otherNeed:"",appreciation:"",body:""} };
  const lastReadKey = () => "partner-inbox-last-read-" + (state.user?.id || "guest");
  const draftKey = () => "partner-inbox-draft-" + (state.user?.id || "guest");
  function loadDraft(){state.draft={feeling:"",need:"",otherNeed:"",appreciation:"",body:""};try{state.draft={...state.draft,...JSON.parse(localStorage.getItem(draftKey())||"{}")};}catch(_){}}
  function saveDraft(){try{localStorage.setItem(draftKey(),JSON.stringify(state.draft));}catch(_){}}
  function clearDraft(){state.draft={feeling:"",need:"",otherNeed:"",appreciation:"",body:""};try{localStorage.removeItem(draftKey());}catch(_){}}
  function draftSelected(k,v){return state.draft[k]===v?"selected":"";}
  let initialized = false;
  let loadRequestId = 0;

  function styles() {
    if (document.getElementById("partnerInboxStyles")) return;
    const style = document.createElement("style");
    style.id = "partnerInboxStyles";
    style.textContent = `
      .partner-inbox-tile{position:relative!important;overflow:hidden!important}
      .partner-inbox-tile i{font-style:normal}
      .partner-inbox-count{position:absolute;right:9px;top:8px;min-width:21px;padding:3px 6px;border-radius:20px;background:#ff3d91;color:#fff;font:800 10px system-ui;box-shadow:0 0 12px #ff3d91}
      .partner-page{display:grid;gap:14px}
      .partner-hero{padding:17px;border:1px solid var(--partner-accent,#35e7ff);border-radius:14px;background:linear-gradient(145deg,#151d32,#0a101e);box-shadow:inset 0 0 24px #35e7ff12,0 0 14px #35e7ff15}
      .partner-hero h2{margin:0 0 5px;font-size:clamp(20px,4vw,28px);color:var(--partner-accent,#7eeeff)}
      .partner-hero p{margin:0;color:#bdc9d9}
      .partner-auth,.partner-compose,.partner-message{padding:14px;border:1px solid #34485e;border-radius:12px;background:#0d1523;color:#f4f6fb}
      .partner-auth label,.partner-compose label{display:block;margin:9px 0 5px;color:#cbd5e1;font-size:12px}
      .partner-auth input,.partner-compose input,.partner-compose textarea,.partner-compose select{box-sizing:border-box;width:100%;padding:11px;border:1px solid #52647b;border-radius:8px;background:#080e19;color:#fff;font:inherit}
      .partner-compose textarea{min-height:95px;resize:vertical}
      .partner-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
      .partner-status{padding:10px 12px;border-radius:9px;background:#14253a;color:#b8d7ee;font-size:13px}
      .partner-status.error{background:#3a1823;color:#ffd2dc}
      .partner-thread{display:grid;gap:0}
      .partner-message{padding:0;border:0;border-bottom:1px solid #34485e;border-radius:0;background:transparent;color:#f4f6fb}
      .partner-message:last-child{border-bottom:0}
      .partner-message.outgoing,.partner-message.incoming{justify-self:stretch;max-width:none;background:transparent;border-color:#34485e}
      .partner-message-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0;padding:12px 2px;color:#9fb4c8;font-size:11px}
      .partner-message-type{color:var(--partner-accent,#7eeeff);font-weight:800;letter-spacing:.04em}
      .partner-message-body{padding:0 2px 13px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;font-size:13px}
      .partner-message summary{cursor:pointer;list-style:none}
      .partner-message summary::-webkit-details-marker{display:none}
      .partner-message summary:after{content:'＋';float:right;margin-left:8px;color:var(--partner-accent,#7eeeff);font-size:14px}
      .partner-message[open] summary:after{content:'−'}
      .partner-message[open] summary{margin-bottom:0}
      .partner-empty{padding:22px;text-align:center;border:1px dashed #52647b;border-radius:12px;color:#aebdce}
      .partner-small{font-size:11px;color:#91a3b8}
      .partner-page .btn{cursor:pointer}
      body[data-page="partnerInbox"] .partner-inbox-tile{outline:2px solid var(--partner-accent,#35e7ff)}
      @media(max-width:560px){.partner-message{max-width:96%}}
    `;
    document.head.appendChild(style);
  }

  function getClient() {
    if (state.client) return state.client;
    if (!window.supabase?.createClient) return null;
    state.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, storageKey:"sb-yvoaqoldfqknwrrelswh-dcc-auth" }
    });
    return state.client;
  }

  function tile() {
    const isHyrule = location.pathname.toLowerCase().includes("hyrule-command-center");
    const title = isHyrule ? "PARTNER MAIL" : "PARTNER INBOX";
    const subtitle = isHyrule ? "A MESSAGE FROM YOUR COMPANION" : "A MESSAGE FROM YOUR PARTY";
    return `<button class="module partner-inbox-tile ${isHyrule ? "hyrule-module" : ""}" data-id="partnerInbox" onclick="go('partnerInbox')"><span class="partner-inbox-count" id="partnerInboxTileBadge" style="display:${state.unread ? "inline-block" : "none"}">${state.unread ? String(state.unread) : ""}</span><i>💌</i><b>${title}</b><small>${subtitle}</small></button>`;
  }

  function addTileToHome() {
    const previous = window.home;
    if (typeof previous !== "function" || previous.__partnerWrapped) return;
    const wrapped = function () {
      const html = previous.apply(this, arguments);
      if (html.includes("partner-inbox-tile")) return html;
      return html.replace(/(<div class="modulegrid">[\s\S]*?)(<\/div>\s*$)/, "$1" + tile() + "$2");
    };
    wrapped.__partnerWrapped = true;
    window.home = wrapped;
    try { home = wrapped; } catch (_) {}
  }

  function updateTileBadge() {
    const badge = document.getElementById("partnerInboxTileBadge");
    if (badge) badge.textContent = state.unread ? String(state.unread) : "✦";
    if (badge) badge.style.display = state.unread ? "inline-block" : "none";
  }

  function pageHtml() {
    const isHyrule = location.pathname.toLowerCase().includes("hyrule-command-center");
    document.documentElement.style.setProperty("--partner-accent", isHyrule ? "#e8c56a" : "#00eaff");
    const title = isHyrule ? "A LETTER FROM YOUR COMPANION" : "A MESSAGE FROM YOUR PARTY";
    const subtitle = isHyrule
      ? "A quiet corner of the kingdom for notes, check-ins, and memories shared between you."
      : "A quiet corner outside the dungeon noise for notes, check-ins, and memories shared between you.";
    if (!getClient()) return `<div class="partner-page"><section class="partner-hero"><h2>${title}</h2><p>${subtitle}</p></section><div class="partner-status error">The message service could not load. Check your connection and refresh the page.</div></div>`;
    if (!state.user) return `
      <div class="partner-page">
        <section class="partner-hero"><h2>${title}</h2><p>${subtitle}</p></section>
        <section class="partner-auth">
          <h3>Sign in to your shared inbox</h3>
          <p class="partner-small">Use the email address already connected to this Partner Inbox. We'll send you a one-time sign-in link.</p>
          <form onsubmit="window.partnerInboxSignIn(event)">
            <label for="partnerInboxEmail">Email address</label>
            <input id="partnerInboxEmail" type="email" autocomplete="email" placeholder="you@example.com" required>
            <div class="partner-actions"><button class="btn gold" type="submit">Send sign-in link</button></div>
          </form>
          <div id="partnerInboxNotice" class="partner-status" style="display:none;margin-top:12px"></div>
        </section>
      </div>`;
    const messages = [...state.messages].reverse().map(m => {
      const outgoing = m.sender_id === state.user.id;
      const type = TYPES.find(x => x[0] === m.message_type)?.[1] || "Message";
      return `<details class="partner-message ${outgoing ? "outgoing" : "incoming"}"><summary><div class="partner-message-head"><span class="partner-message-type">${esc(type)}</span><span>${outgoing ? "You" : "Your partner"} · ${esc(fmt(m.created_at))}</span></div></summary><div class="partner-message-body">${esc(String(m.body || "").replace(/\\\\n/g, "\\n"))}</div></details>`;
    }).join("");    const composeSection = state.composeOpen ? `
        <section class="partner-compose">
          <h3>A little check-in 💛</h3>
          <p class="partner-small">A small way to let each other in. Honest answers are welcome; there's no wrong answer.</p>
          <form onsubmit="window.partnerInboxSend(event)">
            <label for="partnerInboxFeeling">How are you feeling today?</label>
            <select id="partnerInboxFeeling" required>
              <option value="" ${draftSelected("feeling","")}>Choose what fits best…</option>
              <option ${draftSelected("feeling","Pretty good — feeling connected")}>Pretty good — feeling connected</option>
              <option ${draftSelected("feeling","Okay, just taking the day as it comes")}>Okay, just taking the day as it comes</option>
              <option ${draftSelected("feeling","Stressed or overwhelmed")}>Stressed or overwhelmed</option>
              <option ${draftSelected("feeling","Sad or a little low")}>Sad or a little low</option>
              <option ${draftSelected("feeling","Anxious or unsettled")}>Anxious or unsettled</option>
              <option ${draftSelected("feeling","Tired and needing some quiet")}>Tired and needing some quiet</option>
              <option ${draftSelected("feeling","Disconnected and could use closeness")}>Disconnected and could use closeness</option>
              <option ${draftSelected("feeling","Not sure yet")}>Not sure yet</option>
            </select>
            <label for="partnerInboxNeed">What do you need from me today?</label>
            <select id="partnerInboxNeed" required onchange="window.partnerInboxToggleOtherNeed()">
              <option value="" ${draftSelected("need","")}>Choose what would help…</option>
              <option ${draftSelected("need","A little reassurance")}>A little reassurance</option>
              <option ${draftSelected("need","Affection or a reminder that we're okay")}>Affection or a reminder that we're okay</option>
              <option ${draftSelected("need","Someone to listen — no fixing")}>Someone to listen — no fixing</option>
              <option ${draftSelected("need","Practical help or a hand with something")}>Practical help or a hand with something</option>
              <option ${draftSelected("need","Quality time and attention")}>Quality time and attention</option>
              <option ${draftSelected("need","Patience and a little extra understanding")}>Patience and a little extra understanding</option>
              <option ${draftSelected("need","Space, but still knowing we're connected")}>Space, but still knowing we're connected</option>
              <option ${draftSelected("need","Help figuring out what I need")}>Help figuring out what I need</option>
              <option ${draftSelected("need","Nothing specific — just wanted to check in")}>Nothing specific — just wanted to check in</option>
              <option value="Other" ${draftSelected("need","Other")}>Other</option>
            </select>
            <div id="partnerInboxOtherNeedWrap" style="display:${state.draft.need === "Other" ? "block" : "none"}">
              <label for="partnerInboxOtherNeed">Tell me what you need</label>
              <textarea id="partnerInboxOtherNeed" maxlength="1000" placeholder="Write what you need from me…">${esc(state.draft.otherNeed || "")}</textarea>
            </div>
            <label for="partnerInboxAppreciation">One thing I appreciate about you today (optional)</label>
            <input id="partnerInboxAppreciation" maxlength="240" placeholder="Something you did, a little thing, or just you…" value="${esc(state.draft.appreciation || "")}">
            <label for="partnerInboxBody">Anything else on my heart? (optional)</label>
            <textarea id="partnerInboxBody" maxlength="3000" placeholder="Tell me more, send a love note, or just say what's on your mind…">${esc(state.draft.body || "")}</textarea>
            <input type="hidden" id="partnerInboxType" value="check_in">
            <div class="partner-actions"><button class="btn gold" id="partnerInboxSendButton" type="button" ${state.sending ? "disabled" : ""}>Send my check-in 💌</button></div>
          </form>
        </section>` : `
        <section class="partner-compose">
          <h3>Message sent 💌</h3>
          <p class="partner-small">Your message is saved and visible in your inbox below.</p>
          <div class="partner-actions"><button class="btn gold" type="button" onclick="window.partnerInboxCompose()">Send another message</button></div>
        </section>`;
    return `
      <div class="partner-page">
        <section class="partner-hero"><h2>${title}</h2><p>${subtitle}</p><div class="partner-actions"><span class="partner-small">Signed in as ${esc(state.user.email)}</span><button class="btn" onclick="window.partnerInboxRefresh()">↻ Refresh</button><button class="btn" onclick="window.partnerInboxSignOut()">Sign out</button></div></section>
        <div id="partnerInboxNotice" class="partner-status ${state.error ? "error" : ""}" ${state.error ? "" : "style=\"display:none\""}>${esc(state.error || state.note)}</div>
        ${composeSection}
        <section class="partner-compose"><div class="row between"><h3>Inbox</h3><span class="partner-small">${state.messages.length} messages</span></div>
          <div class="partner-thread">${messages || (state.loading ? '<div class="partner-empty">Loading your shared messages…</div>' : '<div class="partner-empty">No messages yet. You can start the conversation.</div>')}</div>
        </section>
        <p class="partner-small">Only messages in this shared inbox are connected. Your daily pages, habits, budgets, and other planner records stay separate.</p>
      </div>`;
  }

  function renderConversation() {
    if (document.body.dataset.page !== "partnerInbox") return;
    const view = document.getElementById("view");
    if (!view) return;
    const fresh = document.createElement("div");
    fresh.innerHTML = pageHtml();
    const currentThread = view.querySelector(".partner-thread");
    const freshThread = fresh.querySelector(".partner-thread");
    if (currentThread && freshThread) currentThread.innerHTML = freshThread.innerHTML;
    const currentCount = view.querySelector(".partner-compose .row .partner-small");
    const freshCount = fresh.querySelector(".partner-compose .row .partner-small");
    if (currentCount && freshCount) currentCount.textContent = freshCount.textContent;
    const currentNotice = view.querySelector("#partnerInboxNotice");
    if (currentNotice) {
      if (state.error) {
        currentNotice.style.display = "block";
        currentNotice.className = "partner-status error";
        currentNotice.textContent = state.error;
      } else {
        currentNotice.style.display = "none";
        currentNotice.className = "partner-status";
        currentNotice.textContent = "";
      }
    }
  }

  function subscribeToMessages() {
    if (!state.client || !state.user || state.channel) return;
    try {
      state.channel = state.client.channel("partner-inbox-" + PAIR_ID)
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "partner_messages",
          filter: "pair_id=eq." + PAIR_ID
        }, payload => {
          const message = payload?.new;
          if (!message?.id || state.messages.some(m => m.id === message.id)) return;
          state.messages.push(message);
          state.messages.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
          if (message.sender_id !== state.user?.id) state.unread += 1;
          updateTileBadge();
          renderConversation();
        })
        .subscribe();
    } catch (_) {
      state.channel = null; // The regular refresh loop remains the fallback.
    }
  }

  async function loadMessages(markRead = false) {
    const client = getClient();
    if (!client || !state.user) return;
    const requestId = ++loadRequestId;
    state.loading = true;
    try {
      const { data, error } = await client.from("partner_messages")
        .select("id,pair_id,sender_id,body,message_type,created_at")
        .eq("pair_id", PAIR_ID)
        .order("created_at", { ascending:true });
      if (error) throw error;
      // Ignore an older overlapping fetch if a newer refresh has already
      // completed. Merge instead of replacing so realtime INSERTs survive.
      if (requestId !== loadRequestId) return;
      const byId = new Map(state.messages.map(message => [message.id, message]));
      for (const message of (data || [])) byId.set(message.id, message);
      state.messages = [...byId.values()].sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
      const lastRead = localStorage.getItem(lastReadKey()) || "1970-01-01T00:00:00.000Z";
      state.unread = state.messages.filter(m => m.sender_id !== state.user.id && new Date(m.created_at) > new Date(lastRead)).length;
      if (markRead) {
        const newest = state.messages[state.messages.length - 1]?.created_at || new Date().toISOString();
        localStorage.setItem(lastReadKey(), newest);
        state.unread = 0;
      }
      state.error = "";
    } catch (e) {
      if (requestId !== loadRequestId) return;
      state.error = e?.message || "Could not load messages.";
    } finally {
      if (requestId === loadRequestId) {
        state.loading = false;
        updateTileBadge();
        renderConversation();
      }
    }
  }

  async function ensureInboxSessionAndLoad(markRead = false) {
    const client = getClient();
    if (!client) {
      state.error = "The message service could not load. Check your connection and refresh.";
      renderConversation();
      return;
    }
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      const user = data?.session?.user || null;
      if (!user) {
        state.user = null;
        state.messages = [];
        state.unread = 0;
        state.error = "Your sign-in session has expired. Sign in again to view your shared messages.";
        updateTileBadge();
        if (typeof window.render === "function" && document.body.dataset.page === "partnerInbox") window.render();
        return;
      }
      state.user = user;
      loadDraft();
      await loadMessages(markRead);
    } catch (e) {
      state.error = e?.message || "Could not restore your inbox session. Please refresh and try again.";
      renderConversation();
    }
  }

  async function refresh() {
    await loadMessages();
    if (document.body.dataset.page !== "partnerInbox") return;
    const view = document.getElementById("view");
    if (!view) return;

    // Update only the conversation area. Re-rendering the whole planner every
    // 15 seconds steals focus from the check-in fields while someone is typing.
    const fresh = document.createElement("div");
    fresh.innerHTML = pageHtml();
    const currentThread = view.querySelector(".partner-thread");
    const freshThread = fresh.querySelector(".partner-thread");
    if (currentThread && freshThread) currentThread.innerHTML = freshThread.innerHTML;

    const currentCount = view.querySelector(".partner-compose .row .partner-small");
    const freshCount = fresh.querySelector(".partner-compose .row .partner-small");
    if (currentCount && freshCount) currentCount.textContent = freshCount.textContent;

    const currentNotice = view.querySelector("#partnerInboxNotice");
    const freshNotice = fresh.querySelector("#partnerInboxNotice");
    if (currentNotice && freshNotice && state.error) {
      currentNotice.style.display = "block";
      currentNotice.className = "partner-status error";
      currentNotice.textContent = state.error;
    }
  }

  window.partnerInboxSignIn = async function (event) {
    event.preventDefault();
    const email = document.getElementById("partnerInboxEmail")?.value.trim().toLowerCase();
    const notice = document.getElementById("partnerInboxNotice");
    if (!ALLOWED_EMAILS.includes(email)) {
      if (notice) { notice.style.display="block"; notice.className="partner-status error"; notice.textContent="That email is not a member of this shared inbox."; }
      return;
    }
    const client = getClient();
    try {
      const { error } = await client.auth.signInWithOtp({
        email,
        options:{ emailRedirectTo: location.href.split("#")[0], shouldCreateUser:false }
      });
      if (error) throw error;
      if (notice) { notice.style.display="block"; notice.className="partner-status"; notice.textContent="Sign-in link sent. Open the email on this device to finish signing in."; }
    } catch (e) {
      if (notice) { notice.style.display="block"; notice.className="partner-status error"; notice.textContent=e.message || "Could not send sign-in link."; }
    }
  };

  window.partnerInboxSignOut = async function () {
    const client = getClient();
    if (client) await client.auth.signOut();
    state.user = null; state.messages = []; state.unread = 0;
    window.go("partnerInbox");
  };

  window.partnerInboxSend = async function (event) {
    event.preventDefault();
    const notice = document.getElementById("partnerInboxNotice");
    const showError = message => {
      state.error = message;
      state.note = "";
      saveDraft();
      if (notice) { notice.style.display="block"; notice.className="partner-status error"; notice.textContent=message; }
    };
    if (state.sending) return;
    const feeling = document.getElementById("partnerInboxFeeling")?.value || "";
    const need = document.getElementById("partnerInboxNeed")?.value || "";
    const otherNeed = document.getElementById("partnerInboxOtherNeed")?.value.trim() || "";
    const appreciation = document.getElementById("partnerInboxAppreciation")?.value.trim() || "";
    const note = document.getElementById("partnerInboxBody")?.value.trim() || "";
    const message_type = document.getElementById("partnerInboxType")?.value || "check_in";
    if (!feeling || !need || (need === "Other" && !otherNeed)) {
      showError(need === "Other" && !otherNeed ? "Please fill in what you need before sending." : "Choose how you're feeling and what you need before sending.");
      return;
    }
    const client = getClient();
    if (!client) {
      showError("The message service isn't connected. Check your internet connection and refresh.");
      return;
    }
    state.sending = true;
    state.note = "Sending your message…";
    if (notice) { notice.style.display="block"; notice.className="partner-status"; notice.textContent=state.note; }
    const sendButton = event.submitter;
    if (sendButton) { sendButton.disabled = true; sendButton.textContent = "Sending…"; }
    try {
      if (!state.user) {
        const { data, error } = await client.auth.getSession();
        if (error) throw error;
        state.user = data?.session?.user || null;
      }
      if (!state.user) throw new Error("Your sign-in session has expired. Sign out, sign back in, and try again.");
      const body = [
        "HOW I'M FEELING: " + feeling,
        "WHAT I NEED FROM YOU: " + (need === "Other" ? "Other — " + otherNeed : need),
        appreciation ? "SOMETHING I APPRECIATE: " + appreciation : "",
        note ? "A NOTE FROM ME: " + note : ""
      ].filter(Boolean).join("\n\n");
      // Ask PostgREST to return the exact row it saved. This is a stronger
      // confirmation than searching by message text after the insert.
      const { data: savedMessage, error } = await client.from("partner_messages")
        .insert({ pair_id:PAIR_ID, sender_id:state.user.id, body, message_type })
        .select("id,pair_id,sender_id,body,message_type,created_at")
        .single();
      if (error) throw error;
      if (!savedMessage?.id) throw new Error("The server did not confirm the saved message. Please refresh the conversation before trying again.");

      // Refresh history, but never discard a server-confirmed message just
      // because the follow-up history read is temporarily delayed or fails.
      await loadMessages();
      if (!state.messages.some(m => m.id === savedMessage.id)) {
        state.messages.push(savedMessage);
        state.messages.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
      }
      state.error = "";
      state.note = "Message sent and saved.";

      clearDraft();
      document.getElementById("partnerInboxBody").value = "";
      document.getElementById("partnerInboxFeeling").value = "";
      document.getElementById("partnerInboxNeed").value = "";
      document.getElementById("partnerInboxOtherNeed").value = "";
      document.getElementById("partnerInboxOtherNeedWrap").style.display = "none";
      document.getElementById("partnerInboxAppreciation").value = "";
      state.note = "";
      state.error = "";
      state.composeOpen = false;
    } catch (e) {
      showError(e?.message || "Message could not be sent. Please try again.");
    } finally {
      state.sending = false;
      if (typeof window.render === "function" && document.body.dataset.page === "partnerInbox") window.render();
    }
  };

  window.partnerInboxToggleOtherNeed = function () {
    const select = document.getElementById("partnerInboxNeed");
    const wrap = document.getElementById("partnerInboxOtherNeedWrap");
    const field = document.getElementById("partnerInboxOtherNeed");
    const show = select?.value === "Other";
    if (wrap) wrap.style.display = show ? "block" : "none";
    if (field) field.required = !!show;
  };

  window.partnerInboxCompose = function () {
    state.composeOpen = true;
    state.error = "";
    state.note = "";
    window.render();
  };

  window.partnerInboxRefresh = async function () {
    await ensureInboxSessionAndLoad(true);
    if (document.body.dataset.page === "partnerInbox" && typeof window.render === "function") window.render();
    renderConversation();
  };

  window.partnerInboxGetSession = async function () {
    const client = getClient();
    if (!client) throw new Error("Sign-in service is still loading. Refresh and try again.");
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return { client, user: data?.session?.user || null };
  };

  window.partnerInboxPage = function () {
    styles();
    return pageHtml();
  };
  /* Expose the page under the exact route key used by both planners. */
  window.partnerInbox = window.partnerInboxPage;
  try { partnerInbox = window.partnerInboxPage; } catch (_) {}

  function install() {
    if(!window.__partnerInboxDraftBound){const capture=e=>{const map={partnerInboxFeeling:"feeling",partnerInboxNeed:"need",partnerInboxOtherNeed:"otherNeed",partnerInboxAppreciation:"appreciation",partnerInboxBody:"body"};const k=map[e.target?.id];if(k){state.draft[k]=e.target.value;saveDraft();}};document.addEventListener("input",capture);document.addEventListener("change",capture);window.__partnerInboxDraftBound=true;}
    styles();
    // Delegate the send click so it works reliably after planner page re-renders.
    if (!window.__partnerInboxSendClickBound) {
      document.addEventListener("click", function (event) {
        const button = event.target.closest("#partnerInboxSendButton");
        if (!button) return;
        event.preventDefault();
        if (typeof window.partnerInboxSend !== "function") {
          const notice = document.getElementById("partnerInboxNotice");
          if (notice) {
            notice.style.display = "block";
            notice.className = "partner-status error";
            notice.textContent = "The send feature did not load. Refresh the planner and try again.";
          }
          return;
        }
        window.partnerInboxSend({ preventDefault() {}, submitter: button });
      });
      window.__partnerInboxSendClickBound = true;
    }
    if (typeof window.go === "function" && !window.go.__partnerWrapped) {
      const originalGo = window.go;
      const wrappedGo = function (p) {
        document.body.dataset.page = p;
        return originalGo.apply(this, arguments);
      };
      wrappedGo.__partnerWrapped = true;
      window.go = wrappedGo;
      try { go = wrappedGo; } catch (_) {}
      const originalGoWithInbox = wrappedGo;
      const goWithInbox = function (p) {
        const result = originalGoWithInbox.apply(this, arguments);
        if (p === "partnerInbox") {
          ensureInboxSessionAndLoad(true).then(() => { if (document.body.dataset.page === "partnerInbox" && typeof window.render === "function") window.render(); });
        }
        return result;
      };
      goWithInbox.__partnerWrapped = true;
      window.go = goWithInbox;
      try { go = goWithInbox; } catch (_) {}
    }
    if (Array.isArray(pages) && !pages.some(p => p[0] === "partnerInbox")) {
      pages.push(["partnerInbox", "✉", "Partner Inbox"]);
    }
    addTileToHome();
    if (!window.__partnerInboxPolling) {
      window.__partnerInboxPolling = true;
      window.setInterval(() => {
        if (document.visibilityState === "visible" &&
            document.body.dataset.page === "partnerInbox" &&
            state.user && !state.loading) refresh();
      }, 10000);
      const refreshWhenVisible = () => {
        if (document.visibilityState === "visible" && document.body.dataset.page === "partnerInbox" && state.user && !state.loading) refresh();
      };
      document.addEventListener("visibilitychange", refreshWhenVisible);
      window.addEventListener("focus", refreshWhenVisible);
    }
    if (!initialized) {
      initialized = true;
      const client = getClient();
      if (client) {
        client.auth.getSession().then(({ data }) => {
          state.user = data?.session?.user || null;
          if (state.user) subscribeToMessages();
          if (state.user) loadMessages(document.body.dataset.page === "partnerInbox").then(() => {
            if (document.body.dataset.page === "partnerInbox" && typeof window.render === "function") window.render();
          });
        });
        client.auth.onAuthStateChange((_event, session) => {
          state.user = session?.user || null;
          if (state.channel) { state.client.removeChannel(state.channel); state.channel = null; }
          if (state.user) subscribeToMessages();
          window.dispatchEvent(new Event("partnerInboxAuthChanged"));
          if (state.user) loadMessages(document.body.dataset.page === "partnerInbox");
          else { state.messages = []; state.unread = 0; updateTileBadge(); }
          if (document.body.dataset.page === "partnerInbox" && typeof window.render === "function") window.render();
        });
      }
    }
    try { if (typeof page !== "undefined" && page === "home") document.body.dataset.page = "home"; } catch (_) {}
    if (document.getElementById("view") && document.body.dataset.page === "home") {
      try { window.render(); } catch (_) {}
    }
  }

  if (!document.querySelector('script[data-partner-supabase]')) {
    const sdk = document.createElement("script");
    sdk.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    sdk.dataset.partnerSupabase = "true";
    sdk.onload = install;
    sdk.onerror = () => { install(); };
    document.head.appendChild(sdk);
  } else {
    install();
  }
  window.addEventListener("load", install);
})();