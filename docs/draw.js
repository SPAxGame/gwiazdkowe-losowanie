// Shared by the browser and the optional Worker. No group data in this file.
export const MAX_PEOPLE = 30;

export function splitNames(input) {
  return input.split(/[\n,;]+/u).map(name=>name.trim()).filter(Boolean);
}

function clean(value, max) {
  if (typeof value !== "string" || /[\p{C}<>]/u.test(value)) return "";
  const text = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  return text.length <= max ? text : "";
}

function validate(input, minimum) {
  const title = clean(input?.title, 48);
  if (!title) throw Error("Podaj nazwę losowania do 48 znaków.");
  const budget = input.budget;
  if (!Number.isInteger(budget) || budget < 1 || budget > 10000)
    throw Error("Wpisz pełną kwotę od 1 do 10 000 zł.");
  if (!Array.isArray(input.names) || input.names.length < minimum || input.names.length > MAX_PEOPLE)
    throw Error("Wpisz od 3 do 30 imion. Możesz też użyć pseudonimów.");
  const seen = new Set();
  const names = input.names.map(value=>{
    const name = clean(value, 24);
    if (!name || !/[\p{L}\p{N}]/u.test(name) || /[,;]/.test(name))
      throw Error("Każde imię musi zawierać literę lub cyfrę i mieć do 24 znaków.");
    const key = name.toLocaleLowerCase("pl-PL");
    if (seen.has(key)) throw Error("Imię „"+name+"” się powtarza. Dodaj inicjał lub pseudonim.");
    seen.add(key);
    return name;
  });
  return { title, budget, names };
}

export function groupData(input) {
  return validate(input, 3);
}

function uniform(n) {
  const b = new Uint8Array(1);
  do { crypto.getRandomValues(b); } while (b[0] >= 256 - 256 % n);
  return b[0] % n;
}

// Each participant gives to the next person around one shuffled circle.
export function assign(count, pick=uniform) {
  if (!Number.isInteger(count) || count < 3 || count > MAX_PEOPLE) throw RangeError();
  const order = Array.from({length:count}, (_,i)=>i);
  for (let i=count-1; i>1; i--) {
    const j = 1+pick(i);
    [order[i],order[j]] = [order[j],order[i]];
  }
  const results = [];
  order.forEach((giver,i)=>{results[giver]=order[(i+1)%count]});
  return results;
}

export function encode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}

// On static hosting each invitation is a sealed envelope in a URL fragment.
// Anyone with the URL can open it. It is not authentication or encryption.
export function envelopes(group) {
  const {title,budget,names}=groupData(group);
  const plan=assign(names.length);
  return names.map((name,i)=>{
    const message = JSON.stringify([title,budget,name,names[plan[i]]]);
    return {name, hash:"#prezent="+encode(new TextEncoder().encode(message))};
  });
}

export function readEnvelope(hash) {
  const value = /^#prezent=([\w-]{1,1200})$/.exec(hash)?.[1];
  if (!value) throw Error();
  const raw = atob(value.replaceAll("-","+").replaceAll("_","/"));
  const json = new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0)));
  const contents=JSON.parse(json);
  if (!Array.isArray(contents) || contents.length!==4) throw Error();
  const [title,budget,name,gift] = contents;
  const info = validate({title,budget,names:[name,gift]}, 2);
  return {title:info.title,budget:info.budget,name:info.names[0],gift:info.names[1]};
}
