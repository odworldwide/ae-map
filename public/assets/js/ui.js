/**
 * UI Controller for the FUD simulation (yours, OG-style)
 * Uses window.UI_CONFIG provided by config.js
 */

// Use global config if present; otherwise minimal fallbacks
const UI = (function () {
  const g = window.UI_CONFIG || {};
  const ep = g.apiEndpoints || {};
  const base = ep.base || (window.API_BASE ? window.API_BASE + "/" : "");
  return {
    updateIntervals: {
      chat:   g.updateIntervals?.chat   ?? 1000,
      market: g.updateIntervals?.market ?? 2000,
      map:    g.updateIntervals?.map    ?? 1000,
    },
    api: {
      chat:      base + (ep.chat      || "chat"),
      userChat:  base + (ep.userChat  || "userchat"),
      email:     base + (ep.email     || "email"),
      market:    base + (ep.market    || "market"),
      hurricane: base + (ep.hurricane || "hurricane"),
    },
    // colors: {
    //   agent:  g.colors?.agent  ?? "MistyRose",
    //   weather:g.colors?.weather?? "#b2ebff",
    //   market: g.colors?.market ?? "yellow",
    //   oracle: g.colors?.oracle ?? "gold",
    //   person: g.colors?.person ?? "PaleGreen",
    // }
  };
})();

/**
 * UI State Management
 */
const UIState = {
  infoActive: false,
  marketActive: false,
  chatActive: false,
  interfaceVisible: true,

  setInfoActive(active) {
    this.infoActive = active;
    if (active) {
      this.marketActive = false;
      this.chatActive = false;
    }
    this.updateButtonStyles();
  },

  toggleMarket() {
    if (this.infoActive) return;
    this.marketActive = !this.marketActive;
    this.updateButtonStyles();
  },

  toggleChat() {
    if (this.infoActive) return;
    this.chatActive = !this.chatActive;
    this.updateButtonStyles();
  },

  toggleInterface() {
    this.interfaceVisible = !this.interfaceVisible;
  },

  updateButtonStyles() {
    $("#infoBtn").toggleClass("active", this.infoActive)
                 .toggleClass("inactive", !this.infoActive);
    $("#marketBtn").toggleClass("active", this.marketActive)
                   .toggleClass("inactive", !this.marketActive);
    $("#chatBtn").toggleClass("active", this.chatActive)
                 .toggleClass("inactive", !this.chatActive);
  }
};

/**
 * UI Toggle Functions
 */
const UIToggle = {
  toggleInfo() {
    if (UIState.infoActive) {
      $("#info").fadeOut(200);
      $("#console").fadeIn(200);
      $("#back").fadeOut(200);
      if (UIState.marketActive) $("#market").fadeIn(200);
      if (UIState.chatActive) $("#chatContainer").fadeIn(200);
      UIState.setInfoActive(false);
    } else {
      $("#info").fadeIn(200);
      $("#console").fadeOut(200);
      $("#back").fadeIn(200);
      $("#market").fadeOut(200);
      $("#chatContainer").fadeOut(200);
      UIState.setInfoActive(true);
    }
  },

  toggleMarket() {
    if (UIState.infoActive) return;
    $("#market").fadeToggle(200);
    UIState.toggleMarket();
  },

  toggleChat() {
    if (UIState.infoActive) return;
    $("#chatContainer").fadeToggle(200);
    UIState.toggleChat();
  },

  toggleInterface() {
    UIState.toggleInterface();
    if (UIState.interfaceVisible) {
      $("#interface, #console, #hide").fadeIn(200);
      $("#show").fadeOut(200);
      if (UIState.infoActive) $("#back").fadeIn(200);
    } else {
      $("#interface, #console, #back, #hide").fadeOut(200);
      $("#show").fadeIn(200);
    }
  }
};

/**
 * Initialize UI event listeners
 */
