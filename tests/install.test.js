import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {runInNewContext} from "node:vm";

test("Manifest wskazuje na istniejące ikony w prawidłowych rozmiarach",()=>{
  const manifest=JSON.parse(readFileSync("docs/manifest.webmanifest","utf8"));
  assert.equal(manifest.start_url,"./");
  assert.equal(manifest.display,"standalone");
  for(const image of manifest.icons){
    const data=readFileSync("docs/"+image.src);
    assert.equal(data.toString("ascii",1,4),"PNG");
    assert.equal(data.readUInt32BE(16)+"x"+data.readUInt32BE(20),image.sizes);
  }
});

test("Tryb offline obejmuje pliki aplikacji i omija żądania API",async()=>{
  const scope="https://example.org/losowanie/";
  const handlers={};
  let urls=[];
  const cache={addAll:async requests=>{urls=requests.map(r=>r.url)},match:async url=>url};
  runInNewContext(readFileSync("docs/sw.js","utf8"),{
    URL,Request,self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn},
    caches:{open:async()=>cache}
  });
  let ready;
  handlers.install({waitUntil:promise=>ready=promise});
  await ready;
  for(const url of urls){
    assert.ok(url.startsWith(scope));
    assert.ok(existsSync("docs/"+(url.slice(scope.length)||"index.html")));
  }
  const requestCached=async (url,method="GET")=>{
    let response;
    handlers.fetch({request:{url,method},respondWith:promise=>response=promise});
    return response;
  };
  assert.equal(await requestCached(scope+"#prezent=abc"),scope);
  assert.equal(await requestCached(scope+"index.html"),scope);
  assert.equal(await requestCached(scope+"api/draw","POST"),undefined);
  assert.equal(await requestCached(scope+"api/session"),undefined);
  assert.equal(await requestCached(scope+"?private=1"),undefined);
  assert.equal(await requestCached("https://example.org/inna/"),undefined);
  for(const asset of ["app.js","draw.js","wheel.js","flight.js","install.js","style.css","manifest.webmanifest"]){
    assert.ok(urls.includes(scope+asset));
  }
});
