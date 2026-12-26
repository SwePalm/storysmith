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
    refreshNarration();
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
const localVoice = typeof window.renderNarration === "function";
function refreshNarration() {
  const changed = edits.some((s, j) => s !== beats[j].spoken);
  $("revision").hidden = !changed;
  $("updateVoice").textContent = localVoice
    ? "Update narration"
    : "Save draft for narration";
  if (!$("updateVoice").disabled)
    $("voiceHelp").textContent = localVoice
      ? "Hear your words in a new copy. This recording stays intact."
      : "Open this story in the local studio and import your saved speaking notes.";
  if ($("saveFilm"))
    $("saveFilm").textContent = changed
      ? "Download original film"
      : "Download film";
  if (changed) $("download").textContent = "Save original recording";
  else $("download").textContent = deliveryInfo ? "Save film" : "Save preview";
}
refreshNarration();
$("updateVoice").onclick = async () => {
  if (!localVoice) return $("export").click();
  if (active) {
    $("voiceHelp").textContent = "Finish your take first.";
    return;
  }
  if (edits.some((s) => !s.trim())) {
    $("voiceHelp").textContent = "Add words to each moment first.";
    return;
  }
  v.pause();
  const snapshot = edits.slice();
  $("updateVoice").disabled = true;
  $("voiceHelp").textContent = "Recording and redrawing your story locally…";
  try {
    await window.renderNarration(snapshot);
    $("voiceHelp").textContent = snapshot.some((s, j) => s !== edits[j])
      ? "Your earlier wording opened in a new tab. Update again for the latest edits."
      : "Your new recording is in a separate tab. Check the pictures against your words.";
  } catch (e) {
    $("voiceHelp").textContent = e.message;
  } finally {
    $("updateVoice").disabled = false;
  }
};
