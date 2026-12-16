import {readEnvelope} from "./draw.js";

const $ = id=>document.getElementById(id);
const standalone=matchMedia("(display-mode: standalone)");
let installPrompt;

function refresh() {
  $("install").hidden=standalone.matches || !!navigator.standalone;
  $("tools").hidden=$("install").hidden && $("join").hidden;
}

function setupInstall() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(()=>console.warn("Tryb offline jest niedostępny."));
  }
  window.addEventListener("beforeinstallprompt", event=>{
    event.preventDefault();
    installPrompt=event;
  });
  window.addEventListener("appinstalled", ()=>{
    installPrompt=undefined;
    $("install").hidden=true;
    $("tools").hidden=$("join").hidden;
  });
  standalone.addEventListener?.("change",refresh);
  $("install").onclick=async()=>{
    if(installPrompt) {
      const event=installPrompt;
      installPrompt=undefined;
      try {
        await event.prompt();
        await event.userChoice;
        return;
      } catch { /* The browser may have expired this prompt. */ }
    }
    const ua=navigator.userAgent;
    const ios=/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
    $("steps").textContent=ios
      ? "Otwórz tę stronę w Safari. Wybierz Udostępnij → Dodaj do ekranu początkowego. Jeśli widzisz przełącznik „Otwieraj jako aplikację internetową”, włącz go i stuknij Dodaj."
      : /Android/.test(ua)
      ? "W Chrome otwórz menu ⋮ i wybierz Dodaj do ekranu głównego → Zainstaluj."
      : /Macintosh/.test(ua)
      ? "W Safari wybierz Plik → Dodaj do Docka. W Chrome kliknij ikonę instalacji w pasku adresu."
      : "Otwórz stronę w Chrome lub Edge. Kliknij ikonę instalacji w pasku adresu albo poszukaj w menu opcji zainstalowania tej strony jako aplikacji.";
    $("installation").showModal();
  };
  refresh();
}

export function prepareApp({desktop,shared}) {
  for (const button of document.querySelectorAll("[data-close]")) {
    button.onclick=()=>button.closest("dialog").close();
  }
  if(!shared) {
    $("join").hidden=$("tools").hidden=false;
    $("join").onclick=()=>{
      $("inviteProblem").textContent="";
      $("invitation").showModal();
    };
    $("openInvite").onsubmit=event=>{
      event.preventDefault();
      const value=$("inviteValue").value.trim();
      const hash=value.slice(value.indexOf("#"));
      try {readEnvelope(hash)} catch {
        $("inviteProblem").textContent="Wklej całe zaproszenie z fragmentem #prezent= i spróbuj ponownie.";
        return;
      }
      $("invitation").close();
      location.hash=hash;
    };
  }
  if(!desktop) setupInstall();
}
