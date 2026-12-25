const years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024];
const canvas = document.querySelector("#world");
const pen = canvas.getContext("2d");
const slider = document.querySelector("#slider");
const way = document.querySelector("#way");
const view = document.querySelector("#view");
const picker = document.querySelector("#country");
const play = document.querySelector("#play");
const tip = document.querySelector("#tip");
const number = (n) => Math.round(n).toLocaleString("en-US");
let data;
let model;
let land;
let chosen;
let turn = [0, 0];
let marks = [];
let projection;
let timer;
let still = matchMedia("(prefers-reduced-motion: reduce)").matches;

function nameOf(i) { return data.places[i][0]; }
function pointOf(i) { return [data.places[i][2], data.places[i][3]]; }

function linksOf(place, year) {
  const list = [];
  for (const r of data.routes) {
    if (way.value === "out" && r[0] === place && r[2 + year] > 0) list.push({ other: r[1], people: r[2 + year] });
    if (way.value === "in" && r[1] === place && r[2 + year] > 0) list.push({ other: r[0], people: r[2 + year] });
  }
  return list.sort((a, b) => b.people - a.people);
}

function largestEver(place) {
  let top = 1;
  for (const r of data.routes) {
    if (r[way.value === "out" ? 0 : 1] === place) top = Math.max(top, ...r.slice(2));
  }
  return top;
}

function makeProjection(width, height) {
  if (view.value === "globe") return d3.geoOrthographic().rotate([-turn[0], -turn[1]]).clipAngle(90).fitExtent([[4, 4], [width - 4, height - 4]], { type: "Sphere" });
  if (view.value === "true") return d3.geoAzimuthalEquidistant().rotate([-turn[0], -turn[1]]).clipAngle(179).scale(Math.min(width, height) / 2 / Math.PI * 1.02).translate([width / 2, height / 2]);
  return d3.geoEqualEarth().rotate([-11, 0]).fitExtent([[2, 2], [width - 2, height * 1.1]], { type: "Sphere" });
}

function drawWorld() {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const sharp = window.devicePixelRatio || 1;
  canvas.width = width * sharp;
  canvas.height = height * sharp;
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  projection = makeProjection(width, height);
  const path = d3.geoPath(projection, pen);
  const year = Number(slider.value);
  const here = pointOf(chosen);
  const links = linksOf(chosen, year);
  if (view.value === "globe") {
    pen.beginPath();
    path({ type: "Sphere" });
    pen.strokeStyle = "darkgrey";
    pen.stroke();
  }
  pen.beginPath();
  path(land);
  pen.fillStyle = "gainsboro";
  pen.fill();
  pen.strokeStyle = "white";
  pen.lineWidth = 0.6;
  pen.stroke();
  pen.beginPath();
  path(land.own[chosen] || { type: "GeometryCollection", geometries: [] });
  pen.fillStyle = "darkgrey";
  pen.fill();
  if (view.value === "true") {
    pen.setLineDash([4, 4]);
    pen.strokeStyle = "grey";
    for (const km of [5000, 10000, 15000]) {
      pen.beginPath();
      path(d3.geoCircle().center(here).radius(km / 111.19)());
      pen.stroke();
    }
    pen.setLineDash([]);
  }
  // lines first, then circles, large ones under small ones
  const top = largestEver(chosen);
  links.slice(0, 80).forEach((link, i) => {
    pen.beginPath();
    path({ type: "LineString", coordinates: [here, pointOf(link.other)] });
    pen.strokeStyle = i === 0 ? "firebrick" : "black";
    pen.globalAlpha = i === 0 ? 1 : Math.max(0.12, Math.min(0.7, Math.sqrt(link.people / top)));
    pen.lineWidth = i === 0 ? 2 : 1;
    pen.stroke();
  });
  pen.globalAlpha = 1;
  marks = [];
  const largest = Math.min(width, height) * { flat: 0.062, globe: 0.07, true: 0.045 }[view.value];
  const middle = view.value === "globe" ? turn : null;
  links.forEach((link, i) => {
    if (middle && d3.geoDistance(middle, pointOf(link.other)) > Math.PI / 2) return;
    const [x, y] = projection(pointOf(link.other));
    const r = Math.max(1.6, largest * Math.sqrt(link.people / top));
    marks.push({ x, y, r, link });
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fillStyle = i === 0 ? "firebrick" : "black";
    pen.globalAlpha = 0.78;
    pen.fill();
    pen.globalAlpha = 1;
    pen.strokeStyle = "white";
    pen.lineWidth = 0.8;
    pen.stroke();
  });
  if (!middle || d3.geoDistance(middle, here) < Math.PI / 2) {
    const [x, y] = projection(here);
    pen.fillStyle = "black";
    pen.strokeStyle = "white";
    pen.lineWidth = 1.5;
    pen.strokeRect(x - 4, y - 4, 8, 8);
    pen.fillRect(x - 4, y - 4, 8, 8);
  }
  drawNames(width, height);
}

