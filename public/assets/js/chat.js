// chat.js — OG behavior, wired to your config.js

(function () {
  // --- pull settings from window.UI_CONFIG with safe fallbacks ---
  // const CFG = (window.UI_CONFIG || {});
  // const API = (CFG.apiEndpoints || {});
  // const COLORS = (CFG.colors || {
  //   agent: "MistyRose",
  //   weather: "#b2ebff",
  //   market: "yellow",
  //   oracle: "gold",
  //   person: "PaleGreen",
  // });

  // Build a full endpoint URL: base may have trailing slash, path may not
  function urlFor(path) {
    const base = API.base || (window.API_BASE ? (window.API_BASE + "/") : "/");
    return base.replace(/\/+$/, "") + "/" + String(path || "").replace(/^\/+/, "");
  }

  // ---- GET /chat (render) ----
  async function getChat() {
    try {
      const res = await fetch(urlFor(API.chat || "chat"), { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const chat = await res.json();

      $("#chat").html("");
      chat.forEach(msg => {
        const color = COLORS[msg.entityType] || "white";
        $("#chat").append(
          `<div class="chatLine">
            <span class="chatEntity" style="color:${color}">${msg.agent}: </span>
            <span class="chatEntity" style="color:${color}">${msg.chat}</span>
          </div>`
        );
      });

      // auto-scroll to bottom
      const el = $("#chat")[0];
      if (el) el.scrollTop = el.scrollHeight;
    } catch (err) {
      console.error("Error updating chat:", err);
    }
  }

  // ---- POST /userchat ----
  $("#userChat").on("submit", function (event) {
    event.preventDefault();
    $.ajax({
      url: urlFor(API.userChat || "userchat"),
      type: "POST",
      data: $(this).serialize(),
      success: function (data) {
        // console.log("chat OK:", data);
        $("#userChat")[0].reset();
      },
      error: function (xhr) {
        console.error("Error submitting chat:", xhr?.status, xhr?.responseText);
      }
    });
  });

  // ---- POST /email ----
  $("#emailForm").on("submit", function (event) {
    event.preventDefault();
    $.ajax({
      url: urlFor(API.email || "email"),
      type: "POST",
      data: $(this).serialize(),
      success: function (data) {
        // console.log("email OK:", data);
        $("#emailForm")[0].reset();
      },
      error: function (xhr) {
        console.error("Error submitting email:", xhr?.status, xhr?.responseText);
      }
    });
  });

  // ---- poll chat (OG was 1000ms) ----
  const intervalMs = (CFG.updateIntervals && CFG.updateIntervals.chat) || 1000;
  window.setInterval(getChat, intervalMs);

  // initial load
  getChat();
})();
