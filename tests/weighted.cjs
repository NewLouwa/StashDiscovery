const test=require("node:test"),assert=require("node:assert/strict");
const {topWeights,rank}=require("../discovery.js");
const p={likes:[],skip:[],history:true,mode:"mixed",unseen:true};
const a={id:"a",gender:"MALE"},b={id:"b",gender:"FEMALE"},c={id:"c"};
const sample=(id,signal,performers=[],tags=[])=>({id,signal,play_count:signal?1:0,performers,tags:tags.map(id=>({id}))});
const rows=[sample(1,2,[a,b],[1]),sample(2,1,[b],[2]),sample(3,0,[a],[1]),sample(4,0,[b],[1]),sample(5,0,[a,b],[1])];
test("all eligible entries normalized after exclusions",()=>{
 const items=Array.from({length:14},(_,i)=>sample(i,i+1,[{id:i}],[i]));
 const model=topWeights(items,{...p,skip:[13]});
 assert.equal(model.tags.size,13);assert.equal(model.performers.size,13);
 assert.equal(model.tags.get(12),.5);assert.equal(model.tags.get(0),.5/13);
 assert.ok(rank([...items,sample(22,0,[],[0])],{...p,skip:[13]})[0].score>0);
});
test("split multi-performer views and combine matches",()=>{
 assert.equal(topWeights(rows,p).performers.get("a"),.25);
 assert.deepEqual(rank(rows,p).map(x=>x.row.id),[4,5,3]);
 assert.deepEqual(rank(rows,{...p,mode:"tags"}).map(x=>x.row.id),[3,4,5]);
});
test("gender omission changes points not visibility",()=>{
 const profile={...p,ignoreGenders:["MALE"],performers:{likes:["a"],skip:[]}};
 assert.deepEqual([...topWeights(rows,profile).performers],[["b",.5]]);
 const scores=rank(rows,profile);
 assert.equal(scores.length,3);assert.equal(scores[0].score,scores[1].score);
 assert.equal(scores.at(-1).score,.5);
 assert.equal(topWeights([sample(6,1,[c])],profile).performers.get("c"),.5);
 assert.equal(topWeights([sample(6,1,[c])],{...profile,ignoreGenders:["UNKNOWN"]}).performers.size,0);
 assert.equal(rank(rows,{...profile,performers:{likes:[],skip:["a"]}}).length,1);
});
test("zero history, zero weights and similarity",()=>{
 assert.ok(rank(rows,{...p,history:false}).every(x=>x.score===0));
 assert.ok(rank(rows,{...p,weights:{tags:0,performers:0}}).every(x=>x.score===0));
 const s=rank(rows,{...p,ignoreGenders:["MALE"]},rows[0]);
 assert.equal(s[0].score,100);assert.equal(s[1].score,100);assert.ok(s[2].score<100);
});

test("equal ceilings across all categories, including studios",()=>{
 const {ratingWeights,oWeights}=require("../discovery.js");
 const profile={...p,ratingWeight:9,oWeight:6,viewWeight:5};
 const data=[{tags:[a],performers:[a],studio:a,signal:3,rating100:100,os:8}];
 for(const k of ["tags","performers","studios"]){
  assert.equal(topWeights(data,profile)[k].get("a"),.5);
  assert.equal(ratingWeights(data,profile)[k].get("a"),.9);
  assert.equal(oWeights(data,profile)[k].get("a"),.6);
  assert.equal(topWeights(data,{...profile,viewWeight:0})[k].size,0);
  assert.equal(topWeights(data,{...profile,viewWeight:7})[k].get("a"),.7);
  assert.equal(ratingWeights([{...data[0],rating100:10}],profile)[k].get("a"),-.9);
 }
});
