let boundary = null;
const takes = [];
let active = null,
  selected = null,
  partIndex = 0,
  serial = 0;
const shot = $("playback");
function syncButtons(busy) {
  $("camera").disabled = busy;
  if ($("share")) $("share").disabled = busy;
  for (const id of ["watch", "try", "reviews", "prev", "repeat", "export"])
    $(id).disabled = busy;
  tiles.forEach((x) => (x.button.disabled = busy));
  $("prev").disabled = busy || !i;
  $("next").disabled = busy && i === beats.length - 1;
  $("reviews").hidden = !takes.length;
  $("reviews").textContent = "My takes (" + takes.length + ")";
}
function stopTracks(take) {
  clearInterval(take.interval);
  $("face").hidden = true;
  $("face").srcObject = null;
  take.mic?.getTracks().forEach((x) => x.stop());
  take.canvasStream?.getTracks().forEach((x) => x.stop());
  take.context?.close().catch(() => {});
}
function seconds() {
  return (performance.now() - active.start) / 1000;
}
function advanceTake(j) {
  if (!active) return true;
  if (active.state !== "recording" || j !== i + 1) return false;
  const at = seconds();
  active.parts.at(-1).end = at;
  active.parts.push({ beat: j, start: at });
  $("next").disabled = j === beats.length - 1;
  return true;
}
function resetRecord() {
  active = null;
  $("record").disabled = false;
  $("record").textContent = "● Record from here";
  $("record").classList.remove("hot");
  $("meter").hidden = true;
  syncButtons(false);
}
async function capture() {
  if (active) {
    if (active.state === "recording") {
      active.state = "saving";
      active.parts.at(-1).end = seconds();
      $("record").disabled = true;
      active.recorder.stop();
      stopTracks(active);
      v.pause();
    }
    return;
  }
  jump(i);
  v.pause();
  const take = {
    camera: $("camera").checked,
    state: "waiting",
    samples: [],
    parts: [{ beat: i, start: 0 }],
  };
  active = take;
  syncButtons(true);
  $("record").disabled = true;
  $("next").disabled = true;
  $("privacy").textContent = take.camera
    ? "Waiting for camera and microphone permission…"
    : "Waiting for microphone permission…";
  try {
    take.context = new AudioContext();
    await take.context.resume();
    take.mic = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: take.camera,
    });
    const face = $("face");
    if (take.camera) {
      face.srcObject = take.mic;
      face.hidden = false;
      await face.play();
    }
    const analyser = take.context.createAnalyser();
    analyser.fftSize = 2048;
    take.context.createMediaStreamSource(take.mic).connect(analyser);
    const waveform = new Float32Array(analyser.fftSize);
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const c = canvas.getContext("2d");
    const draw = () => {
      if (v.readyState >= 2) c.drawImage(v, 0, 0, 1280, 720);
      if (take.camera && face.readyState >= 2) {
        const w = face.videoWidth,
          h = face.videoHeight,
          d = Math.min(w, h);
        c.save();
        c.beginPath();
        c.arc(1139, 579, 115, 0, Math.PI * 2);
        c.clip();
        c.drawImage(face, (w - d) / 2, (h - d) / 2, d, d, 1024, 464, 230, 230);
        c.strokeStyle = "#ffe7c0";
        c.lineWidth = 7;
        c.stroke();
        c.restore();
      }
    };
    draw();
    take.canvasStream = canvas.captureStream(24);
    take.canvasStream.addTrack(take.mic.getAudioTracks()[0]);
    const mime = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
      "video/webm;codecs=vp8,opus",
      "video/mp4",
    ].find((m) => MediaRecorder.isTypeSupported(m));
    const rec = (take.recorder = new MediaRecorder(
      take.canvasStream,
      mime ? { mimeType: mime } : {},
    ));
    const chunks = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    rec.onerror = () => {
      take.failed = true;
    };
    rec.onstop = () => {
      if (active !== take) return;
      if (take.state === "recording") take.parts.at(-1).end = seconds();
      stopTracks(take);
      v.pause();
      if (!chunks.length || take.failed) {
        resetRecord();
        $("privacy").textContent =
          "Recording interrupted. Try again with the page in front.";
        return;
      }
      const blob = new Blob(chunks, { type: rec.mimeType });
      takes.push({
        parts: take.parts,
        samples: take.samples,
        id: ++serial,
        url: URL.createObjectURL(blob),
        ext: blob.type.includes("mp4") ? "mp4" : "webm",
      });
      resetRecord();
      $("privacy").textContent =
        "Save any take you want to keep before closing.";
      review(takes.at(-1));
    };
    take.state = "recording";
    take.start = performance.now();
    syncButtons(true);
    rec.start();
    $("record").disabled = false;
    $("record").classList.add("hot");
    $("privacy").textContent =
      (take.camera ? "Camera on. " : "") +
      "Recording voice and visuals. Next continues the take. Stop to listen back.";
    $("meter").hidden = false;
    const sample = () => {
      draw();
      analyser.getFloatTimeDomainData(waveform);
      let power = 0;
      for (const a of waveform) power += a * a;
      const rms = Math.sqrt(power / waveform.length),
        t = seconds();
      take.samples.push({ t, rms });
      $("meter").value = Math.min(1, rms * 8);
      $("record").textContent = "■ Stop  " + stamp(t);
    };
    sample();
    take.interval = setInterval(sample, 50);
    v.play().catch(() => {});
  } catch {
    stopTracks(take);
    resetRecord();
    $("privacy").textContent = take.camera
      ? "Camera recording needs camera and microphone access. Uncheck Include camera to record voice only."
      : "Recording needs a browser with microphone permission. Try opening the file in Chrome. Silent practice still works.";
  }
}
function review(take) {
  boundary = null;
  v.pause();
  live = false;
  selected = take;
  $("stage").hidden = true;
  $("review").hidden = false;
  $("reviews").classList.add("on");
  $("try").classList.remove("on");
  $("watch").classList.remove("on");
  shot.src = take.url;
  $("saveTake").href = take.url;
  $("saveTake").download = "StorySmith-take-" + take.id + "." + take.ext;
  $("choices").replaceChildren();
  for (const x of takes) {
    const btn = document.createElement("button");
    btn.textContent = "Take " + x.id + " · " + stamp(x.parts.at(-1).end);
    btn.classList.toggle("on", x === take);
    btn.onclick = () => review(x);
    $("choices").append(btn);
  }
  $("parts").replaceChildren();
  take.parts.forEach((part, j) => {
    const btn = document.createElement("button");
    btn.textContent = stamp(part.start) + "  " + beats[part.beat].chapter;
    btn.onclick = () => {
      boundary = null;
      shot.currentTime = part.start;
      showPart(j);
      shot.play().catch(() => {});
    };
    $("parts").append(btn);
  });
  showPart(0);
}
function showPart(j) {
  partIndex = j;
  const part = selected.parts[j],
    beat = beats[part.beat];
  Array.from($("parts").children).forEach((btn, k) =>
    btn.classList.toggle("on", k === j),
  );
  $("moment").textContent = beat.chapter;
  $("feedback").textContent = listen(selected.samples, part, beat);
  $("experiment").textContent = beat.delivery;
  $("focus").textContent = beat.effect;
  const earlier = takes
    .filter((x) => x.id < selected.id)
    .reverse()
    .flatMap((x) => x.parts)
    .find((x) => x.beat === part.beat);
  $("comparison").textContent = earlier
    ? "This moment took " +
      (part.end - part.start).toFixed(1) +
      "s. Previous attempt " +
      (earlier.end - earlier.start).toFixed(1) +
      "s. Which felt more like you?"
    : "";
}
$("listen").onclick = () => {
  const part = selected.parts[partIndex];
  boundary = part.end;
  shot.currentTime = part.start;
  shot.play().catch(() => {});
};
shot.ontimeupdate = () => {
  if (boundary !== null && shot.currentTime >= boundary - 0.04) {
    shot.pause();
    boundary = null;
    return;
  }
  if (!selected) return;
  const j = selected.parts.findLastIndex((p) => p.start <= shot.currentTime);
  if (j >= 0 && j !== partIndex) showPart(j);
};
function leaveReview() {
  shot.pause();
  selected = null;
  $("review").hidden = true;
  $("stage").hidden = false;
  $("reviews").classList.remove("on");
}
$("retry").onclick = () => {
  const j = selected.parts[partIndex].beat;
  change(true, j);
  v.pause();
  $("record").focus();
};
$("reviews").onclick = () => review(takes.at(-1));
$("discard").onclick = () => {
  if (
    !confirm(
      "Delete this take from the tab? Saved files will stay on your device.",
    )
  )
    return;
  const take = selected;
  takes.splice(takes.indexOf(take), 1);
  leaveReview();
  shot.removeAttribute("src");
  shot.load();
  URL.revokeObjectURL(take.url);
  syncButtons(false);
  if (takes.length) review(takes.at(-1));
  else change(true, take.parts[partIndex].beat);
};
$("record").onclick = capture;
window.addEventListener("pagehide", () => {
  if (active) stopTracks(active);
});

$("camera").onchange = () => {
  $("privacy").textContent = $("camera").checked
    ? "Camera and microphone start when you record. Your face appears in the lower right."
    : "Only the microphone and the visuals will be recorded.";
};
