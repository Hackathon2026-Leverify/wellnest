const $ = (id) => document.getElementById(id);
let timer;

window.bloom.onView((v) => {
  clearInterval(timer);
  const doing = v.stage === "doing", counting = doing && v.short;
  $("card").className = v.kind;
  $("title").textContent = v.title;
  $("text").textContent = v.text;
  $("yes").textContent = v.yes;
  $("yes").disabled = false;
  $("yes").onclick = () => {
    // Opening an exercise first checks that the site answers, which can take a moment.
    $("yes").disabled = true;
    window.bloom.act(v.kind === "move" && !doing ? "start" : "done");
  };
  $("notyet").hidden = !doing;
  $("snooze").hidden = doing;
  $("move").toggleAttribute("hidden", v.kind !== "move" || counting);
  $("water").toggleAttribute("hidden", v.kind !== "water");
  $("count").hidden = !counting;
  if (counting) {
    const end = Date.now() + v.secs * 1000;
    const show = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $("count").textContent = left;
      if (!left) { clearInterval(timer); $("title").textContent = "That's it. Feel any looser?"; }
    };
    show();
    timer = setInterval(show, 250);
  }
  window.bloom.size($("card").offsetHeight);
});
$("notyet").onclick = () => window.bloom.act("snooze", 5);
for (const b of document.querySelectorAll("[data-m]")) b.onclick = () => window.bloom.act("snooze", Number(b.dataset.m));
