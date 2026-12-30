const $ = (id) => document.getElementById(id);
const NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CHECKS = ["water", "focus", "seated", "startup"], LISTS = { moveEvery: [30, 45, 50, 60, 90], waterEvery: [45, 60, 90, 120], glasses: [4, 5, 6, 7, 8, 10], focusEvery: [60, 90, 120, 180] };

// Opened by itself right after someone signs in to the app for the first time.
const first = new URLSearchParams(location.search).has("first");
if (first) {
  document.title = $("title").textContent = "Set up your reminders";
  $("lead").textContent = "Check your shift and choose which reminders you'd like. You can change this later.";
}

const toggles = () => {
  $("waterEvery").disabled = $("glasses").disabled = !$("water").checked;
  $("focusEvery").disabled = !$("focus").checked;
};
/** Says whether reminders are coming right now, and if not, why. */
async function status() {
  const s = await window.bloom.status();
  if (!s) return;
  $("version").textContent = `${s.version}. Updates install by themselves.`;
  $("status").className = s.ready && s.working && !s.paused ? "on" : "off";
  $("status").textContent = !s.ready ? "Reminders are off until you save your work hours."
    : s.paused ? "Reminders are paused. Right-click the DeskBloom icon near the clock to turn them back on."
    : s.working ? "Reminders are on."
    : `No reminders right now. This computer's clock says ${s.time}, which is outside your work hours. If that time is wrong, fix it in Windows, or change your shift below.`;
}
status();
setInterval(status, 5000);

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
  toggles();
});
$("water").onchange = $("focus").onchange = toggles;
$("form").oninput = () => { $("saved").textContent = ""; };
for (const b of document.querySelectorAll("[data-try]")) b.onclick = () => window.bloom.act("remind", b.dataset.try);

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
  if (await window.bloom.save(c)) { $("saved").textContent = "Saved."; status(); if (first) setTimeout(() => window.close(), 900); }
  else $("error").textContent = "Your settings couldn't be saved. Try again.";
};
