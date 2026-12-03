"use strict";
(() => {
  const villains = [
    {name:"TYRANT",ko:"타이런트",code:"A",color:"#ff3344",quote:"꿇어라. 두 번 말하지 않는다.",eyes:[[72.55,22.2],[77.45,32.7]],radius:[1.65,2.6],blink:6900,rate:.72},
    {name:"MOTHER",ko:"마더",code:"B",color:"#5dff9a",quote:"어머, 이건 처음 봐요. 잠깐, 잠깐만요.",eyes:[[33.1,57.0],[42.05,39.4]],radius:[2.1,3.3],blink:9300,rate:1.18},
    {name:"MAMMON",ko:"마몬",code:"C",color:"#ffc94a",quote:"앉게, 친구. 자네가 뭘 원하는지는 아네.",eyes:[[24.6,37.5],[30.6,27.7]],radius:[1.45,2.1],blink:11000,rate:.55},
    {name:"PANDEMONIUM",ko:"판데모니엄",code:"D",color:"#ff5fc4",quote:"짜잔— 오늘의 주인공 등장!",eyes:[[54.5,40.2],[62.0,63.2]],radius:[2.25,4.2],blink:5400,rate:1.43}
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const row=document.querySelector("#row"), said=document.querySelector("#said");
  document.querySelector("#status").textContent="AEGIS OFFLINE";
  document.querySelector("#headline").textContent="COMING SOON";
  document.querySelector("#line").textContent="히어로는 전부 죽었다. 도시는 이제 악당들의 것이다.";
  row.innerHTML=villains.map((v,i)=>{
    const [[x1,y1],[x2,y2]]=v.eyes, [rx,ry]=v.radius;
    const k=.34*960*100/Math.hypot((x2-x1)*2304,(y2-y1)*960);
    const src=`assets/img/${v.code}_18.webp`;
    const lens=`<span class="lens"><img src="${src}" alt=""><i></i></span>`;
    return `<button type="button" class="gaze" data-i="${i}" aria-label="${v.ko}" aria-pressed="false" style="--z:${v.color};--i:${i};--d:4;--k:${k};--mx:${(x1+x2)/200};--my:${(y1+y2)/200};--x1:${x1}%;--y1:${y1}%;--x2:${x2}%;--y2:${y2}%;--rx:${rx}%;--ry:${ry}%;--breath:${3.8+i*.7}s;--phase:${-i*.9}s"><span class="frame" aria-hidden="true"><span class="pose"><img class="shade" src="${src}" alt=""><span class="bloom">${lens}</span><span class="glow">${lens}</span>${v.eyes.map(([x,y])=>`<span class="light" style="--ex:${x}%;--ey:${y}%"><i class="flare"></i></span>`).join("")}</span></span><span class="gaze-name" aria-hidden="true">${v.name}</span></button>`;
  }).join("");
  const gazes=[...row.children];
  let selected=null, pinned=null, lastCue=0, disposed=false;
  const timers=new Set();
  const later=(fn,delay)=>{const id=setTimeout(()=>{timers.delete(id);if(!disposed)fn();},delay);timers.add(id);return id;};
  function flare(g){if(calm)return;g.classList.remove("strike");void g.offsetWidth;g.classList.add("strike");later(()=>g.classList.remove("strike"),1150);}
  function pick(g, audible=true){
    if(selected===g)return;selected=g;
    gazes.forEach(x=>{x.classList.toggle("on",x===g);x.setAttribute("aria-pressed",String(x===g));});
    row.classList.toggle("picked",!!g);said.classList.toggle("show",!!g);
    if(!g)return;
    const i=+g.dataset.i,v=villains[i];
    said.style.setProperty("--z",v.color);said.querySelector("b").textContent=v.name;said.querySelector("q").textContent=v.quote;
    flare(g);
    if(audible && performance.now()-lastCue>180){lastCue=performance.now();CitySound.cue("gaze",{rate:v.rate,pan:(i-1.5)*.36});}
  }
  gazes.forEach((g,i)=>{
    g.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")pick(g);});
    g.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")pick(pinned);});
    g.addEventListener("click",async()=>{await CitySound.unlock();pinned=pinned===g?null:g;const same=selected===pinned;pick(pinned);if(pinned){flare(pinned);if(same)CitySound.cue("gaze",{rate:villains[i].rate,pan:(i-1.5)*.36});}});
    g.addEventListener("focus",()=>{if(g.matches(":focus-visible"))pick(g);});
    g.addEventListener("blur",()=>pick(pinned));
    g.addEventListener("keydown",e=>{if(e.key==="Escape"){pinned=null;pick(null);g.blur();}});
    const blink=()=>{if(!calm && !document.hidden && !g.classList.contains("on")){g.classList.add("blink");later(()=>g.classList.remove("blink"),330);}later(blink,villains[i].blink+Math.random()*2500);};
    later(blink,8000+i*1700);
  });
  document.addEventListener("pointerdown",e=>{if(!e.target.closest(".gaze,.sound-toggle")){pinned=null;pick(null);}});
  let queued=false;
  if(!calm)row.addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse"||queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;const r=row.getBoundingClientRect();row.style.setProperty("--px",((e.clientX-r.left)/r.width*2-1).toFixed(3));row.style.setProperty("--py",((e.clientY-r.top)/r.height*2-1).toFixed(3));});
  });
  async function reveal(){
    await Promise.all([...row.querySelectorAll("img")].map(i=>i.decode().catch(()=>{})));
    if(disposed)return;
    CitySound.ambience("teaser");
    gazes.forEach((g,i)=>later(()=>{g.classList.add("awake");later(()=>g.classList.add("opened"),1650);flare(g);CitySound.cue("awaken",{rate:villains[i].rate,pan:(i-1.5)*.4});},calm?0:350+i*620));
    later(()=>{document.body.classList.add("lit");CitySound.cue("title");},calm?0:3500);
  }
  reveal();
  addEventListener("pagehide",()=>{disposed=true;timers.forEach(clearTimeout);timers.clear();});
})();
