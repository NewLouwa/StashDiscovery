const test=require("node:test"),assert=require("node:assert/strict");
const {topWeights,rank}=require("../discovery.js");
const p={likes:[],skip:[],history:true,mode:"mixed",unseen:true};
const a={id:"a",gender:"MALE"},b={id:"b",gender:"FEMALE"},c={id:"c"};
const sample=(id,signal,performers=[],tags=[])=>({id,signal,play_count:signal?1:0,performers,tags:tags.map(id=>({id}))});
const rows=[sample(1,2,[a,b],[1]),sample(2,1,[b],[2]),sample(3,0,[a],[1]),sample(4,0,[b],[1]),sample(5,0,[a,b],[1])];
test("top ten normalized after exclusions",()=>{
 const items=Array.from({length:14},(_,i)=>sample(i,i+1,[{id:i}],[i]));
 const model=topWeights(items,{...p,skip:[13]});
 assert.equal(model.tags.size,10);assert.equal(model.performers.size,10);
 assert.deepEqual([...model.tags.keys()],[12,11,10,9,8,7,6,5,4,3]);
 assert.ok(Math.abs([...model.tags.values()].reduce((x,y)=>x+y,0)-1)<1e-9);
});
test("split multi-performer views and combine matches",()=>{
 assert.equal(topWeights(rows,p).performers.get("a"),1/3);
 assert.deepEqual(rank(rows,p).map(x=>x.row.id),[5,4,3]);
 assert.deepEqual(rank(rows,{...p,mode:"tags"}).map(x=>x.row.id),[3,4,5]);
});
test("gender omission changes points not visibility",()=>{
 const profile={...p,ignoreGenders:["MALE"],performers:{likes:["a"],skip:[]}};
 assert.deepEqual([...topWeights(rows,profile).performers],[["b",1]]);
 const scores=rank(rows,profile);
 assert.equal(scores.length,3);assert.equal(scores[0].score,scores[1].score);
 assert.equal(scores.at(-1).score,2/3);
 assert.equal(topWeights([sample(6,1,[c])],profile).performers.get("c"),1);
 assert.equal(topWeights([sample(6,1,[c])],{...profile,ignoreGenders:["UNKNOWN"]}).performers.size,0);
 assert.equal(rank(rows,{...profile,performers:{likes:[],skip:["a"]}}).length,1);
});
test("zero history, zero weights and similarity",()=>{
 assert.ok(rank(rows,{...p,history:false}).every(x=>x.score===0));
 assert.ok(rank(rows,{...p,weights:{tags:0,performers:0}}).every(x=>x.score===0));
 const s=rank(rows,{...p,ignoreGenders:["MALE"]},rows[0]);
 assert.equal(s[0].score,100);assert.equal(s[1].score,100);assert.ok(s[2].score<100);
});
