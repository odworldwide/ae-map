// // public/assets/js/config.js


// (function () {
//   const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
//   const apiHost = isLocal ? `${location.hostname}:5050` : 'okandi.co'; // your prod host

//   window.API_BASE = `${location.protocol}//${apiHost}/fud`;
//   console.log('API_BASE =', window.API_BASE);

//  // config.js
// window.UI_CONFIG = {
//   apiEndpoints: { base: window.API_BASE + '/', chat:'chat', userChat:'userchat', email:'email', market:'market', hurricane:'hurricane' },
//   colors: { agent:"MistyRose", weather:"#b2ebff", market:"yellow", oracle:"gold", person:"PaleGreen" },
//   updateIntervals: { chat:1500, market:5000, hurricane:3000 }
// };
// })();

// public/assets/js/config.js  (DEV)
(function () {
  // Always hit your local Flask during dev
  window.API_BASE = "http://127.0.0.1:5050/fud";

  window.UI_CONFIG = {
    apiEndpoints: {
      base: window.API_BASE + "/",
      chat: "chat",
      userChat: "userchat",
      email: "email",
      market: "market",
      // hurricane: "release",
      hurricane: "hurricane",
      releaseState: "release_state" // used only by the orb page

    },
    colors: {
      agent: "MistyRose",
      weather: "#b2ebff",
      market: "yellow",
      oracle: "gold",
      person: "PaleGreen",
    },
    updateIntervals: {
    chat: 1000,
    market: 2000,   // ↑ slower; OG-feel
    hurricane: 1000, // ↑ so the map doesn’t drive market too fast
  }
  };

  console.log("API_BASE =", window.API_BASE);
})();