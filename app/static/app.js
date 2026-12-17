const fileInput = document.querySelector("#audio-file");
const browseButton = document.querySelector("#browse-button");
const dropZone = document.querySelector("#drop-zone");
const statusBox = document.querySelector("#upload-status");

browseButton.addEventListener("click", () => fileInput.click());
document.querySelector(".upload-button").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => fileInput.files[0] && analyze(fileInput.files[0]));

["dragenter", "dragover"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => dropZone.addEventListener(type, event => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
}));
dropZone.addEventListener("drop", event => event.dataTransfer.files[0] && analyze(event.dataTransfer.files[0]));

async function analyze(file) {
  const form = new FormData();
  form.append("file", file);
  statusBox.hidden = false;
  statusBox.textContent = `Processing ${file.name}...`;
  document.querySelector("#empty-state").hidden = true;
  document.querySelector("#analysis").hidden = false;
  document.querySelector("#analysis-title").textContent = file.name;
  document.querySelector("#processing").hidden = false;
  document.querySelector("#dashboard-content").hidden = true;
  document.querySelector("#status-badge").textContent = "Processing";
  document.querySelector("#processing-text").textContent = "Transcribing and analyzing...";

  try {
    const response = await fetch("/api/analyze", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || "Analysis failed");
    statusBox.textContent = "Analysis complete.";
    render(result);
  } catch (error) {
    statusBox.textContent = error.message;
    document.querySelector("#processing").hidden = true;
    document.querySelector("#dashboard-content").hidden = false;
    document.querySelector("#dashboard-content").innerHTML =
      `<div class="card"><h3>Processing failed</h3><p>${escapeHtml(error.message)}</p></div>`;
    document.querySelector("#status-badge").textContent = "Failed";
  }
}

function render(result) {
  const analysis = result.analysis || {};
  document.querySelector("#processing").hidden = true;
  document.querySelector("#dashboard-content").hidden = false;
  document.querySelector("#status-badge").textContent = "Completed";
  document.querySelector("#dashboard-content").innerHTML = `
    <div id="metrics" class="metrics"></div>
    <div class="grid">
      <article class="card span-2"><h3>Executive Summary</h3><p id="summary"></p></article>
      <article class="card"><h3>Overall Sentiment</h3><div id="sentiment"></div></article>
      <article class="card"><h3>Key Topics</h3><div id="topics"></div></article>
      <article class="card span-2"><h3>Action Items</h3><div id="actions"></div></article>
      <article class="card span-2"><h3>Risks & Mitigation</h3><div id="risks"></div></article>
      <article class="card"><h3>Next Steps</h3><div id="next-steps"></div></article>
      <article class="card span-3"><h3>Coaching Opportunities</h3><div id="coaching"></div></article>
      <article class="card span-3"><h3>Full Transcript</h3><pre id="transcript" class="transcript"></pre></article>
    </div>`;

  const scores = analysis.scores || {};
  document.querySelector("#metrics").innerHTML = [
    ["Overall", scores.overall ?? "—", "/100"],
    ["Clarity", scores.clarity ?? "—", "/100"],
    ["Empathy", scores.empathy ?? "—", "/100"]
  ].map(([label, value, suffix]) =>
    `<div class="metric"><strong>${value}<small>${suffix}</small></strong><span>${label} score</span></div>`
  ).join("");
  document.querySelector("#summary").textContent = analysis.executive_summary || "No summary available.";
  const sentiment = analysis.overall_sentiment || {};
  document.querySelector("#sentiment").innerHTML =
    `<strong>${escapeHtml(sentiment.label || "Unknown")}</strong><p>${escapeHtml(sentiment.rationale || "")}</p>`;
  document.querySelector("#topics").innerHTML =
    (analysis.key_topics || []).map(t =>
      `<span class="tag">${escapeHtml(t.topic)} · ${escapeHtml(t.importance)}</span>`
    ).join("");
  document.querySelector("#actions").innerHTML = list((analysis.action_items || []).map(a =>
    `${a.owner ? `<strong>${escapeHtml(a.owner)}:</strong> ` : ""}${escapeHtml(a.action)}${a.due ? ` (${escapeHtml(a.due)})` : ""}`
  ));
  document.querySelector("#risks").innerHTML = list((analysis.risks || []).map(r =>
    `${escapeHtml(r.risk)} — ${escapeHtml(r.mitigation)}`
  ));
  document.querySelector("#next-steps").innerHTML = list(analysis.next_steps || []);
  document.querySelector("#coaching").innerHTML = list((analysis.coaching || []).map(c =>
    `<strong>${escapeHtml(c.area)}:</strong> ${escapeHtml(c.recommendation)}`
  ));
  document.querySelector("#transcript").textContent = result.transcript || "";
}

function list(items) {
  return items.length ? `<ul class="list">${items.map(item => `<li>${item}</li>`).join("")}</ul>` : "<p>No items identified.</p>";
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}
