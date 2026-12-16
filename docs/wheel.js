const $ = id => document.getElementById(id);
const sectorCount = 8;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function decorate() {
  const branch = $("garland");
  const unit = parseFloat(getComputedStyle(branch).height) / 2.1;
  const count = Math.ceil(innerWidth / (unit * .52));
  const parts = document.createDocumentFragment();
  function add(className, x, y) {
    const item = document.createElement("i");
    item.className = className;
    item.style.left = x * 100 + "%";
    item.style.top = unit * y + "px";
    parts.append(item);
    return item;
  }
  const height = x => Math.pow(Math.abs(2*x-1), 2) * .52 + .1*Math.cos(x*4*Math.PI);
  for (let i=-1; i<=count+1; i++) {
    const x = i/count;
    const sign = x < .5 ? 1 : -1;
    const sprig = add("sprig",x, height(x) - .24 + Math.sin(i*17)*.09);
    sprig.style.setProperty("--angle",(sign * (95+Math.sin(i*41)*27))+"deg");
    sprig.style.setProperty("--flip",sign);
  }
  for (let i=0; i<count; i++) {
    const x = (i+.5)/count;
    const y = height(x) + .21 + Math.sin(i * 19.5)*.11;
    if (i%3 === 1) {
      add("berry",x,y);
      add("berry",x+.12*unit/innerWidth,y+.09);
      add("berry",x-.025*unit/innerWidth,y+.16);
    } else {
      const bulb = add("bulb",x,y);
      bulb.style.animationDelay = -(i*1.3)%4+"s";
      bulb.style.animationDuration = (1.3 + i%5 * .35)+"s";
    }
  }
  branch.replaceChildren(parts);
}

