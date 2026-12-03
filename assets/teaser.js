"use strict";
(() => {

/* 문구·그림·눈 위치는 여기서 고친다 */
const 설정 = {
  표제: "COMING SOON",
  문장: "히어로는 전부 죽었다. 도시는 이제 악당들의 것이다.",
  상태: "AEGIS OFFLINE",
  그림경로: "assets/img/",        // {코드}_18.webp (가로 2304 × 세로 960)
  // 눈: 원본 배치 기준점. 발광 영역은 아래 원화 눈꺼풀 좌표를 별도로 사용한다.
  빌런: [
    { 코드: "A", 영문: "TYRANT",      이명: "타이런트",   색: "#ff3344", 대사: "꿇어라. 두 번 말하지 않는다.",          눈: [[72.6, 22.8], [77.6, 32.6]], 깜박임: 5.3 },
    { 코드: "B", 영문: "MOTHER",      이명: "마더",       색: "#5dff9a", 대사: "어머, 이건 처음 봐요. 잠깐, 잠깐만요.", 눈: [[33.3, 57.9], [42.3, 41.3]], 깜박임: 7.1 },
    { 코드: "C", 영문: "MAMMON",      이명: "마몬",       색: "#ffc94a", 대사: "앉게, 친구. 자네가 뭘 원하는지는 아네.", 눈: [[23.5, 37.2], [31.0, 26.9]], 깜박임: 6.2 },
    { 코드: "D", 영문: "PANDEMONIUM", 이명: "판데모니엄", 색: "#ff5fc4", 대사: "짜잔— 오늘의 주인공 등장!",              눈: [[54.5, 40.0], [62.0, 62.9]], 깜박임: 4.7 },
  ],
};

const contours = [[[[1643,183],[1656,198],[1670,219],[1680,241],[1688,254],[1674,246],[1659,235],[1645,219],[1641,207],[1642,192]],[[1754,305],[1766,307],[1785,314],[1808,325],[1830,339],[1811,342],[1794,338],[1779,330],[1765,318]]],[[[698,594],[730,568],[750,556],[778,544],[797,546],[792,565],[776,583],[752,600],[736,604],[717,601]],[[1024,340],[991,364],[956,388],[923,413],[912,435],[911,452],[921,458],[939,451],[974,430],[1006,405],[1020,379],[1024,353]]],[[[515,378],[535,369],[560,360],[582,353],[590,351],[581,363],[566,374],[549,381],[532,382]],[[673,298],[684,284],[700,271],[723,253],[738,238],[736,255],[727,268],[711,280],[691,291]]],[[[1210,301],[1236,314],[1262,336],[1287,367],[1300,397],[1304,429],[1295,456],[1281,466],[1258,468],[1240,447],[1216,420],[1197,386],[1184,351],[1189,327]],[[1390,580],[1417,580],[1447,587],[1478,606],[1500,632],[1516,659],[1520,669],[1487,677],[1443,684],[1430,679],[1414,656],[1396,625],[1382,605]]]];
const rates = [.72, 1.18, .55, 1.43];

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const W = 2304, H = 960, 깊이 = [14, 22, 18, 12];

const row = $("#row"), said = $("#said"), headline = $("#headline");
$("#status").textContent = 설정.상태; $("#line").textContent = 설정.문장; headline.textContent = 설정.표제;

row.innerHTML = 설정.빌런.map((v, i) => {
  const [[x1, y1], [x2, y2]] = v.눈;
  const k = .30 * H * 100 / Math.hypot((x2 - x1) * W, (y2 - y1) * H);   // 두 눈 사이가 틀 높이의 30%가 되는 배율
  const src = 설정.그림경로 + v.코드 + "_18.webp";
  const eyes = contours[i].map(points => {
    const polygon = points.map(([x,y]) => `${(x/W*100).toFixed(4)}% ${(y/H*100).toFixed(4)}%`).join(",");
    return `<img class="eye-cut" src="${src}" alt="" style="clip-path:polygon(${polygon})">`;
  }).join("");
  return `<button type="button" class="gaze" data-i="${i}" aria-label="${v.이명}" style="--z:${v.색};--i:${i};--bt:${v.깜박임}s;--d:${깊이[i % 4]};--k:${k.toFixed(3)};--mx:${(x1 + x2) / 200};--my:${(y1 + y2) / 200}">
    <span class="frame" aria-hidden="true"><span class="pose"><img class="shade" src="${src}" alt=""><span class="glow">${eyes}</span></span></span></button>`;
}).join("");
const gazes = $$(".gaze");

function scramble(el) {            // 깨진 글자에서 제 글자로 풀린다(입장 연출과 같은 말투)
  if (calm || el._s) return; el._s = 1;
  const text = el.textContent, pool = "ABCDEFGHIKLMNOPRSTUVXYZ", t0 = performance.now(), dur = 450 + text.length * 35;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur), n = Math.floor(k * text.length);
    el.textContent = text.slice(0, n) + [...text.slice(n)].map(ch => /[A-Z]/.test(ch) ? pool[Math.random() * pool.length | 0] : ch).join("");
    if (k < 1) requestAnimationFrame(tick); else { el.textContent = text; el._s = 0; }
  })(t0);
}

