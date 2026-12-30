const $ = (id) => document.getElementById(id);
const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CHECKS = ["water", "seated", "startup"], LISTS = { moveEvery: [30, 45, 50, 60, 90], waterEvery: [45, 60, 90, 120], glasses: [4, 5, 6, 7, 8, 10] };

const water = () => { $("waterEvery").disabled = $("glasses").disabled = !$("water").checked; };

window.bloom.settings().then((c) => {
  $("start").value = c.start;
  $("end").value = c.end;
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: NAMES[d] });
    b.dataset.day = d;
    b.setAttribute("aria-pressed", c.days.includes(d));
    b.onclick = () => b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    $("days").append(b);
  }
  for (const [id, list] of Object.entries(LISTS)) {
    const values = [...new Set([...list, c[id]])].sort((a, b) => a - b);
    for (const v of values) $(id).append(new Option(id === "glasses" ? v : `${v} minutes`, v, false, v === c[id]));
  }
  for (const id of CHECKS) $(id).checked = c[id];
  water();
});
$("water").onchange = water;
$("form").oninput = () => { $("saved").textContent = ""; };
$("try").onclick = () => window.bloom.act("remind");

$("form").onsubmit = async (event) => {
  event.preventDefault();
  const days = [...document.querySelectorAll("#days [aria-pressed=true]")].map((b) => Number(b.dataset.day));
  const start = $("start").value, end = $("end").value;
  const error = !start || !end ? "Enter both times." : start === end ? "Start and end can't be the same time." : !days.length ? "Choose at least one work day." : "";
  $("error").textContent = error;
  $("saved").textContent = "";
  if (error) return;
  const c = { start, end, days };
  for (const id of Object.keys(LISTS)) c[id] = Number($(id).value);
  for (const id of CHECKS) c[id] = $(id).checked;
  if (await window.bloom.save(c)) $("saved").textContent = "Saved. Reminders are on.";
  else $("error").textContent = "Your settings couldn't be saved. Try again.";
};
