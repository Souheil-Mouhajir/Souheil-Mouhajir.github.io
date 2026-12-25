const years = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024];
const views = { near: [450, -1130, 4500], middle: [-100, -900, 14200], world: [0, 0, 50000] };
const map = document.querySelector("#map");
const slider = document.querySelector("#slider");
const who = document.querySelector("#who");
const view = document.querySelector("#view");
const picker = document.querySelector("#country");
const play = document.querySelector("#play");
const number = (n) => Math.round(n).toLocaleString("en-US");
let data;
let model;
let chosen = "Spain";
let timer;

function add(parent, name, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const key in attributes) node.setAttribute(key, attributes[key]);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

function people(country, i) {
  if (who.value === "men") return country.men[i];
  if (who.value === "women") return country.women[i];
  return country.men[i] + country.women[i];
}

function total(country, i) {
  return country.men[i] + country.women[i];
}

function find(name) {
  return data.countries.find((c) => c.name === name);
}

function drawLand() {
  const land = add(map, "g", {});
  for (const code in data.land) add(land, "path", { d: data.land[code], class: code === "MAR" ? "land home" : "land" });
  add(map, "g", { id: "marks" });
}

function drawMarks() {
  const i = Number(slider.value);
  const [x, y, width] = views[view.value];
  const box = map.getBoundingClientRect();
  const height = width * box.height / box.width;
  const unit = width / box.width;
  map.setAttribute("viewBox", [x - width / 2, y - height / 2, width, height].join(" "));
  const marks = document.querySelector("#marks");
  marks.replaceChildren();
  const rings = { near: [1000, 2000], middle: [1000, 2000, 4000], world: [5000, 10000, 15000] }[view.value];
  for (const km of rings) {
    add(marks, "circle", { r: km, class: "ring" });
    add(marks, "text", { x: -km * 0.77, y: km * 0.64, "font-size": 13 * unit, "stroke-width": 4 * unit, "text-anchor": "middle", fill: "dimgrey" }, number(km) + " km");
  }
  const shown = data.countries.filter((c) => people(c, i) > 0 && (c.name === chosen || total(c, i) >= 1000));
  shown.sort((a, b) => people(b, i) - people(a, i));
  for (const c of shown) add(marks, "line", { x2: c.x, y2: c.y, class: c.name === chosen ? "chosen" : "", opacity: c.name === chosen ? 1 : 0.45 });
  const largest = { near: 0.062, middle: 0.034, world: 0.022 }[view.value] * box.width;
  for (const c of shown) {
    const radius = Math.max(2.5, largest * Math.sqrt(people(c, i) / 1100000));
    const dot = add(marks, "circle", { cx: c.x, cy: c.y, r: radius * unit, class: c.name === chosen ? "dot chosen" : "dot" });
    add(dot, "title", {}, c.name + " " + number(people(c, i)));
    dot.addEventListener("click", () => choose(c.name));
  }
  add(marks, "rect", { x: -4 * unit, y: -4 * unit, width: 8 * unit, height: 8 * unit });
  const small = box.width < 500;
  const names = { near: ["France", "Italy", "Belgium", "Netherlands", "Germany", "Sweden", "Switzerland"], middle: ["Canada", "Israel", "Türkiye", "Italy", "Senegal"], world: ["Canada", "Australia", "Brazil", "China"] }[view.value];
  const left = ["France", "Belgium", "Netherlands"];
  const labels = shown.filter((c) => names.includes(c.name) || c.name === chosen);
  for (const c of labels) {
    const radius = Math.max(2.5, largest * Math.sqrt(people(c, i) / 1100000)) + 5;
    const side = left.includes(c.name) || c.name === "Spain" || c.name === "Australia" || c.name === "United Arab Emirates" || c.name === "New Caledonia" ? -1 : 1;
    const lift = c.name === "Netherlands" ? -9 : c.name === "Belgium" ? 1 : c.name === "France" ? 10 : 5;
    add(marks, "text", { x: c.x + side * radius * unit, y: c.y + lift * unit, "font-size": (small ? 14 : 16) * unit, "stroke-width": 4 * unit, "text-anchor": side < 0 ? "end" : "start", "font-weight": c.name === chosen ? 700 : 400, fill: c.name === chosen ? "firebrick" : "black" }, c.name);
  }
  add(marks, "text", { x: -8 * unit, y: 18 * unit, "font-size": 15 * unit, "stroke-width": 4 * unit, "text-anchor": "end", "font-weight": 700 }, "Rabat");
  document.querySelector("#year").textContent = years[i];
  slider.setAttribute("aria-valuetext", years[i]);
}