/* 눈을 고르면 누구인지와 한마디가 뜬다. 마우스는 올리기, 손가락은 누르기, 자판은 초점 */
let selected = null;
function pick(g) {
  if (selected === g) return;
  selected = g;
  gazes.forEach(x => x.classList.toggle("on", x === g));
  row.classList.toggle("picked", !!g); said.classList.toggle("show", !!g);
  if (!g) return;
  const v = 설정.빌런[g.dataset.i], name = $("b", said);
  CitySound.cue("gaze", {rate:rates[g.dataset.i], pan:(Number(g.dataset.i)-1.5)*.36});
  said.style.setProperty("--z", v.색); name._s = 0; name.textContent = v.영문; $("q", said).textContent = v.대사; scramble(name);
}
gazes.forEach(g => {
  g.addEventListener("pointerenter", e => e.pointerType === "mouse" && pick(g));
  g.addEventListener("pointerleave", e => e.pointerType === "mouse" && pick(null));
  g.addEventListener("pointerdown", e => e.pointerType !== "mouse" && pick(g.classList.contains("on") ? null : g));
  g.addEventListener("click", async () => {
    await CitySound.unlock();
    if (g.classList.contains("on")) CitySound.cue("gaze", {rate:rates[g.dataset.i], pan:(Number(g.dataset.i)-1.5)*.36});
  });
  g.addEventListener("focus", () => g.matches(":focus-visible") && pick(g));
  g.addEventListener("blur", () => g.classList.contains("on") && pick(null));
});
addEventListener("pointerdown", e => e.pointerType !== "mouse" && !e.target.closest(".gaze") && pick(null));

/* 포인터 쪽으로 시선이 쏠리고, 가까이 가면 윤곽이 조금 드러난다 */
let queued = 0;
if (!calm) addEventListener("pointermove", e => {
  if (queued) return; queued = 1;
  requestAnimationFrame(() => {
    queued = 0;
    row.style.setProperty("--px", (e.clientX / innerWidth * 2 - 1).toFixed(3));
    row.style.setProperty("--py", (e.clientY / innerHeight * 2 - 1).toFixed(3));
    gazes.forEach(g => {
      const r = g.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height * .45);
      g.style.setProperty("--near", Math.max(0, 1 - d / (r.width * 1.1)).toFixed(3));
    });
  });
});

/* 눈이 다 뜬 뒤에 예고가 뜬다 */
const timers = [];
CitySound.ambience("teaser");
if (!calm) gazes.forEach((g,i) => timers.push(setTimeout(() => {
  CitySound.cue("awaken", {rate:rates[i], pan:(i-1.5)*.4});
}, i * 550 + 500)));
timers.push(setTimeout(() => {
  document.body.classList.add("lit"); scramble(headline); CitySound.cue("title");
}, calm ? 0 : 설정.빌런.length * 550 + 1400));
addEventListener("pagehide", () => timers.forEach(clearTimeout), {once:true});

})();
