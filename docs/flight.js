const scene = document.getElementById("flight");
const canvas = document.getElementById("trail");
const sleigh = document.getElementById("sleigh");
const label = document.getElementById("flyingName");
const limit = n => Math.max(0, Math.min(1, n));

function spark(ctx, x, y, radius, alpha, color) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  for (const [dx,dy] of [[.72,0],[0,1],[-.72,0],[0,-1]]) {
    ctx.quadraticCurveTo(x,y,x+radius*dx,y+radius*dy);
  }
  ctx.fill();
}

export function fly({verb, gift}, animate) {
  scene.hidden = false;
  const name = document.createElement("strong");
  name.textContent = gift;
  label.replaceChildren(verb, name);
  const ctx = canvas.getContext("2d");
  if (!ctx) { sleigh.hidden=true; return; }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let w,h,size,amplitude,sparkles,frame,last=0;
  const path = x => .47*h - amplitude*Math.sin((x/w-.22)*Math.PI*1.14);
  const started = performance.now() - (animate ? 0 : 2500);
  function resize() {
    cancelAnimationFrame(frame);
    w = scene.clientWidth;
    h = scene.clientHeight;
    sleigh.hidden = false;
    size = sleigh.clientWidth;
    const scale = Math.min(2,devicePixelRatio || 1);
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    amplitude = Math.min(w * .13, h * .14);
    sparkles = Array.from({length:Math.min(310,Math.round(w*.31)+40)},(_,i)=>({
      x:Math.random()*w, y:(Math.random()-.5)*size*.38,
      phase:Math.random()*Math.PI*2,
      radius:i%7 === 0 ? 6+Math.random()*9 : 1+Math.random()*4.5,
      rise:Math.random()*68, color:i%2?"#ffffeb":"#ffdc52"
    }));
    last=0;
    draw(performance.now());
  }

  function paintStream(tail, time) {
    ctx.clearRect(0,0,w,h);
    if (tail < 0) return;
    ctx.globalCompositeOperation="lighter";
    ctx.lineCap="round";
    const end = Math.min(tail,w+10);
    const glow = 1 - .25*limit((time-2200)/700);
    for (const [thickness,offset,color] of [
      [50,0,"#ec500026"],[25,0,"#ff750047"],[9,0,"#ff8b00ce"],
      [3,0,"#fff4a8"],[2,1,"#ffdc5f"],[2.2,-1,"#ffd256"],[1.2,1.7,"#ffaf1d"]
    ]) {
      ctx.lineWidth=thickness;
      ctx.strokeStyle=color;
      ctx.globalAlpha=glow;
      ctx.beginPath();
      for(let x=-10;x<=end;x+=4) {
        const spread = limit((tail-x)/(size*1.45));
        const wave = spread * offset * (13+7*Math.sin(10*x/w-Math.min(time,2500)/390));
        ctx.lineTo(x,path(x)+wave);
      }
      ctx.stroke();
    }
    for (const s of sparkles) {
      if (s.x>tail) continue;
      const age = limit((tail-s.x)/w);
      const flash = .52+.48*Math.sin(s.phase+time*.008);
      spark(ctx,s.x,path(s.x)+s.y*(age+.26)-s.rise*age*.57,s.radius*(flash+.31),glow*(flash*.83+.15),s.color);
    }
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=1;
  }

  function draw(now) {
    const time = reduced.matches ? 2900 : Math.max(0,now-started);
    if (!reduced.matches) frame=requestAnimationFrame(draw);
    if (time>=2900 && last && now-last<50) return;
    last=now;
    const progress = limit(time/2500);
    const x = (w+size*1.45)*progress-size*.66;
    const tail = x - size*.36;
    if (progress<1) {
      const y = path(tail) - size*.218;
      const tilt = Math.atan2(path(tail+4)-path(tail-4),8);
      sleigh.style.transform = "translate("+x+"px,"+y+"px) translate(-50%,-50%) rotate("+tilt+"rad) scaleX(-1)";
      const follow = limit((tail-size*.22)/(w*.5));
      label.style.opacity = limit((follow-.18)*2.1);
      const labelX = (follow-1)*w*.45;
      const zoom = .53+.47*follow;
      label.style.transform = `translate(${labelX}px,-50%) scale(${zoom})`;
    } else if (!sleigh.hidden) {
      sleigh.hidden=true;
      label.style.removeProperty("opacity");
      label.style.removeProperty("transform");
    }
    paintStream(tail,time);
  }
  window.addEventListener("resize",resize);
  reduced.addEventListener("change",resize);
  resize();
}
