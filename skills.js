// builds the skill buttons of the data room and hides the projects that do not match
(function () {
  var box = document.getElementById("skills");
  var projects = document.querySelectorAll(".tvs li");
  if (!box || !projects.length) return;
  var counts = {};
  projects.forEach(function (project) {
    project.dataset.skills.split("|").forEach(function (skill) {
      counts[skill] = (counts[skill] || 0) + 1;
    });
  });
  var names = Object.keys(counts).sort(function (a, b) {
    return (b === "R") - (a === "R") || counts[b] - counts[a];
  });
  names = ["Python"].concat(names.filter(function (name) { return name !== "Python"; }));
  var row = document.createElement("div");
  row.className = "chips";
  function show(skill) {
    projects.forEach(function (project) {
      project.hidden = skill !== "" && project.dataset.skills.split("|").indexOf(skill) < 0;
    });
    document.querySelectorAll(".wall section").forEach(function (part) {
      part.hidden = !part.querySelector(".tvs li:not([hidden])");
    });
    row.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.value === skill);
    });
  }
  [""].concat(names).forEach(function (skill) {
    var button = document.createElement("button");
    button.value = skill;
    button.textContent = skill ? skill + " " + counts[skill] : "All " + projects.length;
    button.addEventListener("click", function () { show(skill); });
    row.append(button);
  });
  box.append(row);
  show("");
})();
