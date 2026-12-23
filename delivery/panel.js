$("deckTitle").value = delivery.name;
$("saveFilm").download = delivery.film;
$("saveFilm").href = v.src;
$("share").onclick = () => {
  v.pause();
  shot.pause();
  $("deliverStatus").textContent = "";
  $("deliver").showModal();
};
$("close").onclick = () => $("deliver").close();
$("ppt").onclick = async () => {
  $("ppt").disabled = true;
  try {
    await exportDeck();
  } catch (e) {
    $("deliverStatus").textContent = e.message;
  } finally {
    $("ppt").disabled = false;
  }
};
$("prepare").onclick = () => {
  $("deliver").close();
  change(true, 0);
  v.pause();
  $("camera").focus();
};
$("importWords").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    const draft = JSON.parse(await file.text());
    if (
      draft.version !== project.version ||
      draft.title !== project.title ||
      draft.beats?.length !== beats.length ||
      !draft.beats.every(
        (b, j) =>
          b.id === beats[j].id &&
          typeof b.spoken === "string" &&
          b.spoken.trim(),
      )
    )
      throw Error(
        "Choose a revised story from this film with the same scenes in order.",
      );
    const imported = draft.beats.map((b) => b.spoken);
    if (
      edits.some((t, j) => t !== beats[j].spoken) &&
      !confirm("Replace your current speaking notes with the selected draft?")
    )
      return;
    edits = imported;
    $("words").value = edits[i];
    try {
      localStorage.setItem(key, JSON.stringify(edits));
      $("status").textContent = "Speaking notes imported. Film unchanged.";
    } catch {
      $("status").textContent = "Imported for this session only.";
    }
  } catch (err) {
    $("status").textContent = err.message;
  }
};