function initUIListeners() {
  $("#infoBtn").click(UIToggle.toggleInfo);
  $("#backBtn").click(UIToggle.toggleInfo);
  $("#marketBtn").click(UIToggle.toggleMarket);
  $("#chatBtn").click(UIToggle.toggleChat);
  $("#hide").click(UIToggle.toggleInterface);
  $("#show").click(UIToggle.toggleInterface);

  $('#userChat').submit(handleUserChatSubmit);
  $('#emailForm').submit(handleEmailSubmit);
}

/**
 * Chat System
 */
const ChatSystem = {
  async updateChat() {
    try {
      const response = await fetch(UI.api.chat, { cache: 'no-store' });
      const chat = await response.json();

      $("#chat").html('');
      const $chat = $("#chat");
      if ($chat.length === 0) return; // not on this page
      $chat.html("");
      // Removed unresolved placeholder code
      const el = $chat[0];
      el.scrollTop = el.scrollHeight;
      chat.forEach(msg => {
       const entityColor = UI_CONFIG.colors[msg.entityType] || 'white';
        $("#chat").append(
          `<div class="chatLine">
            <span class="chatEntity" style="color: ${entityColor}">
              ${msg.agent}: 
            </span>
            <span class="chatEntity" style="color: ${entityColor}">
              ${msg.chat}
            </span>
          </div>`
        );
      });
      
      // Auto-scroll to bottom of chat
      $("#chat").scrollTop($("#chat")[0].scrollHeight);
    } catch (error) {
      console.error("Error updating chat:", error);
    }
  }
};

/**
 * Market System
 */
const MarketSystem = {
  // Initialize with empty array - corrected from before
  bidList: [],
  
  // Update the market display with latest data
  updateMarket: async function() {
    try {
      const response = await fetch(`${UI_CONFIG.apiEndpoints.base}${UI_CONFIG.apiEndpoints.market}`);
      const market = await response.json();
      
      // Process bid list - using MarketSystem directly instead of this to avoid binding issues
      for (var i = 0; i < market.bid_list.length; i++) {
        if (!MarketSystem.bidList.includes(market.bid_list[i].price)) {
          MarketSystem.bidList.push(market.bid_list[i].price);
          if (MarketSystem.bidList.length >= 15) {
            MarketSystem.bidList.shift();
          }
        }
      }
      
      // Update UI
      $("#buy-list").html('');
      $("#price-value").html(market.price.toFixed(2));
      MarketSystem.bidList.forEach(bid => $("#buy-list").append(`$${bid.toFixed(2)}<br>`));
    } catch (error) {
      console.error("Error updating market:", error);
    }
  }
};

/**
 * Form Handlers
 */
function handleUserChatSubmit(e) {
  e.preventDefault();
  $.ajax({
    url: UI.api.userChat,
    type: 'POST',
    data: $(this).serialize(),
    success: () => { $('#userChat')[0].reset(); },
    error: (err) => { console.error("Error submitting chat:", err); }
  });
}

function handleEmailSubmit(e) {
  e.preventDefault();
  const btn = $('#emailSubmit');
  const original = btn.val();
  $.ajax({
    url: UI.api.email,
    type: 'POST',
    data: $(this).serialize(),
    success: () => {
      $('#emailForm')[0].reset();
      btn.val('submitted!');
      setTimeout(() => btn.val(original), 2000);
    },
    error: (err) => {
      console.error("Error submitting email:", err);
      btn.val('error!');
      setTimeout(() => btn.val('submit'), 2000);
    }
  });
}

/**
 * Boot
 */
function initUI() {
  initUIListeners();

  setInterval(() => ChatSystem.updateChat(),   UI.updateIntervals.chat);
  setInterval(() => MarketSystem.updateMarket(), UI.updateIntervals.market);

  $("#market").hide();
  $("#chatContainer").hide();
  $("#info").hide();
  $("#back").hide();

  console.log("UI system initialized (base:", UI.api.chat.replace(/\/chat$/, ''), ")");
}

$(document).ready(initUI);
