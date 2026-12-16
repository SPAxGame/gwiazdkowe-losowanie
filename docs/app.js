import { groupData, splitNames, encode, envelopes, readEnvelope } from "./draw.js";
import { blizzard, spinWheel } from "./wheel.js";
import { fly } from "./flight.js";
import { prepareApp } from "./install.js";

const $ = id=>document.getElementById(id);
const shared = document.documentElement.hasAttribute("data-shared");
const desktop = document.documentElement.hasAttribute("data-desktop");
const base = new URL("./", location.href).href;
const publicBase = desktop ? document.documentElement.dataset.site || "" : base;
const ticket = /^#grupa=([\w-]{43})$/.exec(location.hash)?.[1];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let device, selected, group, envelope, busy=false;

function showGame() {
  $("gate").hidden=true;
  $("game").hidden=false;
}

function caption(info) {
  $("title").textContent=info.title;
  $("eyebrow").textContent="Gwiazdkowe losowanie";
  $("intro").textContent="Budżet na prezent do "+info.budget.toLocaleString("pl-PL")+" zł";
}

async function api(action, data) {
  const timer = new AbortController();
  const deadline=setTimeout(()=>timer.abort(),15000);
  try {
    const r=await fetch("./api/"+action, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify(data), cache:"no-store", signal:timer.signal
    });
    if (!r.ok) throw Object.assign(Error(),{status:r.status});
    return await r.json();
  } finally {clearTimeout(deadline)}
}

function showLink(name,url) {
  const row=document.createElement("div");
  const label=document.createElement("label");
  const input=document.createElement("input");
  input.value=url;
  input.readOnly=true;
  input.onclick=()=>input.select();
  label.append(name,input);
  const button=document.createElement("button");
  button.className="cream";
  button.textContent="Kopiuj";
  button.setAttribute("aria-label","Kopiuj zaproszenie · "+name);
  button.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(url);
      button.textContent="Gotowe ✓";
      $("copied").textContent=shared?"Link skopiowany. Możesz wysłać go grupie.":"Skopiowano zaproszenie · "+name;
    } catch {
      input.focus();
      input.select();
      $("copied").textContent="Skopiuj zaznaczone zaproszenie ręcznie.";
    }
  };
  row.append(label,button);
  $("links").append(row);
}

function organizer() {
  $("instructions").textContent=shared
    ? "Wpisz imiona i wyślij grupie jeden link. Każdy wybierze swoje imię i zakręci kołem."
    : "Wpisz imiona, a dla każdej osoby przygotujemy osobne zaproszenie z jej losem.";
  $("privacy").querySelector("span").textContent=shared
    ? "Link działa przez 60 dni. Każdy, kto go ma, może wybrać wolne imię. Udostępnij go tylko swojej grupie."
    : "Losowanie odbywa się na tym urządzeniu. Każdy, kto ma zaproszenie, może odczytać wynik.";
  $("make").querySelector("span").textContent=shared?"Utwórz link dla grupy":"Utwórz zaproszenia";
  $("create").hidden=false;
  showGame();
  $("create").oninput=()=>{
    $("count").textContent=splitNames($("people").value).length+" / 30";
    $("problem").textContent="";
  };
  $("create").onsubmit=async event=>{
    event.preventDefault();
    if(busy) return;
    let data;
    try {
      data=groupData({title:$("group").value,budget:$("budget").valueAsNumber,names:splitNames($("people").value)});
    } catch(e) { $("problem").textContent=e.message; return; }
    busy=true;
    $("make").disabled=true;
    $("create").inert=true;
    $("problem").textContent="";
    $("links").replaceChildren();
    try {
      if(shared) {
        const reply=await api("create",data);
        const url=base+"#grupa="+reply.ticket;
        $("shareTitle").textContent="Link dla grupy gotowy!";
        $("how").textContent="Wyślij ten sam link wszystkim. Każdy wybiera swoje imię na własnym urządzeniu. Link jest ważny do "+new Date(reply.expires).toLocaleDateString("pl-PL")+".";
        showLink("Zaproszenie dla grupy",url);
        $("open").href=url;
        $("open").hidden=false;
      } else {
        const invitations=envelopes(data);
        $("how").textContent=publicBase
          ? "Wyślij każdej osobie tylko jej link. Otworzy go w przeglądarce lub wklei w „Mam zaproszenie”. Zapisz linki przed zamknięciem tej listy."
          : "Wyślij każdej osobie tylko jej kod. Można go wkleić w „Mam zaproszenie”. Zapisz kody przed zamknięciem tej listy.";
        for(const item of invitations) showLink(item.name,publicBase+item.hash);
      }
      caption(data);
      $("create").hidden=true;
      $("share").hidden=false;
      $("shareTitle").focus();
    } catch (e) {
      $("problem").textContent=e.status===429?"Za dużo prób. Spróbuj ponownie za minutę.":"Nie udało się utworzyć zaproszeń. Spróbuj ponownie.";
    } finally {busy=false; $("create").inert=false; $("make").disabled=false}
  };
  $("restart").onclick=()=>{
    if(confirm("Czy masz już skopiowane zaproszenia? Ta lista zniknie. Wysłane zaproszenia pozostaną ważne.")) location.reload();
  };
}