function drawNames(width, height) {
  // write a name only where it does not touch another name or a larger circle
  const taken = [];
  const size = width < 500 ? 13 : 15;
  pen.lineJoin = "round";
  const place = (text, x, y, r, colour, bold) => {
    pen.font = (bold ? "700 " : "400 ") + size + "px 'Alegreya Sans', Arial, sans-serif";
    const wide = pen.measureText(text).width;
    for (const [left, base] of [[x + r + 4, y + 5], [x - r - 4 - wide, y + 5], [x - wide / 2, y - r - 5], [x - wide / 2, y + r + size]]) {
      const box = [left - 2, base - size + 2, left + wide + 2, base + 4];
      if (box[0] < 0 || box[2] > width || box[1] < 0 || box[3] > height) continue;
      if (taken.some((t) => t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1])) continue;
      if (marks.slice(0, 12).some((m) => m.x + m.r > box[0] && m.x - m.r < box[2] && m.y + m.r > box[1] && m.y - m.r < box[3])) continue;
      taken.push(box);
      pen.strokeStyle = "white";
      pen.lineWidth = 4;
      pen.strokeText(text, left, base);
      pen.fillStyle = colour;
      pen.fillText(text, left, base);
      return;
    }
  };
  const here = pointOf(chosen);
  if (view.value !== "globe" || d3.geoDistance(turn, here) < 1.5) place(nameOf(chosen), ...projection(here), 5, "black", true);
  marks.slice(0, width < 500 ? 8 : 14).forEach((m) => place(nameOf(m.link.other), m.x, m.y, m.r, m.link === marks[0].link && m.r > 3 ? "firebrick" : "black", false));
}

function drawCard() {
  const year = Number(slider.value);
  const card = document.querySelector("#card");
  const links = linksOf(chosen, year);
  const sums = years.map((y, i) => way.value === "in" ? data.living[chosen][i] : linksOf(chosen, i).reduce((a, l) => a + l.people, 0));
  card.replaceChildren();
  const line = (tag, text, kind) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (kind) node.className = kind;
    card.append(node);
    return node;
  };
  line("h3", nameOf(chosen) + ", " + years[year]);
  line("p", sums[year] ? number(sums[year]) : "No figure", "big");
  if (sums[year]) line("p", way.value === "out" ? "people from here are counted in " + links.length + " other places." : "people from other places live here. The UN names " + links.length + " places of origin.");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 270 70");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  sums.forEach((n, i) => {
    const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const tall = Math.max(1, 66 * n / Math.max(...sums, 1));
    for (const [key, value] of [["x", 34 * i], ["y", 70 - tall], ["width", 28], ["height", tall], ["fill", i === year ? "firebrick" : "darkgrey"]]) bar.setAttribute(key, value);
    svg.append(bar);
  });
  card.append(svg);
  const list = document.createElement("ol");
  const width = links.length ? links[0].people : 1;
  for (const link of links.slice(0, 8)) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.style.setProperty("--part", 100 * link.people / width + "%");
    const a = document.createElement("span");
    a.textContent = nameOf(link.other);
    const b = document.createElement("span");
    b.textContent = number(link.people);
    button.append(a, b);
    button.addEventListener("click", () => choose(link.other));
    item.append(button);
    list.append(item);
  }
  card.append(list);
}

