const test=require("node:test");
const assert=require("node:assert/strict");
const {rank,draw}=require("../discovery.js");
const scene=(id,play_count,...tags)=>({id,play_count,tags:tags.map(id=>({id}))});
const a=scene("a",8,1,2),b=scene("b",0,1),c=scene("c",0,3),d=scene("d",1,3),e=scene("e",0,1,2,3);
const rows=[c,b,a,d,e];
const p={likes:[],skip:[],history:true,unseen:false};
const ids=list=>list.map(x=>x.row.id);
test("play counts capped and unseen candidates still learn from played scenes",()=>{
 const list=rank(rows,{...p,unseen:true});
 assert.deepEqual(ids(list),["b","e","c"]);
 assert.ok(Math.abs(list[2].score-1/6)<1e-9);
 assert.equal(list[1].score,.5);
});
const cast=(id,n,actor,studio)=>({...scene(id,n),performers:actor?[{id:actor}]:[],studio:studio?{id:studio}:null});
const ref=cast("ref",3,1,1), actor=cast("actor",0,1,2), studio=cast("studio",0,2,1);
const sample=[ref,actor,studio];
test("weighted similarities ignore missing source categories",()=>{
 const list=rank(sample,p,ref);
 assert.deepEqual(list.map(x=>x.score),[60,40]);
 assert.equal(rank(sample,{...p,weights:{performers:1,studios:9}},ref)[0].score,90);
 assert.equal(rank([actor,cast("r",0,1)],p,cast("r",0,1))[0].score,100);
});
test("actor and studio history, explicit likes and isolation",()=>{
 const profile={...p,unseen:true};
 assert.deepEqual(ids(rank(sample,profile)),["actor","studio"]);
 const other={...profile,weights:{performers:1,studios:9}};
 assert.deepEqual(ids(rank(sample,other)),["studio","actor"]);
 for(const [k,id] of [["performers","actor"],["studios","studio"]]){
   const result=rank(sample,{...profile,history:false,performerStudios:0,studioPerformers:0,[k]:{likes:[1],skip:[]}});
   assert.equal(result[0].row.id,id);
   assert.equal(result[1].score,0);
 }
});
test("disabled categories still exclude, all zero gives no similarities",()=>{
 const off={...p,weights:{tags:0,performers:0,studios:0},performers:{skip:[1],likes:[]}};
 assert.deepEqual(ids(rank(sample,off)),["studio"]);
 assert.deepEqual(rank(sample,off,ref),[]);
 assert.deepEqual(ids(rank(sample,{...p,weights:{performers:0}},ref)),["studio"]);
});
test("one preferred tag outranks history",()=>{
 assert.equal(rank([a,b,c],{...p,likes:[3]})[0].row,c);
});
test("no history and cold start",()=>{
 assert.ok(rank(rows,{...p,history:false}).every(x=>!x.score));
 assert.equal(rank([scene("x",null,1)],p)[0].score,0);
});
test("similarity uses union and ignores profile boosts",()=>{
 const list=rank(rows,{...p,likes:[1]},a);
 assert.deepEqual(ids(list),["e","b"]);
 assert.equal(list[1].score,50);
 assert.ok(Math.abs(list[0].score-200/3)<1e-8);
});
test("excluded tag blocks multi-tag scenes in both modes",()=>{
 const profile={...p,likes:[1],skip:[2]};
 assert.deepEqual(ids(rank(rows,profile,a)),["b"]);
 assert.deepEqual(ids(rank(rows,profile)),["b","c","d"]);
});
test("random weights, exploration, repetition and empty pool",()=>{
 const list=rank([b,c],{...p,likes:[1]});
 assert.equal(draw(list,null,()=>0.8).row,b);
 assert.equal(draw(list,null,()=>0.9).row,c);
 assert.equal(draw(list,"b").row,c);
 assert.equal(draw(list.slice(0,1),"b").row,b);
 assert.equal(draw([]),undefined);
});
