// fotos recomendadas pelo músculo alvo (Open Exercise Illustrations, CC0)
const EXLIB_MUSCLES = {
  "Peito": ["chest"], "Costas": ["lats", "back"], "Ombro": ["shoulders"], "Trapézio": ["traps"],
  "Bíceps": ["biceps"], "Tríceps": ["triceps"], "Antebraço": ["forearms"], "Quadríceps": ["quads"],
  "Posterior de coxa": ["hamstrings"], "Glúteo": ["glutes"], "Panturrilha": ["calves"],
  "Abdômen": ["core", "obliques"], "Lombar": ["lower_back"],
};
const EXLIB_BY_NAME = { "Deltoide posterior": /rear|reverse.*fly|face.?pull/i, "Adutores": /adduct|sumo|copenhagen/i };
let exLibList = null;

// termos em português -> nomes em inglês da biblioteca (os mais longos primeiro)
const EXLIB_PT = [
  ["levantamento terra", "deadlift"], ["supino reto", "barbell bench press"], ["rosca direta", "barbell curl"], ["puxada frontal", "lat pulldown"], ["supino inclinado", "incline press"], ["agachamento livre", "barbell back squat"], ["triceps testa", "skull crusher"], ["frances", "overhead triceps"], ["voador", "pec deck"], ["elevacao lateral", "lateral raise"], ["elevacao frontal", "front raise"],
  ["elevacao pelvica", "hip thrust"], ["cadeira extensora", "leg extension"], ["cadeira flexora", "seated leg curl"],
  ["mesa flexora", "lying leg curl"], ["panturrilha", "calf"], ["agachamento", "squat"], ["supino", "press"],
  ["remada", "row"], ["rosca", "curl"], ["puxada", "pulldown"], ["desenvolvimento", "press"], ["crucifixo", "fly"],
  ["afundo", "lunge"], ["avanco", "lunge"], ["flexao", "push up"], ["barra fixa", "pull up"], ["paralelas", "dip"],
  ["prancha", "plank"], ["abdominal", "crunch"], ["encolhimento", "shrug"], ["inclinado", "incline"],
  ["declinado", "decline"], ["halteres", "dumbbell"], ["halter", "dumbbell"], ["barra", "barbell"],
  ["polia", "cable"], ["cabo", "cable"], ["maquina", "machine"], ["sentado", "seated"], ["deitado", "lying"],
  ["em pe", "standing"], ["unilateral", "single"], ["martelo", "hammer"], ["bulgaro", "bulgarian"],
];
const exLibNorm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/-/g, " ").trim();
function exLibMatches(name, query) {
  const n = exLibNorm(name);
  let q = exLibNorm(query);
  if (n.includes(q)) return true;
  EXLIB_PT.forEach(([pt, en]) => { q = q.replace(new RegExp("\\b" + pt + "\\b", "g"), en); });
  return q.split(/\s+/).filter((w) => !["de", "com", "no", "na"].includes(w)).every((w) => n.includes(w));
}

function exLibImgs(id, frames) {
  return frames.map((f) => `<img src="./ex-lib/${encodeURIComponent(id)}/${f}.webp" loading="lazy" alt="" style="flex:1;min-width:0;height:110px;object-fit:contain;background:#fff;border-radius:8px;" />`).join("");
}

// parecidos pelo nome: palavras em comum, penalizando nomes com muita sobra
function exLibByName(all, name) {
  let q = exLibNorm(name || "");
  EXLIB_PT.forEach(([pt, en]) => { q = q.replace(new RegExp("\\b" + pt + "\\b", "g"), en); });
  const words = q.split(/\s+/).filter((w) => w.length > 2 && !["com", "para"].includes(w));
  if (!words.length) return [];
  return all.map((x) => {
    const n = exLibNorm(x.n).split(/\s+/);
    const hit = words.filter((w) => n.includes(w)).length;
    return { x, cover: hit / words.length, score: hit / words.length + hit / n.length };
  }).filter((r) => r.cover >= 0.5).sort((a, b) => b.score - a.score).slice(0, 8).map((r) => r.x);
}

