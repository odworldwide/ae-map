// let bidList = []
// let askList = []

// async function getMarket () {

// 	const response = await fetch(url, { cache: "no-store" });
// 	const market = await response.json();

// 	$("#sell-list")
// 	$("#market").append(market.bid_list[0].bidder + ' placed a bid for $' + market.price + '!<br>'
// 		+ market.bid_list[0].bidder + " has $" + market.current_funds + " at the moment.")
// 		.css({'font-color': 'white' })

// 	for (var i = 0; i < market.bid_list.length; i++) {
// 		if (!bidList.includes(market.bid_list[i].price)) {
// 			bidList.push(market.bid_list[i].price)
// 			if (bidList.length >= 15) {
// 				bidList.shift()
// 			}
// 		}
// 	}

// 	// askList.push(market.price)

// 	// console.log('bid list is', bidList)
// 	// console.log(market)

// 	$("#buy-list").html('')

// 	$("#price-value").html(market.price.toFixed(2))

// 	bidList.forEach(bid => $("#buy-list").append('£' + bid.toFixed(2) + '<br>'))
// }

// //set market to run every 1s
// window.setInterval(function(){
// 	getMarket();
// }, 2000)


// public/assets/js/market.js  (yours, OG-style, weird)

let bidList = [];
let askList = []; // kept for parity, though unused like the OG

async function getMarket() {
  try {
    const UI_CONFIG = window.UI_CONFIG || {};
    const ep = (UI_CONFIG.apiEndpoints || {});
    const base = ep.base || (window.API_BASE ? window.API_BASE + "/" : "");
    const url = base + (ep.market || "market");

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const market = await res.json();
    // keep a rolling set of unique bid prices (max 15), OG-style
    if (Array.isArray(market.bid_list)) {
      for (let i = 0; i < market.bid_list.length; i++) {
        const price = Number(market.bid_list[i]?.price);
        if (!Number.isFinite(price)) continue;
        if (!bidList.includes(price)) {
          bidList.push(price);
          if (bidList.length >= 15) bidList.shift();
        }
      }
    }

    // update UI
    const priceVal = Number(market.price);
    if (Number.isFinite(priceVal)) {
      $("#price-value").html(priceVal.toFixed(2));
    }

    $("#buy-list").html("");
    bidList.forEach(b => $("#buy-list").append(`$${b.toFixed(2)}<br>`));
  } catch (err) {
    // silent fail like OG (but log for dev)
    console.error("Error updating market:", err);
  }
}

// run at your configured interval (fallback to 2000ms like OG)
const intervalMs = (window.UI_CONFIG?.updateIntervals?.market) ?? 2000;
window.setInterval(getMarket, intervalMs);