function drawCard() {
  const i = Number(slider.value);
  const c = find(chosen);
  const card = document.querySelector("#card");
  const all = data.countries.map((d) => people(d, i)).sort((a, b) => b - a);
  const sum = all.reduce((a, b) => a + b, 0);
  const now = people(c, i);
  const word = { all: "people from Morocco", men: "men from Morocco", women: "women from Morocco" }[who.value];
  card.replaceChildren();
  const line = (tag, text, kind) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (kind) node.className = kind;
    card.append(node);
  };
  line("h3", c.name + ", " + years[i]);
  line("p", number(now), "big");
  if (now > 0) line("p", word + ", " + (100 * now / sum).toFixed(1) + " percent of the total abroad and number " + (all.indexOf(now) + 1) + " of " + all.filter((n) => n > 0).length + " countries.");
  else line("p", "The UN records nobody from Morocco here in this year.");
  const svg = add(card, "svg", { viewBox: "0 0 270 90", preserveAspectRatio: "none", "aria-hidden": "true" });
  const values = years.map((y, k) => people(c, k));
  const top = Math.max(...values, 1);
  years.forEach((y, k) => {
    const tall = 84 * values[k] / top;
    add(svg, "rect", { x: 34 * k, y: 88 - tall, width: 28, height: Math.max(tall, 1), fill: k === i ? "firebrick" : "darkgrey" });
  });
  line("p", "From 1990 to 2024: " + number(values[0]) + " to " + number(values[7]) + ".");
  line("p", c.capital + " is " + number(c.km) + " km from Rabat.");
  const fit = model.fit.find((f) => f.country === c.name);
  if (fit) line("p", "In 2024 the model below expects " + number(fit.expected) + " people. The UN counts " + number(fit.people) + ".");
}

function drawMap() {
  drawMarks();
  drawCard();
}

function choose(name) {
  chosen = name;
  picker.value = name;
  drawMap();
}

function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = "Play";
}

function drawLines() {
  const svg = document.querySelector("#lines");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const small = width < 600;
  const right = small ? 92 : 170;
  const left = small ? 40 : 80;
  const x = (y) => left + (y - 1990) / 34 * (width - left - right);
  const y = (n) => height - 30 - n / 1200000 * (height - 50);
  for (let n = 0; n <= 1200000; n += 200000) {
    add(svg, "line", { x1: left, x2: width - right, y1: y(n), y2: y(n), stroke: n ? "gainsboro" : "black" });
    add(svg, "text", { x: left - 8, y: y(n) + 5, "text-anchor": "end", fill: "dimgrey" }, small ? n / 1000 + "k" : number(n));
  }
  for (const year of small ? [1990, 2000, 2010, 2024] : years) add(svg, "text", { x: x(year), y: height - 6, "text-anchor": "middle", fill: "dimgrey" }, year);
  const shift = { Spain: -6, France: 16, Belgium: -8, Israel: 0, Netherlands: 16, Germany: 34 };
  for (const name of ["Germany", "Netherlands", "Israel", "Belgium", "Italy", "France", "Spain"]) {
    const c = find(name);
    const colour = name === "Spain" ? "firebrick" : name === "France" ? "black" : "grey";
    const strong = name === "Spain" || name === "France";
    add(svg, "polyline", { points: years.map((t, i) => x(t) + "," + y(total(c, i))).join(" "), fill: "none", stroke: colour, "stroke-width": strong ? 3 : 1.5 });
    add(svg, "text", { x: width - right + 8, y: y(total(c, 7)) + 5 + (shift[name] || 0), fill: colour === "grey" ? "dimgrey" : colour, "font-weight": strong ? 700 : 400 }, small ? name : name + " " + number(total(c, 7)));
  }
}

function drawWomen() {
  const holder = document.querySelector("#women");
  const list = data.countries.filter((c) => total(c, 7) > 5000).map((c) => ({ name: c.name, share: 100 * c.women[7] / total(c, 7) }));
  list.sort((a, b) => b.share - a.share);
  for (const c of list) {
    const row = document.createElement("div");
    row.className = "bar";
    const name = document.createElement("span");
    name.textContent = c.name;
    const track = document.createElement("span");
    track.className = "track";
    const fill = document.createElement("span");
    fill.className = c.name === "Türkiye" || c.name === "Spain" ? "fill top" : "fill";
    fill.style.width = c.share + "%";
    fill.textContent = Math.round(c.share) + "%";
    track.append(fill);
    row.append(name, track);
    holder.append(row);
  }
}