function pick(i) {
  selected=i;
  $("choose").hidden=true;
  $("ready").hidden=false;
  $("notice").textContent="";
  const saved=group?.mine===i;
  $("participant").textContent=(saved?"Twój zapisany los · ":"Losujesz jako ")+(envelope?.name??group.names[i]);
  $("spin").querySelector("span").textContent=saved?"Pokaż mój wynik":"Zakręć kołem";
  $("back").hidden=!!envelope||saved;
  $("deviceHint").hidden=!!envelope;
  if (!saved && !envelope) $("spin").focus({preventScroll:true});
}

function choose() {
  selected=undefined;
  $("ready").hidden=true;
  $("choose").hidden=false;
}

async function enter() {
  if (!location.hash) return organizer();
  $("game").classList.remove("organizer");
  $("player").hidden=false;
  if (ticket && shared) {
    try {
      const key="gwiazdka:"+ticket;
      device=localStorage.getItem(key);
      if (!device) {
        device=encode(crypto.getRandomValues(new Uint8Array(32)));
        localStorage.setItem(key,device);
      }
    } catch {throw Error("Włącz zapis w przeglądarce i otwórz link ponownie.")}
    group=await api("session",{ticket,device}).catch(e=>{
      throw Error(e.status===404?"Zaproszenie wygasło lub link jest niepełny.":"Sprawdź połączenie z internetem i spróbuj ponownie.");
    });
    caption(group);
    if(group.mine!==-1) pick(group.mine);
    else {
      const icons=["bell","tree","star","snowman","present","deer"];
      group.names.forEach((name,i)=>{
        const button=document.createElement("button");
        button.className="cream";
        const icon=new Image();
        icon.src="./assets/"+icons[i%icons.length]+".webp";
        icon.alt="";
        button.append(icon,name);
        button.onclick=()=>pick(i);
        $("names").append(button);
      });
      choose();
    }
  } else {
    try {envelope=readEnvelope(location.hash)}
    catch {throw Error("Ten link jest niepełny. Poproś o ponowne przesłanie całego zaproszenia.")}
    caption(envelope);
    pick(0);
  }
  showGame();
}

$("spin").onclick=async()=>{
  if (busy || selected===undefined) return;
  busy=true;
  $("spin").disabled=$("back").disabled=true;
  $("notice").textContent="";
  const label=$("spin").querySelector("span");
  const previous=label.textContent;
  const first=group?.mine!==selected;
  label.textContent=first?"Losuję…":"Otwieram…";
  try {
    const {gift}=envelope??await api("draw",{ticket,device,person:selected});
    const animate=()=>first && !motion.matches && !document.hidden;
    if(animate()) await spinWheel(gift).catch(()=>{});
    fly({verb:"Twój prezent otrzyma",gift},animate());
    $("game").inert=true;
    if(first) blizzard();
  } catch(e) {
    if (e.status===409) choose();
    $("notice").textContent=e.status===409?"Sprawdź wybrane imię. Zapisany los otworzysz w przeglądarce użytej za pierwszym razem."
      :e.status===404?"Zaproszenie wygasło.":"Sprawdź połączenie i spróbuj ponownie. Twój wynik pozostaje ten sam.";
    label.textContent=previous;
    $("spin").disabled=$("back").disabled=busy=false;
  }
};
$("back").onclick=choose;
$("retry").onclick=()=>location.reload();
window.addEventListener("hashchange",()=>location.reload());
prepareApp({desktop, shared});
enter().catch(e=>{
  $("gateTitle").textContent="Nie udało się otworzyć zaproszenia";
  $("gateInfo").textContent=e.message;
  $("retry").hidden=false;
});
