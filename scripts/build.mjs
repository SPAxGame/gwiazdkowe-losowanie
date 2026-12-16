import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync,mkdirSync,existsSync,mkdtempSync,createWriteStream,cpSync,readdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {pipeline} from "node:stream/promises";
import {unzipSync} from "fflate";
import png2icons from "png2icons";
import yazl from "yazl";

const version = JSON.parse(readFileSync("package.json","utf8")).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error("Podaj wersję w formacie 1.0.0");
const site = process.env.APP_URL ?? "https://spaxgame.github.io/gwiazdkowe-losowanie/";
if(site && !/^https:\/\/[a-zA-Z0-9.-]+\/(?:[a-zA-Z0-9._-]+\/)*$/.test(site)) {
  throw Error("APP_URL wymaga pełnego publicznego adresu HTTPS zakończonego ukośnikiem.");
}
const engine="6.11.0";
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const expected="6f79cd5ade98a2c8bf0aefcf6f598d33ef8b7a3687fcabbe862f07ccec34c39e";
mkdirSync(".wrangler",{recursive:true});
mkdirSync("dist",{recursive:true});
const archive=".wrangler/neu-"+engine+".zip";
let input;
if(existsSync(archive)) input=readFileSync(archive);
else {
  const res=await fetch("https://github.com/neutralinojs/neutralinojs/releases/download/v"+engine+"/neutralinojs-v"+engine+".zip");
  if (!res.ok) throw Error("Neutralino HTTP "+res.status);
  input=Buffer.from(await res.arrayBuffer());
}
if(hash(input)!==expected) throw Error("Nieprawidłowa suma kontrolna Neutralino.");
writeFileSync(archive,input);
const work=mkdtempSync(".wrangler/desktop-");
const binaries=unzipSync(input);
mkdirSync(join(work,"bin"));
for (const name of ["neutralino-win_x64.exe","neutralino-mac_universal"]) {
  writeFileSync(join(work,"bin",name),binaries[name],{mode:0o755});
}
const target=join(work,"resources");
mkdirSync(target);
// Explicit list keeps unrelated files, local data and development tools out of releases.
for (const name of ["app.js","draw.js","install.js","flight.js","wheel.js","style.css","assets"]) {
  cpSync("docs/"+name,join(target,name),{recursive:true});
}
const html=readFileSync("docs/index.html","utf8").replace('<html lang="pl">',
  '<html lang="pl" data-desktop data-site="'+site+'">').replace(/<link rel="manifest"[^>]+>/,"");
if (!html.includes("data-desktop")) throw Error("Nie udało się przygotować wersji komputerowej.");
writeFileSync(join(target,"index.html"),html);
const config={
  applicationId:"pl.gwiazdka.losowanie",version,applicationName:"Gwiazdkowe losowanie",
  description:"Świąteczne losowanie prezentów",
  defaultMode:"window",port:0,url:"/",documentRoot:"/resources/",
  enableServer:true,enableNativeAPI:false,enableExtensions:false,exportAuthInfo:false,
  dataLocation:"system",logging:{enabled:false,writeToLogFile:false},
  modes:{window:{title:"Gwiazdkowe losowanie",width:1150,height:850,minWidth:360,minHeight:520,
    center:true,icon:"/resources/assets/icon-512.png",exitProcessOnClose:true,
    enableInspector:false,useSavedState:false}},
  cli:{binaryName:"Gwiazdka",resourcesPath:"/resources/",extensionsPath:"/extensions/",binaryVersion:engine}
};
writeFileSync(join(work,"neutralino.config.json"),JSON.stringify(config,null,2));
execFileSync(process.execPath,[resolve("node_modules/@neutralinojs/neu/bin/neu.js"),"build"],{cwd:work,stdio:"inherit"});
const folder=join(work,"dist","Gwiazdka");
const icon=png2icons.createICNS(readFileSync("docs/assets/icon-512.png"),png2icons.HERMITE,0);
if(!icon) throw Error("Nie udało się utworzyć ikony.");
const common="\nWpisz od 3 do 30 imion. Zapisz zaproszenia przed zamknięciem okna. Każdej osobie wyślij prywatnie tylko jej zaproszenie. Każdy, kto je ma, może odczytać wynik.\n"+
  (site?"Uczestnik może otworzyć swój link także w przeglądarce.\n"+site+"\n":"Wklej kod w aplikacji przez „Mam zaproszenie”.\n");
const plist='<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict>'+
  Object.entries({
    CFBundleExecutable:"Gwiazdka",CFBundleName:"Gwiazdkowe losowanie",
    CFBundleDisplayName:"Gwiazdkowe losowanie",CFBundlePackageType:"APPL",
    CFBundleIdentifier:config.applicationId,CFBundleDevelopmentRegion:"pl",
    CFBundleVersion:version,CFBundleShortVersionString:version,CFBundleIconFile:"Gwiazdka.icns"
  }).map(([key,value])=>"<key>"+key+"</key><string>"+value+"</string>").join("\n")+
  "<key>NSHighResolutionCapable</key><true/></dict></plist>";
const sums=[];
async function pack(os,build) {
  const zip=new yazl.ZipFile();
  const filename="Gwiazdka-"+os+".zip";
  zip.addFile("LICENSE-neutralino.txt","Licencje/Neutralino.txt");
  for (const license of readdirSync("docs/assets").filter(name=>name.endsWith(".txt"))) {
    zip.addFile("docs/assets/"+license,"Licencje/"+license);
  }
  build(zip);
  const complete=pipeline(zip.outputStream,createWriteStream("dist/"+filename));
  zip.end();
  await complete;
  sums.push(hash(readFileSync("dist/"+filename))+"  "+filename);
}
await pack("Windows-x64",zip=>{
  zip.addFile(join(folder,"Gwiazdka-win_x64.exe"),"Gwiazdka.exe");
  zip.addFile(join(folder,"resources.neu"),"resources.neu");
  zip.addBuffer(Buffer.from("Rozpakuj cały folder. Otwórz Gwiazdka.exe. Zostaw plik resources.neu obok aplikacji.\n"+common),"Start.txt");
});
await pack("macOS",zip=>{
  const dir="Gwiazdkowe losowanie.app/Contents/";
  zip.addFile(join(folder,"Gwiazdka-mac_universal"),dir+"MacOS/Gwiazdka",{mode:0o100755});
  zip.addFile(join(folder,"resources.neu"),dir+"MacOS/resources.neu");
  zip.addBuffer(icon,dir+"Resources/Gwiazdka.icns");
  zip.addBuffer(Buffer.from(plist),dir+"Info.plist");
  zip.addBuffer(Buffer.from("Przenieś aplikację do Programów. W razie blokady przez system skorzystaj z wersji w Safari.\n"+common),"Start.txt");
});
writeFileSync("dist/SHA256SUMS.txt",sums.join("\n")+"\n");
console.log(sums.join("\n"));
