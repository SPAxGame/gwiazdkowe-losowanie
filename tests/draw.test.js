import {test} from "node:test";
import assert from "node:assert/strict";
import {assign, groupData, splitNames, envelopes, readEnvelope} from "../docs/draw.js";

const example={title:"Wigilia zespołu",budget:90,names:["Iga","Łukasz","Zosia","Marek","Ada"]};

test("10 000 rund od 3 do 30 osób, zawsze jeden pełny cykl",()=>{
  for(let n=0;n<10000;n++){
    const count=3+n%28;
    const plan=assign(count);
    assert.equal(new Set(plan).size,count);
    const visited=new Set();
    let i=0;
    for(let j=0;j<count;j++){
      assert.notEqual(i,plan[i]);
      assert(!visited.has(i));
      visited.add(i);
      i=plan[i];
    }
    assert.equal(i,0);
  }
});
test("Dla pięciu osób osiągalne są wszystkie 24 cykle",()=>{
  const all=new Set();
  for(let a=0;a<4;a++) for(let b=0;b<3;b++) for(let c=0;c<2;c++) {
    const choices=[a,b,c];
    all.add(assign(5,()=>choices.shift()).join());
  }
  assert.equal(all.size,24);
});
test("Walidacja imion i budżetu",()=>{
  assert.deepEqual(splitNames("  Iga,Łukasz \n Zosia;Marek\r\nAda"),example.names);
  for(const names of [["a","b"],["Marta","marta","Ola"],["Ola","A  B","a b"],["Ż","Z\u0307","K"],["A","B","<x>"],Array.from({length:31},(_,i)=>String(i))])
    assert.throws(()=>groupData({...example,names}));
  for(const budget of [0,1.5,NaN,-70,10001,"50"]) assert.throws(()=>groupData({...example,budget}));
});
test("Osobne zaproszenia działają po odświeżeniu i obsługują polskie znaki",()=>{
  const links=envelopes(example);
  const recipients=links.map(({name,hash})=>{
    const value=readEnvelope(hash);
    assert.deepEqual(readEnvelope(hash),value);
    assert.equal(value.name,name);
    assert.notEqual(value.gift,name);
    assert.equal(value.title,example.title);
    assert.equal(value.budget,example.budget);
    return value.gift;
  });
  assert.deepEqual(recipients.sort(),[...example.names].sort());
  assert.throws(()=>readEnvelope("#prezent=uszkodzony"));
});
