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