function drawFit() {
  const svg = document.querySelector("#fit");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const small = width < 600;
  const left = small ? 44 : 80;
  const x = (n) => left + (Math.log10(n) - 0.6) / 5.7 * (width - left - 20);
  const y = (n) => height - 50 - (Math.log10(n) - 0.6) / 5.7 * (height - 70);
  for (const n of [10, 100, 1000, 10000, 100000, 1000000]) {
    const text = small && n >= 1000 ? (n >= 1000000 ? "1m" : n / 1000 + "k") : number(n);
    add(svg, "line", { x1: left, x2: width - 20, y1: y(n), y2: y(n), stroke: "gainsboro" });
    add(svg, "text", { x: left - 8, y: y(n) + 5, "text-anchor": "end", fill: "dimgrey" }, text);
    add(svg, "text", { x: x(n), y: height - 28, "text-anchor": "middle", fill: "dimgrey" }, text);
  }
  add(svg, "line", { x1: x(4), y1: y(4), x2: x(1900000), y2: y(1900000), stroke: "black" });
  add(svg, "text", { x: width - 20, y: height - 6, "text-anchor": "end" }, "Number the model expects");
  add(svg, "text", { x: left, y: 8 }, "Number the UN counts");
  const names = small ? ["France", "Israel", "Mali", "Portugal", "Egypt", "Australia", "Croatia"] : ["Spain", "France", "Italy", "Israel", "Netherlands", "Mali", "Portugal", "Egypt", "Canada", "Australia", "Croatia"];
  for (const f of model.fit) {
    const named = names.includes(f.country);
    const dot = add(svg, "circle", { cx: x(f.expected), cy: y(f.people), r: named ? 6 : 4, fill: f.country === "Israel" ? "firebrick" : named ? "black" : "darkgrey" });
    add(dot, "title", {}, f.country + ": " + number(f.people) + " counted, " + number(f.expected) + " expected");
    if (named) {
      const before = f.country === "Spain" || small && f.country === "France";
      add(svg, "text", { x: x(f.expected) + (before ? -10 : 10), y: y(f.people) + (f.country === "France" ? (small ? -8 : 20) : 5), "text-anchor": before ? "end" : "start", fill: f.country === "Israel" ? "firebrick" : "black" }, f.country);
    }
  }
}

function drawDistance() {
  const svg = document.querySelector("#distance");
  svg.replaceChildren();
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const x = (year) => 60 + (year - 1990) / 34 * (width - 100);
  const y = (n) => 16 - n / 3.2 * (height - 56);
  for (const n of [0, -1, -2, -3]) {
    add(svg, "line", { x1: 40, x2: width - 10, y1: y(n), y2: y(n), stroke: n ? "gainsboro" : "black" });
    add(svg, "text", { x: 30, y: y(n) + 5, "text-anchor": "end", fill: "dimgrey" }, n);
  }
  for (const m of model.by_year) {
    add(svg, "line", { x1: x(m.year), x2: x(m.year), y1: y(m.high), y2: y(m.low), stroke: "darkgrey", "stroke-width": 5 });
    add(svg, "circle", { cx: x(m.year), cy: y(m.distance), r: 6, fill: "firebrick" });
    if (width > 600 || m.year % 10 === 0 || m.year === 2024) {
      if (!(width <= 600 && m.year === 2020)) add(svg, "text", { x: x(m.year), y: height - 4, "text-anchor": "middle", fill: "dimgrey" }, m.year);
    }
    if (m.year === 1990 || m.year === 2024) add(svg, "text", { x: x(m.year), y: y(m.high) - 8, "text-anchor": "middle", "font-weight": 700 }, m.distance.toFixed(2));
  }
}

function drawAll() {
  drawMarks();
  drawLines();
  drawFit();
  drawDistance();
}

async function start() {
  data = await (await fetch("data/map.json")).json();
  model = await (await fetch("data/model.json")).json();
  for (const c of [...data.countries].sort((a, b) => a.name.localeCompare(b.name))) picker.append(new Option(c.name, c.name));
  picker.value = chosen;
  drawLand();
  drawCard();
  drawWomen();
  drawAll();
  slider.addEventListener("input", () => { stop(); drawMap(); });
  who.addEventListener("change", drawMap);
  view.addEventListener("change", drawMarks);
  picker.addEventListener("change", () => {
    const c = find(picker.value);
    if (c.km > 7000) view.value = "world";
    else if (c.km > 3500 && view.value === "near") view.value = "middle";
    choose(c.name);
  });
  play.addEventListener("click", () => {
    if (timer) return stop();
    slider.value = 0;
    play.textContent = "Stop";
    drawMap();
    timer = setInterval(() => {
      slider.value = Number(slider.value) + 1;
      drawMap();
      if (slider.value === "7") stop();
    }, 900);
  });
  window.addEventListener("resize", drawAll);
}

start();
