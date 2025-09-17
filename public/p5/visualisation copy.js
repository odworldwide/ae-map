/**
 * Hurricane Path Visualization (OG-style, wired to your config.js)
 * - Uses window.UI_CONFIG.apiEndpoints.hurricane
 * - Keeps OG animations/camera logic
 * - Defensive against empty/shape-shifting payloads
 */

// ---- Mapbox / Mappa setup ----
const MAPBOX_KEY = "pk.eyJ1Ijoicm9rZWJ5IiwiYSI6ImNrZWViMjYzdDBqcjUzMm1sZ2IzdmxvdXMifQ.ZQFCehPe0Z7IRpR3k6vlKQ";
const mappa = new Mappa("MapboxGL", MAPBOX_KEY);

let myMap;
let canvas;
const zoom = 3;
let pitch = 50;

// time-of-day → style
let mapStyles = {
  dawn : "mapbox://styles/rokeby/ckgbku2r52ar219qukmelh6dr",
  day  : "mapbox://styles/rokeby/ckgbl5cah1wkv19o2asy4tjb1",
  dusk : "mapbox://styles/rokeby/ckgbjx2nd0qpj19k5b6tgl69l",
  night: "mapbox://styles/rokeby/ckfvgjjsy6vkw19mkij8g9v3c",
};

// animation params
const interpNum = 20;
let interpCount = 1;

// data buffer
let currentData = [];   // array of GeoJSON Features (points)

// simple LineString holder (unchanged OG helper)
let geojsonPoint = {
  type: "FeatureCollection",
  features: [{
    type: "Feature",
    geometry: { type: "LineString", coordinates: [] }
  }]
};

// ---- Utils ----
function dayPartFromNow() {
  const h = new Date().getHours();
  if (h > 3 && h < 10) return "dawn";
  if (h >= 10 && h < 16) return "day";
  if (h >= 16 && h < 21) return "dusk";
  return "night";
}

function bearingBetween(coord1, coord2) {
  const p1 = { type:"Feature", geometry:{ type:"Point", coordinates:[coord1[0], coord1[1]] } };
  const p2 = { type:"Feature", geometry:{ type:"Point", coordinates:[coord2[0], coord2[1]] } };
  return turf.bearing(p1, p2);
}

// drawing helpers (keep OG feel)
function drawLine(x1, y1, x2, y2) {
  line(x1, y1, x2, y2);
  stroke(255, 0, 0);
  noFill();
}
function drawYellowLine(x1, y1, x2, y2) {
  stroke(255, 255, 0);
  line(x1, y1, x2, y2);
  noFill();
}
function drawDots(iter, x, y) {
  const currentZoom = myMap.map.getZoom();
  ellipse(x, y, iter * (currentZoom * 3), iter * (currentZoom * 2));
  noFill();
}

function updateBearing(coordinates, prevC, latestC) {
  if (coordinates.length > 2) {
    myMap.map.setBearing(bearingBetween(prevC, latestC));
  } else {
    myMap.map.setBearing(0);
  }
}

// ---- Data fetch (uses your config.js) ----
async function fetchHurricane() {
  const ep = (window.UI_CONFIG && window.UI_CONFIG.apiEndpoints) || {};
  const url = (ep.base || (window.API_BASE ? window.API_BASE + "/" : "")) + (ep.hurricane || "hurricane");

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Normalize: expect an array of Features
    if (Array.isArray(data)) return data;
    if (data && data.type === "FeatureCollection" && Array.isArray(data.features)) return data.features;
    return []; // fallback
  } catch (err) {
    console.error("Error fetching hurricane data:", err);
    return [];
  }
}

// ---- p5 lifecycle ----
async function preload() {
  // We fetch once here so setup has data ready
  currentData = await fetchHurricane();
}

