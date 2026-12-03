/* Kenney / Sci-fi Sounds (CC0). Asset provenance: audio/CREDITS.md. */
"use strict";
window.CitySound=(()=>{
  const names={signal:"computer-noise-000",energy:"force-field-000",impact:"low-frequency-explosion-000",metal:"impact-metal-004",off:"door-close-000",room:"space-engine-low-000"};
  const root=new URL("audio/",document.currentScript.src);
  let toggle,label;
  const bound=new WeakSet();
  let ctx,master,loading,muted=false,desired=null,room=null,epoch=0,lastTick=0;
  const buffers=new Map(),active=new Set();
  try{muted=localStorage.getItem("tc-sound-muted")==="1";}catch{}
  function render(){
    const on=!muted&&ctx?.state==="running";
    if(toggle){toggle.setAttribute("aria-pressed",String(!!on));toggle.setAttribute("aria-label",on?"효과음 끄기":"효과음 켜기");toggle.dataset.audioState=muted?"muted":ctx?.state||"locked";toggle.dataset.audioLoaded=String(buffers.size);}
    if(label)label.textContent=on?"SOUND ON":"SOUND OFF";
  }
  function setup(){
    if(ctx)return true;
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
    ctx=new Audio();master=ctx.createGain();master.gain.value=muted?0:.65;
    const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.knee.value=12;limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.2;
    master.connect(limiter);limiter.connect(ctx.destination);
    ctx.addEventListener("statechange",()=>{render();if(ctx.state==="running")startRoom();});
    loading=Promise.all(Object.entries(names).map(async([name,file])=>{
      try{const res=await fetch(new URL(file+".m4a",root));if(!res.ok)throw new Error(res.status);buffers.set(name,await ctx.decodeAudioData(await res.arrayBuffer()));}
      catch(error){console.warn("Sound unavailable: "+file,error.message);}
    })).then(()=>{render();startRoom();});
    return true;
  }
  async function unlock(){
    if(muted||!setup())return;
    try{await ctx.resume();if(ctx.state==="running"){try{sessionStorage.setItem("tc-sound-started","1");}catch{}startRoom();}}catch{}
    render();
  }
  function play(name,{volume=.2,rate=1,pan=0,duration,offset=0,lowpass=12000,loop=false,attack=.015}={}){
    const buffer=buffers.get(name);if(!buffer||muted||document.hidden||ctx?.state!=="running")return;
    const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter(),panner=ctx.createStereoPanner();
    source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop;
    filter.type="lowpass";filter.frequency.value=lowpass;panner.pan.value=pan;
    source.connect(filter);filter.connect(panner);panner.connect(gain);gain.connect(master);
    const now=ctx.currentTime,available=(buffer.duration-offset)/rate,len=Math.min(duration??available,available);
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+attack);
    if(!loop){gain.gain.setValueAtTime(volume,now+Math.max(attack,len-.13));gain.gain.linearRampToValueAtTime(0,now+len);source.start(now,offset);source.stop(now+len+.02);}else{source.start(now);}
    const voice={source,gain};active.add(voice);source.onended=()=>{active.delete(voice);source.disconnect();filter.disconnect();panner.disconnect();gain.disconnect();};return voice;
  }
  function stopRoom(){if(room){try{room.source.stop();}catch{}room=null;}}
  function startRoom(){if(!desired||room||muted||document.hidden||ctx?.state!=="running"||!buffers.has("room"))return;room=play("room",{volume:desired==="teaser"?.065:.035,rate:.67,lowpass:420,loop:true,attack:1.6});}
  function ambience(scene){desired=scene;startRoom();}
  function silence(){epoch++;active.forEach(v=>{try{v.source.stop();}catch{}});active.clear();room=null;}
  async function cue(name,options={}){
    if(muted||!ctx||ctx.state!=="running"||document.hidden)return;
    const mark=epoch,requestedAt=performance.now();await loading;if(mark!==epoch||muted||document.hidden||performance.now()-requestedAt>750)return;
    const pan=options.pan||0,rate=options.rate||1;
    switch(name){
      case "connect":play("energy",{volume:.24,rate:1.1,lowpass:4800});play("signal",{volume:.10,duration:1.3,lowpass:3800});break;
      case "text":if(performance.now()-lastTick<115)return;lastTick=performance.now();play("signal",{volume:.035,duration:.045,offset:.2,rate:1.4,lowpass:3000,attack:.003});break;
      case "interference":play("signal",{volume:.095,duration:.16,offset:.7,rate:.78,lowpass:4800});break;
      case "hack":play("signal",{volume:.2,duration:3.5,rate:.8,lowpass:5500});play("impact",{volume:.22,rate:.8,lowpass:1700});break;
      case "stamp":play("metal",{volume:.15,rate,pan,lowpass:2100});play("impact",{volume:.16,rate:rate*.8,pan,lowpass:1000});break;
      case "off":silence();desired=null;play("off",{volume:.26,rate:.7,lowpass:3600});break;
      case "defeat":play("impact",{volume:.25,rate:.58,lowpass:750});break;
      case "awaken":play("energy",{volume:.11,rate:rate*.7,pan,lowpass:2200});play("impact",{volume:.09,rate:rate*.65,pan,lowpass:850});break;
      case "gaze":play("energy",{volume:.13,rate,pan,lowpass:2400});play("metal",{volume:.045,rate:rate*.8,pan,lowpass:1600});break;
      case "title":play("impact",{volume:.17,rate:.65,lowpass:800});break;
      case "click":play("metal",{volume:.08,rate:1.4,lowpass:2600});break;
    }
  }
  async function onToggle(){
    if(!muted&&ctx?.state==="running"){muted=true;silence();master.gain.value=0;}
    else{muted=false;if(setup()){master.gain.setTargetAtTime(.65,ctx.currentTime,.03);await unlock();cue("click");}}
    try{localStorage.setItem("tc-sound-muted",muted?"1":"0");}catch{}render();
  }
  function bind(){toggle=document.querySelector(".sound-toggle");label=toggle?.querySelector(".sound-label");if(toggle&&!bound.has(toggle)){toggle.addEventListener("click",onToggle);bound.add(toggle);}render();}
  const gesture=e=>{if(!e.target.closest(".sound-toggle"))unlock();};
  document.addEventListener("pointerdown",gesture,{passive:true});
  document.addEventListener("keydown",e=>{if(["Enter"," "].includes(e.key))gesture(e);});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){silence();ctx?.suspend().catch(()=>{});}else if(!muted&&ctx){ctx.resume().then(startRoom).catch(()=>{});}});
  addEventListener("pagehide",()=>{desired=null;silence();ctx?.suspend().catch(()=>{});});
  // Same-site navigation may retain autoplay permission; otherwise the toggle
  // stays OFF until a real gesture resumes the context. Never claim silent audio is on.
  try{if(!muted&&sessionStorage.getItem("tc-sound-started")==="1")unlock();}catch{}
  bind();return{unlock,cue,ambience,silence,bind};
})();
