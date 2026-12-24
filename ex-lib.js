// fotos recomendadas pelo músculo alvo (Open Exercise Illustrations, CC0)
const EXLIB_MUSCLES = {
  "Peito": ["chest"], "Costas": ["lats", "back"], "Ombro": ["shoulders"], "Trapézio": ["traps"],
  "Bíceps": ["biceps"], "Tríceps": ["triceps"], "Antebraço": ["forearms"], "Quadríceps": ["quads"],
  "Posterior de coxa": ["hamstrings"], "Glúteo": ["glutes"], "Panturrilha": ["calves"],
  "Abdômen": ["core", "obliques"], "Lombar": ["lower_back"],
};
const EXLIB_BY_NAME = { "Deltoide posterior": /rear|reverse.*fly|face.?pull/i, "Adutores": /adduct|sumo|copenhagen/i };
let exLibList = null;

function exLibImgs(id, frames) {
  return frames.map((f) => `<img src="./ex-lib/${encodeURIComponent(id)}/${f}.webp" loading="lazy" alt="" style="flex:1;min-width:0;height:110px;object-fit:contain;background:#fff;border-radius:8px;" />`).join("");
}

async function openExLib(muscle, onPick) {
  try {
    if (!exLibList) exLibList = await (await fetch("./ex-lib/index.json")).json();
  } catch (e) {
    alert("Não consegui carregar as fotos. Confira a internet e tente de novo.");
    return;
  }
  const re = EXLIB_BY_NAME[muscle];
  const list = exLibList.filter((x) => (re ? re.test(x.n) : x.m.some((m) => (EXLIB_MUSCLES[muscle] || []).includes(m))));
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;inset:0;z-index:90;background:#090c12;overflow:auto;padding:calc(16px + env(safe-area-inset-top)) 16px 32px;";
  box.innerHTML = `<div style="max-width:480px;margin:0 auto;display:flex;flex-direction:column;gap:12px;color:#fff;">
    <div style="display:flex;justify-content:space-between;align-items:center;"><b style="font-size:20px;">Fotos recomendadas</b>
    <button data-close style="min-height:44px;background:none;border:0;color:#fff;">Fechar</button></div>
    <div style="color:#38c8ff;">Músculo alvo: ${muscle}</div>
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
  document.body.appendChild(box);
}
