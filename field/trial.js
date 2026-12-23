const $ = (s) => document.querySelector(s),
  v = $("video"),
  notes = $("#notes");
const clock = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
const storeKey =
  "evaluation-v1-" + films.map((f) => f.key).join(".") + "-" + probe;
const questions = [
  "What stayed with you?",
  probe,
  "Knowing the intention, what would you keep or change?",
];
let current, session;
function fresh() {
  return { id: crypto.randomUUID(), order: [], entries: {} };
}
try {
  session = JSON.parse(localStorage.getItem(storeKey)) || fresh();
} catch {
  session = fresh();
}
function persist() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(session));
    $("#status").textContent = "Saved locally";
  } catch {
    $("#status").textContent = "Session only. Save a copy before closing.";
  }
}
function display() {
  const { step, answers } = session.entries[current.key];
  notes.value = answers[step];
  $("#question").textContent = questions[step];
  notes.placeholder = step ? "Optional…" : "A line, a doubt, a feeling…";
  $("#goal").hidden = step < 2;
  $("#goal").textContent = step === 2 ? current.goal : "";
  $("#show").hidden = step === 2;
  $("#show").textContent =
    step === 0 ? "Keep first impression →" : "See the intention";
  $("#show").disabled = step === 0 && !notes.value.trim();
  $("#hint").textContent = [
    "Your first words stay separate from later reflections.",
    "Your first impression is saved. You can skip this question.",
    "The intention is now visible.",
  ][step];
}
function select(i) {
  current = films[i];
  v.src = "data:video/mp4;base64," + current.film;
  films.forEach((f) =>
    f.btn.setAttribute("aria-pressed", String(f === current)),
  );
  $("#time").textContent = current.title + " · " + clock(current.seconds);
  $("#count").textContent = "Story " + (i + 1) + " of " + films.length;
  session.entries[current.key] ??= { step: 0, answers: ["", "", ""] };
  display();
}
films.forEach((f, i) => {
  f.btn = document.createElement("button");
  f.btn.textContent = f.title;
  f.btn.onclick = () => select(i);
  $("nav").append(f.btn);
});
v.onplay = () => {
  if (!session.order.includes(current.key)) {
    session.order.push(current.key);
    persist();
  }
};
notes.oninput = () => {
  const r = session.entries[current.key];
  r.answers[r.step] = notes.value;
  $("#show").disabled = r.step === 0 && !notes.value.trim();
  persist();
};
$("#mark").onclick = () => {
  v.pause();
  notes.value += (notes.value ? "\n" : "") + "[" + clock(v.currentTime) + "] ";
  notes.oninput();
  notes.focus();
};
$("#show").onclick = () => {
  const r = session.entries[current.key];
  if (r.step >= 2) return;
  r.step++;
  persist();
  display();
  notes.focus();
};
$("#save").onclick = () => {
  const entries = films
    .filter((f) => session.entries[f.key]?.answers[0].trim())
    .map((f) => ({
      cut: f.key,
      title: f.title,
      playOrder: session.order.indexOf(f.key) + 1,
      ...session.entries[f.key],
    }));
  if (!entries.length) {
    $("#status").textContent = "Write an impression first.";
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { version: 1, session: session.id, probe, entries },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  link.download = "listening-" + session.id.slice(0, 8) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};
$("#reset").onclick = () => {
  if (
    !confirm(
      "Clear these local responses and begin again? Save any notes you want to keep first.",
    )
  )
    return;
  session = fresh();
  select(0);
  persist();
};
select(0);