// só reconhece quando as palavras batem exatamente (senão o personal escolhe)
function exLibExact(all, name) {
  let q = exLibNorm(name || "");
  EXLIB_PT.forEach(([pt, en]) => { q = q.replace(new RegExp("\\b" + pt + "\\b", "g"), en); });
  const key = (s) => s.split(/\s+/).filter((w) => w && !["de", "com", "no", "na"].includes(w)).sort().join(" ");
  const found = all.filter((x) => key(exLibNorm(x.n)) === key(q));
  return found.length === 1 ? { id: found[0].id, f: found[0].f, auto: true } : null;
}

async function exLibRecognize(name) {
  try {
    if (!exLibList) exLibList = await (await fetch("./ex-lib/index.json")).json();
    return exLibExact(exLibList, name);
  } catch (e) {
    return null;
  }
}

async function openExLib(muscle, name, onPick) {
  try {
    if (!exLibList) exLibList = await (await fetch("./ex-lib/index.json")).json();
  } catch (e) {
    alert("Não consegui carregar as fotos. Confira a internet e tente de novo.");
    return;
  }
  const re = EXLIB_BY_NAME[muscle];
  const byName = exLibByName(exLibList, name);
  const byMuscle = exLibList.filter((x) => (re ? re.test(x.n) : x.m.some((m) => (EXLIB_MUSCLES[muscle] || []).includes(m))));
  const list = [...byName, ...byMuscle.filter((x) => !byName.includes(x))];
  if (!list.length) {
    alert("Não achei fotos pelo nome. Escolha o músculo principal do exercício.");
    return;
  }
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:90;background:#090c12;overflow:auto;padding:calc(16px + env(safe-area-inset-top)) 16px 32px;";
  box.innerHTML = `<div style="max-width:480px;margin:0 auto;display:flex;flex-direction:column;gap:12px;color:#fff;">
    <div style="display:flex;justify-content:space-between;align-items:center;"><b style="font-size:20px;">Fotos recomendadas</b>
    <button data-close style="min-height:44px;background:none;border:0;color:#fff;">Fechar</button></div>
    <div style="color:#38c8ff;">${byName.length ? "Primeiro as parecidas com o nome do exercício" : ""}${muscle ? `<br>Músculo alvo: ${muscle}` : ""}</div>
    <input type="search" data-search placeholder="Pesquisar pelo nome" aria-label="Pesquisar pelo nome" style="min-height:48px;padding:0 16px;border-radius:12px;border:1.5px solid #38c8ff;background:#121722;color:#fff;font-size:16px;">
    <div data-empty hidden>Nenhum exercício com esse nome nas sugestões.</div>
    ${list.map((x) => `<button data-pick="${x.id}" style="padding:12px;border-radius:16px;border:1.5px solid #3df5a6;background:#121722;color:#fff;text-align:left;">
      <span style="display:flex;gap:8px;">${exLibImgs(x.id, x.f)}</span><span style="display:block;margin-top:8px;">${x.n}</span></button>`).join("") || "Nenhuma foto para esse músculo."}
  </div>`;
  box.onclick = (ev) => {
    if (ev.target.closest("[data-close]")) return box.remove();
    const b = ev.target.closest("[data-pick]");
    if (!b) return;
    const x = list.find((i) => i.id === b.dataset.pick);
    box.remove();
    onPick({ id: x.id, f: x.f });
  };
  box.querySelector("[data-search]").oninput = (ev) => {
    let shown = 0;
    box.querySelectorAll("[data-pick]").forEach((b) => {
      const ok = exLibMatches(b.textContent, ev.target.value);
      b.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    box.querySelector("[data-empty]").hidden = shown > 0 || !list.length;
  };
  document.body.appendChild(box);
}
