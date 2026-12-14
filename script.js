const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// ---- Career track. Dates are decimal years; add a role here and in index.html. ----
const now = new Date();
const today = now.getFullYear() + now.getMonth() / 12;
const FROM = 2013;
const TO = today + 0.3;
const FEATURES = [
  { label: "Illinois State, B.S.", from: 2013, to: 2015.9, lane: 0, study: true, href: "#education" },
  { label: "Rovira i Virgili, Ph.D. research", from: 2017, to: 2021.9, lane: 0, study: true, href: "#education" },
  { label: "Georgia State", from: 2016.83, to: 2018.17, lane: 1, href: "#gsu" },
  { label: "Viget", from: 2018.17, to: 2022.04, lane: 1, href: "#viget" },
  { label: "OpenAI", from: 2022.08, to: 2024.04, lane: 1, href: "#openai" },
  { label: "Bellagent", from: 2024.08, to: today, lane: 1, href: "#bellagent" },
];
const percent = (year) => ((year - FROM) / (TO - FROM)) * 100;

for (let year = FROM; year < TO - 0.4; year++) {
  const tick = el("span", "tick", year);
  tick.style.left = `${percent(year)}%`;
  tick.setAttribute("aria-hidden", "true");
  $("track").append(tick);
}
for (const f of FEATURES) {
  const link = el("a", f.study ? "feature study" : "feature", f.label);
  link.href = f.href;
  link.style.left = `${percent(f.from)}%`;
  link.style.width = `calc(${percent(f.to) - percent(f.from)}% - 2px)`;
  link.style.top = `${2.6 + f.lane * 3.4}rem`;
  $("track").append(link);
}

// ---- Sequence workbench ----
const MAX_LENGTH = 200000;
const MAX_SHOWN = 3000;
let current = { name: "", sequence: "" };

function drawBases(sequence, orf) {
  const box = $("bases");
  box.replaceChildren();
  // Show the region around the selected ORF when the sequence is long.
  const from = orf && sequence.length > MAX_SHOWN ? Math.floor(orf.start / 60) * 60 : 0;
  const to = Math.min(sequence.length, from + MAX_SHOWN);
  for (let i = from; i < to; i += 60) {
    const row = el("div", "row");
    row.append(el("span", "", i + 1));
    const line = el("span");
    for (let j = i; j < Math.min(i + 60, to); j++) {
      const inside = orf && j >= orf.start && j < orf.end;
      line.append(el("span", inside ? `${sequence[j]} in` : sequence[j], sequence[j]));
    }
    row.append(line);
    box.append(row);
  }
  if (to - from < sequence.length) {
    box.append(el("p", "", `Showing bases ${from + 1} to ${to} of ${sequence.length.toLocaleString()}.`));
  }
}

function select(orf, button) {
  for (const b of document.querySelectorAll(".orf")) b.setAttribute("aria-pressed", String(b === button));
  if (orf) {
    $("orf-title").textContent = `Frame ${orf.strand}${orf.frame}, bases ${orf.start + 1} to ${orf.end}, ${orf.length} amino acids`;
    $("protein").textContent = orf.protein;
  } else {
    $("orf-title").textContent = "No reading frame this long";
    $("protein").textContent = "Try a shorter minimum.";
  }
  drawBases(current.sequence, orf);
}

function drawMap(sequence, orfs) {
  const map = $("orf-map");
  map.replaceChildren();
  let first = null;
  for (const strand of ["+", "-"]) {
    for (const frame of [1, 2, 3]) {
      const lane = el("div", "lane");
      const strip = el("div");
      lane.append(el("span", "", `${strand}${frame}`), strip);
      for (const orf of orfs.filter((o) => o.strand === strand && o.frame === frame)) {
        const button = el("button", "orf");
        button.type = "button";
        button.style.left = `${(orf.start / sequence.length) * 100}%`;
        button.style.width = `${((orf.end - orf.start) / sequence.length) * 100}%`;
        button.setAttribute("aria-label", `Frame ${strand}${frame}, ${orf.length} amino acids`);
        button.title = `${orf.length} aa`;
        button.addEventListener("click", () => select(orf, button));
        strip.append(button);
        if (orf === orfs[0]) first = button;
      }
      map.append(lane);
    }
  }
  const scale = el("div", "scale");
  scale.append(el("span", "", "1"), el("span", "", `${sequence.length.toLocaleString()} nt`));
  map.append(scale);
  select(orfs[0], first);
}

function analyse() {
  const status = $("seq-status");
  const { name, sequence, invalid } = Seq.parseFasta($("seq-input").value);
  let error = "";
  if (!sequence) error = "Paste a sequence to analyze.";
  else if (invalid.length) error = `These characters aren't nucleotide codes: ${invalid.slice(0, 8).join(" ")}`;
  else if (sequence.length > MAX_LENGTH) error = `That's over the ${MAX_LENGTH.toLocaleString()} base limit. Paste a shorter region.`;

  status.classList.toggle("error", Boolean(error));
  $("results").hidden = Boolean(error);
  $("revcomp").disabled = Boolean(error);
  if (error) {
    status.textContent = error;
    return;
  }
  current = { name, sequence };
  const orfs = Seq.findOrfs(sequence, Number($("min-orf").value));
  const count = `${orfs.length} reading frame${orfs.length === 1 ? "" : "s"}`;
  status.textContent = `${sequence.length.toLocaleString()} bases, ${(Seq.gcContent(sequence) * 100).toFixed(1)}% GC, ${count} found.`;
  drawMap(sequence, orfs);
}

let timer;
$("seq-input").addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(analyse, 200);
});
$("min-orf").addEventListener("change", analyse);
$("bench-form").addEventListener("submit", (e) => e.preventDefault());
$("revcomp").addEventListener("click", () => {
  analyse(); // pick up edits still waiting on the typing delay
  if ($("results").hidden) return;
  const suffix = " (reverse complement)";
  const name = current.name || "sequence";
  const flipped = name.endsWith(suffix) ? name.slice(0, -suffix.length) : name + suffix;
  const lines = Seq.reverseComplement(current.sequence).match(/.{1,60}/g).join("\n");
  $("seq-input").value = `>${flipped}\n${lines}`;
  analyse();
});
$("reset").addEventListener("click", () => {
  $("seq-input").value = INSULIN;
  analyse();
});

$("seq-input").value = INSULIN;
analyse();
