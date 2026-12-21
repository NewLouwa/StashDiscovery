const test=require("node:test"),assert=require("node:assert/strict");
const {allocate,qualified}=require("../discovery.js");
const entry=(id,score=1)=>({row:{id},score});
const pool=Array.from({length:120},(_,i)=>entry(i));
const ids=lanes=>Object.values(lanes).flat().map(c=>c.row.id);
test("four identical pools, no reuse within or across two loads with enough supply",()=>{
 const pools={mixed:pool,tags:pool,performers:pool,studios:pool};
 const a=allocate(pools),prev=Object.fromEntries(Object.entries(a).map(([k,v])=>[k,{ids:v.map(x=>x.row.id)}]));
 const b=allocate(pools,prev);
 assert.equal(new Set([...ids(a),...ids(b)]).size,96);
});
test("scarce pools share candidates without duplicates",()=>{
 const a=allocate({mixed:pool.slice(0,4),tags:pool.slice(0,2),performers:pool.slice(1,3),studios:pool.slice(1,2)});
 assert.deepEqual(Object.values(a).map(g=>g.length),[1,1,1,1]);
 assert.equal(new Set(ids(a)).size,4);
 assert.equal(ids(allocate({x:[entry(1)],y:[entry(1)],z:[]})).length,1);
});
test("weighted race honors relative scores and previous first pick",()=>{
 const x=[entry(1,1),entry(2,10)];
 assert.equal(allocate({x},{},()=>.5).x[0].row.id,2);
 assert.equal(allocate({x},{x:{ids:[2,1]}},()=>.5).x[0].row.id,1);
});
test("five-minute qualification limits historical estimates",()=>{
 assert.equal(qualified(1,299),0);assert.equal(qualified(1,300),1);
 assert.equal(qualified(3,599),1);assert.equal(qualified(0,680),0);
 assert.equal(qualified(2,null),0);assert.equal(qualified(null,300),null);
});
test("short clips qualify at 80 percent, with a strict cutoff at 300 seconds",()=>{
 assert.equal(qualified(1,95,120),0);
 assert.equal(qualified(1,96,120),1);
 assert.equal(qualified(2,192,120),2);
 assert.equal(qualified(1,239,299),0);
 assert.equal(qualified(1,239.2,299),1);
 assert.equal(qualified(1,240,300),0);
 assert.equal(qualified(1,300,300),1);
 assert.equal(qualified(1,299,3600),0);
 assert.equal(qualified(1,300,3600),1);
 for(const d of [0,null,undefined,NaN,Infinity])assert.equal(qualified(1,240,d),0);
});
