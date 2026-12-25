(function () {
  function get(id) { return document.getElementById(id); }
  var body = document.body;
  var place = document.querySelector(".window");
  var photo = place.querySelector("img");
  var city = place.querySelector(".listing-title");

  // the city of the window: the last one in window.yml whose date has come
  var today = new URLSearchParams(location.search).get("date") || new Date().toISOString().slice(0, 10);
  document.querySelectorAll(".stay").forEach(function (stay) {
    if (stay.dataset.from > today) return;
    photo.src = stay.dataset.image;
    photo.alt = stay.dataset.alt;
    city.textContent = stay.dataset.title;
    place.dataset.zone = stay.dataset.zone;
    place.dataset.lat = stay.dataset.lat;
    place.dataset.lon = stay.dataset.lon;
  });

  // the hour in the city of the window, from 0 to 24
  function hour(date) {
    var asked = new URLSearchParams(location.search).get("hour");
    if (asked) return Number(asked);
    var options = { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: place.dataset.zone };
    var parts = date.toLocaleTimeString("en-GB", options).split(":");
    return Number(parts[0]) + Number(parts[1]) / 60;
  }

  // the height of the sun above the horizon, in degrees
  function sun(date) {
    var asked = new URLSearchParams(location.search).get("hour");
    var rad = Math.PI / 180;
    var day = (date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000;
    var utc = asked ? Number(asked) : date.getUTCHours() + date.getUTCMinutes() / 60;
    var tilt = -23.44 * Math.cos(rad * 360 / 365 * (day + 10));
    var turn = 15 * (utc + place.dataset.lon / 15 - 12);
    var lat = place.dataset.lat * rad;
    var height = Math.sin(lat) * Math.sin(tilt * rad) + Math.cos(lat) * Math.cos(tilt * rad) * Math.cos(turn * rad);
    return { height: Math.asin(height) / rad, rising: turn < 0 };
  }

  function sky() {
    var s = sun(new Date());
    var name = s.height > 14 ? "day" : s.height > -5 ? (s.rising ? "dawn" : "sunset") : "midnight";
    place.dataset.sky = name;
    return name;
  }
  function tick() {
    var options = { hour: "2-digit", minute: "2-digit", timeZone: place.dataset.zone };
    get("clock").textContent = new Date().toLocaleTimeString("en-GB", options);
    sky();
  }
  tick();
  setInterval(tick, 20000);

  // the lamp: the room follows the sun until someone touches it
  var lamp = get("lamp");
  function light(on) {
    body.classList.toggle("dark", on);
    lamp.setAttribute("aria-pressed", on);
  }
  light(sky() === "midnight");
  lamp.addEventListener("click", function () { light(!body.classList.contains("dark")); });

  // the radio: Fairuz every morning, Umm Kulthum every night, and an afternoon for each weekday
  var ghiwane = { name: "Nass El Ghiwane", songs: ["TAHzmBkUz8I", "w0_J4qxA6ZM", "v9XYwHY5sOg"] };
  var warda = { name: "Warda", songs: ["dRsLi6htb8A", "JG7fhlJO3X4"] };
  var chanson = { name: "Chanson", songs: ["fVCAFvIq_F8", "D5pxLzlL9Xk", "ZAk5g1WKcOs"] };
  var europop = { name: "Europop", songs: ["4kHl4FoK1Ys", "E2HeDHkL9kg"] };
  var taha = { name: "Rachid Taha", songs: ["vBu2OXGWBFI"] };
  var afternoons = [ghiwane, warda, chanson, ghiwane, warda, taha, europop];
  var fairuz = { name: "Fairuz", songs: ["q4Rz_DnoA-M", "RYUsdVmMxxc", "l_XlTGhF-6o", "5DtF_qs-QqU", "D7AjOZctfTA"] };
  var halim = { name: "Abdel Halim Hafez", songs: ["tBXqIjZ8QzU", "Od6LJhVvNOI"] };
  var kulthum = { name: "Umm Kulthum", songs: ["mvJOkNKib00", "8bCC3EMUifo", "RKsIqNXu5aw", "Mo-r0KBqEAk"] };
  function weekday(date) {
    var asked = new URLSearchParams(location.search).get("day");
    if (asked) return Number(asked);
    var name = date.toLocaleDateString("en-GB", { weekday: "short", timeZone: place.dataset.zone });
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
  }
  function programme(date) {
    var h = hour(date);
    if (h >= 5 && h < 12) return { title: "This morning", show: fairuz };
    if (h >= 12 && h < 18) return { title: "This afternoon", show: afternoons[weekday(date)] };
    if (h >= 18 && h < 21) return { title: "This evening", show: halim };
    return { title: "Tonight", show: kulthum };
  }
  var music = get("music");
  function off() {
    get("player").replaceChildren();
    get("radio").hidden = true;
    get("track").textContent = "Radio";
    music.setAttribute("aria-pressed", "false");
  }
  function on() {
    var now = new Date();
    var part = programme(now);
    var show = part.show;
    var first = weekday(now) % show.songs.length;
    var songs = show.songs.slice(first).concat(show.songs.slice(0, first));
    var frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + songs[0] + "?autoplay=1&playlist=" + (songs.slice(1).join(",") || songs[0]);
    frame.title = show.name;
    frame.allow = "autoplay; encrypted-media";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    get("player").replaceChildren(frame);
    get("watch").href = "https://www.youtube.com/watch?v=" + songs[0];
    get("playing").textContent = part.title + ": " + show.name;
    get("track").textContent = show.name;
    get("radio").hidden = false;
    music.setAttribute("aria-pressed", "true");
  }
  music.addEventListener("click", function () { get("radio").hidden ? on() : off(); });
  get("stop").addEventListener("click", off);

  // the letter shows the email address, for people without an email app too
  var letter = get("letter");
  var post = get("post");
  function open(yes) {
    if (yes) off();
    post.hidden = !yes;
    letter.setAttribute("aria-expanded", yes);
    get("copy").textContent = "Copy the address";
  }
  letter.addEventListener("click", function () { open(post.hidden); });
  music.addEventListener("click", function () { open(false); });
  get("fold").addEventListener("click", function () { open(false); letter.focus(); });
  get("copy").addEventListener("click", function () {
    navigator.clipboard.writeText("souheil.mouhajir@gwmail.gwu.edu").then(function () {
      get("copy").textContent = "Copied";
    }, function () {
      get("copy").textContent = "Copy did not work";
    });
  });

  // the scratch opens the window on another home, and a second click closes it
  var before = [photo.src, city.textContent];
  var other = before[1] === "Casablanca" ? ["images/cities/meknes.jpg", "Meknes"] : ["images/cities/casablanca.jpg", "Casablanca"];
  get("scratch").addEventListener("click", function () {
    var found = body.classList.toggle("found");
    photo.src = found ? other[0] : before[0];
    city.textContent = found ? other[1] : before[1];
  });
})();