function draw() {
  document.querySelector("#year").textContent = years[Number(slider.value)];
  slider.setAttribute("aria-valuetext", years[Number(slider.value)]);
  canvas.className = view.value;
  const help = {
    flat: "The area of a circle follows the number of people, and red is the largest. Circles sit on capitals. Press a circle or a name in the list to go to that country.",
    globe: "Drag the globe to turn it. The area of a circle follows the number of people, and red is the largest.",
    true: "This map is centred on the chosen country, so every line has its true length and direction. Places on the far side are stretched. The rings are at 5,000, 10,000 and 15,000 km.",
  };
  document.querySelector("#help").textContent = help[view.value];
  drawWorld();
  drawCard();
}

function choose(place) {
  chosen = place;
  picker.value = String(place);
  tip.hidden = true;
  history.replaceState(null, "", "#" + data.places[place][1]);
  const from = turn;
  const to = pointOf(place);
  if (view.value === "flat" || still) {
    turn = to;
    draw();
    return;
  }
  const between = d3.geoInterpolate(from, to);
  const begin = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - begin) / 700);
    turn = t === 1 ? to : between(t * t * (3 - 2 * t));
    if (t < 1) {
      drawWorld();
      requestAnimationFrame(step);
    } else draw();
  };
  drawCard();
  requestAnimationFrame(step);
}

function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = "Play";
}

function markAt(event) {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  let best;
  for (const m of marks) {
    const far = Math.hypot(m.x - x, m.y - y);
    if (far < Math.max(m.r, 9) && (!best || m.r < best.r)) best = m;
  }
  return best;
}

function listen() {
  let hold;
  canvas.addEventListener("pointerdown", (e) => {
    hold = { x: e.clientX, y: e.clientY, turn, moved: false };
    if (view.value === "globe") canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 5) hold.moved = true;
    if (hold && hold.moved && view.value === "globe") {
      const slow = 90 / canvas.clientHeight * 1.4;
      turn = [hold.turn[0] - (e.clientX - hold.x) * slow, Math.max(-85, Math.min(85, hold.turn[1] + (e.clientY - hold.y) * slow))];
      tip.hidden = true;
      requestAnimationFrame(drawWorld);
      return;
    }
    const m = markAt(e);
    canvas.style.cursor = m ? "pointer" : "";
    tip.hidden = !m;
    if (m) {
      tip.textContent = nameOf(m.link.other) + " " + number(m.link.people);
      tip.style.left = Math.max(0, Math.min(m.x + 12, canvas.clientWidth - tip.offsetWidth)) + "px";
      tip.style.top = Math.max(0, m.y - 40) + "px";
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    const m = markAt(e);
    if (hold && !hold.moved && m) choose(m.link.other);
    hold = undefined;
  });
  canvas.addEventListener("pointercancel", () => { hold = undefined; });
  canvas.addEventListener("pointerleave", () => { tip.hidden = true; });
  slider.addEventListener("input", () => { stop(); draw(); });
  way.addEventListener("change", draw);
  view.addEventListener("change", () => { turn = pointOf(chosen); draw(); });
  picker.addEventListener("change", () => choose(Number(picker.value)));
  play.addEventListener("click", () => {
    if (timer) return stop();
    slider.value = 0;
    play.textContent = "Stop";
    draw();
    timer = setInterval(() => {
      slider.value = Number(slider.value) + 1;
      draw();
      if (slider.value === "7") stop();
    }, 900);
  });
  window.addEventListener("resize", () => { drawWorld(); drawCharts(); });
}