function setup() {
  // canvas & parent
  canvas = createCanvas(windowWidth, windowHeight);
  canvas.style("display", "block");
  canvas.parent("mapvis");
  colorMode(RGB, 100);

  // pick initial center/bearing (defensive if no data)
  let lat = 25.0833333, lon = -77.35, bearing = 0;
  if (currentData && currentData.length > 1) {
    const last = currentData[currentData.length - 1].geometry?.coordinates;
    const prev = currentData[currentData.length - 2].geometry?.coordinates;
    if (Array.isArray(last)) { lon = last[0]; lat = last[1]; }
    if (Array.isArray(last) && Array.isArray(prev)) bearing = bearingBetween(prev, last);
  }

  const options = {
    lat, lng: lon,
    zoom,
    studio: true,
    style: mapStyles[dayPartFromNow()],
    pitch,
    bearing,
    worldCopyJump: false,
    noWrap: true,
    maxBounds: [[-180, -85], [180, 85]],
    touchPitch: false,
  };

  myMap = mappa.tileMap(options);
  myMap.overlay(canvas);
  // this is new
  myMap.onChange(drawMap);

  // kick the first draw if we already have data
  if (currentData.length) {
    drawMap();
  }

  // poll for new points using your configured interval
  const ms = (window.UI_CONFIG && window.UI_CONFIG.updateIntervals && window.UI_CONFIG.updateIntervals.hurricane) || 1000;
  setInterval(listenForNewPoints, ms);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ---- Render routines (OG-style) ----
function drawCanvas(startPoint, endPoint) {
  geojsonPoint.features[0].geometry.coordinates = [];

  const line = turf.lineString([startPoint, endPoint]);
  const lineLength = turf.lineDistance(line);
  const segments = lineLength / interpNum;

  let rectCollection = turf.featureCollection([]);
  for (let i = 0; i <= interpNum; i++) {
    rectCollection.features.push(turf.along(line, (segments * i)));
  }

  if (interpCount < rectCollection.features.length) {
    for (let j = 1; j < interpCount; j++) {
      const c = rectCollection.features[j].geometry.coordinates;
      const p = rectCollection.features[j - 1].geometry.coordinates;

      // Note: myMap.latLngToPixel expects (lat, lon) order
      const cur = myMap.latLngToPixel(c[1], c[0]);
      const prv = myMap.latLngToPixel(p[1], p[0]);

      drawYellowLine(cur.x, cur.y, prv.x, prv.y);
      stroke(255, 40, 0);
      drawDots(j, cur.x, cur.y);
    }
    interpCount++;
  } else {
    interpCount = 1;
  }
}

function drawProperties() {
  if (!currentData || currentData.length === 0) return;
  const props = currentData[currentData.length - 1].properties || {};

  if (props.proximity && props.proximity[0]) {
    const top = props.proximity[0];
    const px = myMap.latLngToPixel(top.lat, top.lon);

    stroke(255, 215, 0);
    fill(255, 215, 0);
    triangle(px.x + 5, px.y, px.x - 5, px.y, px.x, px.y + 5);

    noStroke();
    fill(255, 255, 255);
    textSize(13);
    textAlign(CENTER, TOP);
    textFont("Courier");
    text(top.name, px.x, px.y + 10);

    textSize(13);
    text(Math.round(top.distance) + " km", px.x, px.y + 25);

    if (top.distance < 1000 && top.distance > 200) {
      $("#consoleData").html(`${top.name}, ${String(top.country || "").toUpperCase()} is only ${top.distance.toFixed(0)}km away...`);
    }
  }
}

function drawTrack(coordinates, prevC, lastC) {
  let pixelSnake = [];

  for (let i = 1; i < (coordinates.length - 1); i += 1) {
    const lon = coordinates[i][0];
    const lat = coordinates[i][1];
    const pt = myMap.latLngToPixel(lat, lon);

// OG Mapzoom
    // if (pt.x > 0 && pt.x < 2000 && pt.y > 0 && pt.y < 2000) {

if (pt.x > 0 && pt.x < width && pt.y > 0 && pt.y < height) {      pixelSnake.push(pt);
    } else {
      pixelSnake = [];
    }
  }

  if (pixelSnake.length >= 1) {
    for (let i = 1; i < pixelSnake.length; i++) {
      stroke(255, 0, 0);
      drawLine(pixelSnake[i].x, pixelSnake[i].y, pixelSnake[i - 1].x, pixelSnake[i - 1].y);
      stroke(0, 255, 0);
      ellipse(pixelSnake[0].x, pixelSnake[0].y, 3, 5);
    }
  }

  if (coordinates.length > 2) {
    drawCanvas(prevC, lastC);
  }
}

function drawMap() {
  if (coordinates.length) {
    // co-ordinate length was not here before
  clear();
  if (!currentData || currentData.length === 0) return;

  const coordinates = currentData.map(f => f.geometry?.coordinates).filter(Array.isArray);

  const [lon, lat] = coordinates[0];
  const p = myMap.latLngToPixel(lat, lon);
  noStroke();
  fill(0, 255, 0);  // or 100 if you're using colorMode(RGB, 100)
  ellipse(p.x, p.y, 8, 8);
}

  let latestCoordinate, previousCoordinate;
  if (coordinates.length > 2) {
    latestCoordinate = coordinates[coordinates.length - 1];
    previousCoordinate = coordinates[coordinates.length - 2];
  }

  myMap.map.setPitch(pitch);
  myMap.map.dragPan.disable();
  myMap.map.scrollZoom.disable();
  myMap.map.doubleClickZoom.disable();
  myMap.map.touchZoomRotate.disable();

  if (coordinates.length % 2 === 0 && latestCoordinate && previousCoordinate) {
    updateBearing(coordinates, previousCoordinate, latestCoordinate);
    myMap.map.jumpTo({ center: latestCoordinate });
  } else if (coordinates.length === 1 && latestCoordinate) {
    updateBearing(coordinates, previousCoordinate, latestCoordinate);
    myMap.map.setPitch(30);
    myMap.map.jumpTo({ center: latestCoordinate });
  } else if (coordinates.length % 3 === 0 && latestCoordinate) {
    myMap.map.setBearing(0);
    myMap.map.jumpTo({ center: latestCoordinate, zoom: "7" });
  } else if (coordinates.length % 4 === 0 && latestCoordinate) {
    myMap.map.setBearing(180);
    myMap.map.setPitch(0);
    myMap.map.jumpTo({ center: latestCoordinate, zoom: "4" });
  } else if (coordinates.length % 5 === 0 && latestCoordinate) {
    myMap.map.setPitch(60);
    myMap.map.jumpTo({ center: latestCoordinate, zoom: "5" });
  }

  drawTrack(coordinates, previousCoordinate, latestCoordinate);
  drawProperties();
}

// ---- Stream update logic (polling) ----
function newHurricane() {
  console.log("A new storm has begun");
}

function newPoint() {
  drawMap();
}

async function listenForNewPoints() {
  const data = await fetchHurricane();

  // crude “changed” check: compare lengths
  const oldLen = currentData.length;
  const newLen = Array.isArray(data) ? data.length : 0;

  if (newLen === 0) return;

  if (newLen < oldLen) {
    currentData = data;
    newHurricane();
  } else if (newLen > oldLen) {
    currentData = data;
    newPoint();
  } else {
    // same length; optionally check last point changed
    const lastOld = currentData[oldLen - 1]?.geometry?.coordinates;
    const lastNew = data[newLen - 1]?.geometry?.coordinates;
    const moved = Array.isArray(lastOld) && Array.isArray(lastNew) &&
                  (lastOld[0] !== lastNew[0] || lastOld[1] !== lastNew[1]);
    if (moved) {
      currentData = data;
      newPoint();
    }
  }
}