function snowScene() {
  const canvas = $("snow"), ctx = canvas.getContext("2d");
  let w,h,flakes,last,frame,burstUntil=0;
  function reset() {
    cancelAnimationFrame(frame);
    const scale = Math.min(2,devicePixelRatio||1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w*scale;
    canvas.height = h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    const count = Math.min(392,Math.floor(w*h/4550)+64);
    flakes = Array.from({length:count*3},(_,i)=>{
      const depth = Math.random() ** 2;
      return {x:Math.random()*w,y:Math.random()*h,phase:Math.random()*7,
        size:.8 + depth*2.5, speed:13 + depth*38,
        alpha:.48+Math.random()*.5,extra:i>=count};
    });
    last = performance.now();
    tick(last);
  }
  function tick(time) {
    const dt = Math.min((time-last)/1000,.06);
    last = time;
    const burst = Math.min(1,Math.max(0,(burstUntil-time)/1250));
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "#fff";
    for (const flake of flakes) {
      if (flake.extra && !burst) continue;
      flake.y += flake.speed*dt*(1+burst*1.55);
      flake.x += dt*(7+Math.sin(time*.00085+flake.phase)*17);
      if(flake.y>h+5) { flake.y=-5; flake.x=Math.random()*w; }
      if(flake.x>w+6) flake.x=-5;
      if(flake.x< -6) flake.x=w+5;
      const middle = flake.x>w*.2 && flake.x<w*.8;
      ctx.globalAlpha=flake.alpha*(middle ? .56 : 1)*(flake.extra?burst:1);
      ctx.beginPath();
      ctx.arc(flake.x,flake.y,flake.size,0,Math.PI*2);
      ctx.fill();
    }
    if (!reduced.matches) frame=requestAnimationFrame(tick);
  }
  reset();
  let width = innerWidth;
  window.addEventListener("resize",()=>{
    if (width!==innerWidth) { width=innerWidth; decorate(); reset(); }
  });
  reduced.addEventListener("change",reset);
  return ()=>{burstUntil=performance.now()+3600;};
}

function bulbs() {
  const rim=$("lights");
  for(let i=0;i<36;i++){
    const angle=Math.PI*2*i/36;
    const item=document.createElement("i");
    item.style.left=50+47.55*Math.cos(angle)+"%";
    item.style.top=50+47.55*Math.sin(angle)+"%";
    if(i%2) item.className="dim";
    item.style.animationDelay=-(36-i)*.075+"s";
    rim.append(item);
  }
}

function enamel(ctx,r,arc,green) {
  const edge=arc/2;
  const face=new Path2D();
  face.arc(0,0,r+1,-edge,edge);
  face.arc(0,0,r*.16,edge,-edge,true);
  face.closePath();
  const gradient=ctx.createRadialGradient(0,0,0,0,0,r);
  const colors=green
    ? ["#003b2b","#00864a","#02aa41","#008942","#00bf58","#7fe970","#00652c"]
    : ["#740016","#cd0026","#fa1230","#c80124","#ff2831","#ff9474","#a0061d"];
  [.19,.4,.6,.77,.91,.977,1].forEach((stop,i)=>gradient.addColorStop(stop,colors[i]));
  ctx.fillStyle=gradient;
  ctx.fill(face);
  ctx.save();
  ctx.clip(face);
  ctx.strokeStyle=green?"#00292975":"#60001670";
  ctx.lineWidth=28;
  ctx.stroke(face);
  ctx.strokeStyle=green?"#9affe4ac":"#ffb8a4c9";
  ctx.lineWidth=17;
  ctx.stroke(face);

  // Curved highlights on the individual pieces of coloured glass.
  const lens=ctx.createLinearGradient(r*.72,0,r,0);
  lens.addColorStop(0,"#ffffff04");
  lens.addColorStop(.52,"#ffffff38");
  lens.addColorStop(1,"#ffffffb0");
  ctx.fillStyle=lens;
  ctx.beginPath();
  ctx.arc(0,0,r*.968,-edge+.03,edge-.03);
  ctx.quadraticCurveTo(r*(.61-arc*.08),r*.05,r*.968*Math.cos(edge-.03),-r*.968*Math.sin(edge-.03));
  ctx.fill();
  ctx.restore();
  const gold=ctx.createLinearGradient(0,0,r,0);
  gold.addColorStop(0,"#bb6a12");
  gold.addColorStop(.35,"#fff9c2");
  gold.addColorStop(.68,"#efb753");
  gold.addColorStop(1,"#fff8cd");
  ctx.strokeStyle=gold;
  ctx.lineWidth=5;
  ctx.stroke(face);
}

export function paintWheel(winningSector, recipient) {
  // Only the identity buttons ever show the roster. A wheel must not give
  // away any information about earlier draws, even before selecting a name.
  const canvas=$("disc");
  const ctx=canvas.getContext("2d");
  const step=Math.PI*2/sectorCount;
  const r=canvas.width/2;
  ctx.setTransform(1,0,0,1,r,r);
  ctx.clearRect(-r,-r,r*2,r*2);
  for(let i=0;i<sectorCount;i++){
    const who=i===winningSector ? recipient : null;
    const angle=i*step-Math.PI/2;
    ctx.save();
    ctx.rotate(angle);
    enamel(ctx,r,step,i%2);
    ctx.fillStyle="#fffbd3";
    ctx.shadowColor="#ffde54";
    ctx.shadowBlur=14;
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.font="49px Georgia,serif";
    ctx.fillText("✦",r*.882,2);
    ctx.translate(r*.557,0);
    // At rest, orient labels relative to the pointer instead of the original disc.
    ctx.rotate((winningSector ?? 0)*step-angle);
    ctx.font=who===null?'bold 114px Georgia, serif':'bold 76px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
    const text=who===null?"?":Array.from(who).length>11?Array.from(who).slice(0,10).join("")+"…":who;
    ctx.fillStyle=who===null?"#ffefb5":"#ffffff";
    ctx.shadowColor=i%2?"#00281d":"#650011";
    ctx.shadowOffsetY=4;
    ctx.shadowBlur=8;
    ctx.lineWidth=6;
    ctx.lineJoin="round";
    ctx.strokeStyle=i%2?"#003524c9":"#700016c9";
    ctx.strokeText(text,0,3,r*.53);
    ctx.shadowBlur=0;
    ctx.fillText(text,0,3,r*.53);
    ctx.restore();
  }
  $("wheel").setAttribute("aria-label","Koło z zakrytymi losami");
}

function wheelMotion() {
  const [slot,laps,clock,start,brake]=crypto.getRandomValues(new Uint16Array(5));
  const stop=slot%sectorCount;
  const step=360/sectorCount;
  const distance=(8+laps%4)*360-stop*step;
  const duration=8000+Math.round(3000*clock/65535);
  const ramp=.06+.04*start/65535;
  const power=2.3+.45*brake/65535;
  // Match velocity on both sides of peak speed, then coast to a full stop.
  const coast=(1-ramp)/power;
  const position=t=>distance*(t<ramp ? t*t/(2*ramp) :
    ramp/2+coast*(1-Math.pow((1-t)/(1-ramp),power)))/(ramp/2+coast);
  const disc=[],needle=[{offset:0,rotate:"0deg"}];
  let nextEdge=step/2,previous=0,lastTick=0;
  for(let i=0;i<=160;i++){
    const angle=position(i/160);
    disc.push({offset:i/160,transform:"rotate("+angle+"deg)"});
    // Click at actual sector boundaries, with a longer swing at low speed.
    while(nextEdge<=angle){
      const t=(i-1+(nextEdge-previous)/(angle-previous))/160;
      const gap=Math.min((t-lastTick)*.8,145/duration);
      needle.push({offset:t-gap,rotate:"0deg"},
        {offset:t-gap*.24,rotate:(-gap*duration*.08)+"deg"},
        {offset:t,rotate:"0deg"});
      lastTick=t;
      nextEdge+=step;
    }
    previous=angle;
  }
  needle.push({offset:1,rotate:"0deg"});
  return {stop,duration,disc,needle};
}

export async function spinWheel(recipient) {
  const {stop,duration,disc,needle}=wheelMotion();
  const wheel=$("wheel");
  const skip=()=>{if(document.hidden || reduced.matches) rotation.finish()};
  const rotation=$("disc").animate(disc,{duration,fill:"forwards"});
  let pointer;
  try {
    wheel.classList.add("running");
    pointer=wheel.querySelector(".needle").animate(needle,{duration});
    document.addEventListener("visibilitychange",skip);
    reduced.addEventListener("change",skip);
    await rotation.finished.catch(()=>{});
  } finally {
    document.removeEventListener("visibilitychange",skip);
    reduced.removeEventListener("change",skip);
    pointer?.cancel();
    wheel.classList.remove("running");
  }
  paintWheel(stop,recipient);
  if(!document.hidden && !reduced.matches)
    await new Promise(resolve=>setTimeout(resolve,650));
}

decorate();
export const blizzard=snowScene();
bulbs();
paintWheel();