function pairs(holder, rows) {
  const top = Math.max(...rows.map((r) => Math.max(r.old, r.now)));
  for (const r of rows) {
    const row = document.createElement(r.press ? "button" : "div");
    row.className = "pair";
    const name = document.createElement("span");
    name.textContent = r.name;
    const track = document.createElement("span");
    track.className = "track";
    const join = document.createElement("i");
    join.style.left = 100 * Math.min(r.old, r.now) / top + "%";
    join.style.width = 100 * Math.abs(r.old - r.now) / top + "%";
    const old = document.createElement("b");
    old.style.left = 100 * r.old / top + "%";
    const now = document.createElement("b");
    now.className = "new";
    now.style.left = 100 * r.now / top + "%";
    track.append(join, old, now);
    const end = document.createElement("span");
    end.className = "end";
    end.textContent = (r.now / 1000000).toFixed(1) + " million";
    row.append(name, track, end);
    if (r.press) row.addEventListener("click", r.press);
    holder.append(row);
  }
}

function add(parent, name, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function drawSpread() {
  const svg = document.querySelector("#spread");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const small = width < 600;
  const x = (n) => 14 + n / 100 * (width - 28);
  const line = height - 70;
  const totals = {};
  for (const r of data.routes) {
    totals[r[0]] = totals[r[0]] || { sum: 0, top: 0 };
    totals[r[0]].sum += r[9];
    totals[r[0]].top = Math.max(totals[r[0]].top, r[9]);
  }
  const list = Object.entries(totals).filter(([i, t]) => t.sum > 1000000).map(([i, t]) => ({ name: nameOf(i), share: 100 * t.top / t.sum })).sort((a, b) => a.share - b.share);
  for (const n of [0, 25, 50, 75, 100]) {
    add(svg, "line", { x1: x(n), x2: x(n), y1: 30, y2: height - 26, stroke: "gainsboro" });
    add(svg, "text", { x: x(n), y: height - 6, "text-anchor": n === 100 ? "end" : n === 0 ? "start" : "middle", fill: "dimgrey" }, n + "%");
  }
  const named = small ? ["France", "Morocco", "Algeria", "Mexico"] : ["France", "India", "China", "Morocco", "Ukraine", "Syria", "Afghanistan", "Algeria", "Mexico"];
  const placed = [];
  for (const c of list) {
    const px = x(c.share);
    let py = line;
    while (placed.some((p) => Math.hypot(p[0] - px, p[1] - py) < (small ? 9 : 13))) py -= small ? 4 : 6;
    placed.push([px, py]);
    const red = c.name === "Morocco";
    const dot = add(svg, "circle", { cx: px, cy: py, r: small ? 4 : 6, fill: red ? "firebrick" : named.includes(c.name) ? "black" : "darkgrey" });
    add(dot, "title", {}, c.name + " " + Math.round(c.share) + "%");
  }
  named.forEach((name, i) => {
    const k = list.findIndex((c) => c.name === name);
    const [px, py] = placed[k];
    const high = 14 + (small ? (i % 2) * 18 : (i % 3) * 18);
    add(svg, "line", { x1: px, x2: px, y1: high + 4, y2: py - 7, stroke: name === "Morocco" ? "firebrick" : "grey" });
    add(svg, "text", { x: px, y: high, "text-anchor": name === "Mexico" ? "end" : name === "France" ? "start" : "middle", fill: name === "Morocco" ? "firebrick" : "black", "font-weight": name === "Morocco" ? 700 : 400 }, name + " " + Math.round(list[k].share) + "%");
  });
}

function drawNeighbours() {
  const svg = document.querySelector("#neighbours");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const x = (year) => 60 + (year - 1990) / 34 * (width - 100);
  const y = (n) => height - 30 - n / 60 * (height - 50);
  for (const n of [0, 20, 40, 60]) {
    add(svg, "line", { x1: 44, x2: width - 10, y1: y(n), y2: y(n), stroke: n ? "gainsboro" : "black" });
    add(svg, "text", { x: 36, y: y(n) + 5, "text-anchor": "end", fill: "dimgrey" }, n + "%");
  }
  add(svg, "polyline", { points: model.map((m) => x(m.year) + "," + y(m.neighbours)).join(" "), fill: "none", stroke: "firebrick", "stroke-width": 3 });
  for (const m of model) {
    if (width > 600 || [1990, 2000, 2010, 2024].includes(m.year)) add(svg, "text", { x: x(m.year), y: height - 6, "text-anchor": "middle", fill: "dimgrey" }, m.year);
    add(svg, "circle", { cx: x(m.year), cy: y(m.neighbours), r: 5, fill: "firebrick" });
    if (m.year === 1990 || m.year === 2024) add(svg, "text", { x: x(m.year), y: y(m.neighbours) - 13, "text-anchor": "middle", "font-weight": 700 }, m.neighbours.toFixed(1) + "%");
  }
}

function drawDistance() {
  const svg = document.querySelector("#distance");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const x = (year) => 60 + (year - 1990) / 34 * (width - 100);
  const y = (n) => 16 - n / 1.6 * (height - 56);
  for (const n of [0, -0.5, -1, -1.5]) {
    add(svg, "line", { x1: 44, x2: width - 10, y1: y(n), y2: y(n), stroke: n ? "gainsboro" : "black" });
    add(svg, "text", { x: 36, y: y(n) + 5, "text-anchor": "end", fill: "dimgrey" }, n);
  }
  for (const m of model) {
    add(svg, "line", { x1: x(m.year), x2: x(m.year), y1: y(m.high), y2: y(m.low), stroke: "darkgrey", "stroke-width": 5 });
    add(svg, "circle", { cx: x(m.year), cy: y(m.distance), r: 6, fill: "firebrick" });
    if (width > 600 || [1990, 2000, 2010, 2024].includes(m.year)) add(svg, "text", { x: x(m.year), y: height - 4, "text-anchor": "middle", fill: "dimgrey" }, m.year);
    if (m.year === 1990 || m.year === 2024) add(svg, "text", { x: x(m.year), y: y(m.high) - 8, "text-anchor": "middle", "font-weight": 700 }, m.distance.toFixed(2));
  }
}

function drawCharts() {
  drawSpread();
  drawNeighbours();
  drawDistance();
}

async function start() {
  data = await (await fetch("data/world.json")).json();
  model = await (await fetch("data/world_model.json")).json();
  land = { type: "GeometryCollection", geometries: data.land.map((p) => ({ type: "Polygon", coordinates: p.rings })), own: {} };
  data.places.forEach((p, i) => {
    const parts = data.land.filter((s) => s.id === p[1]).map((s) => s.rings);
    if (parts.length) land.own[i] = { type: "MultiPolygon", coordinates: parts };
  });
  const list = data.places.map((p, i) => [p[0], i]).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [name, i] of list) picker.append(new Option(name, i));
  const asked = data.places.findIndex((p) => "#" + p[1] === location.hash);
  chosen = asked >= 0 ? asked : data.places.findIndex((p) => p[1] === "MAR");
  picker.value = String(chosen);
  turn = pointOf(chosen);
  if (canvas.clientWidth < 500) view.value = "globe";
  await document.fonts.ready;
  listen();
  draw();
  pairs(document.querySelector("#routes"), data.routes.slice(0, 15).map((r) => ({ name: nameOf(r[0]) + " to " + nameOf(r[1]), old: r[2], now: r[9], press: () => {
    way.value = "out";
    slider.value = 7;
    choose(r[0]);
    document.querySelector(".controls").scrollIntoView({ behavior: still ? "auto" : "smooth" });
  } })));
  const hosts = data.living.map((l, i) => ({ name: nameOf(i), old: l[0], now: l[7] })).sort((a, b) => b.now - a.now).slice(0, 15);
  pairs(document.querySelector("#hosts"), hosts);
  drawCharts();
}

start();
