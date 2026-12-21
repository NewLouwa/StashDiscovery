const test=require("node:test"),assert=require("node:assert/strict");
const {tagCombinations,rank,indirectWeights,sceneLists}=require("../discovery.js");
const p={history:true,likes:[],skip:[],mode:"mixed",ratingWeight:9,oWeight:6};
const clip=(id,tags,extra={})=>({id:String(id),tags:[...tags].map(id=>({id})),signal:0,play_count:0,...extra});
const rows=[clip(1,"abc",{rating100:100}),clip(2,"bac",{signal:1}),clip(3,"cab",{os:5}),clip(4,"abc"),clip(5,"a"),clip(6,"d")];
test("pairs and triples need distinct positive scenes, independent of order",()=>{
 const m=tagCombinations(rows,p);
 assert.equal(m.list.length,4);
 assert.equal(m.best(rows[3].tags).ids.length,3);
 assert.equal(m.best(rows[4].tags),null);
 assert.equal(tagCombinations([...rows.slice(0,2),rows[0],rows[5]],p).list.length,3);
 assert.equal(tagCombinations([rows[0],rows[0],rows[5]],p).list.length,0);
});
test("turning signals off, excluded scenes and low ratings",()=>{
 assert.equal(tagCombinations(rows,{...p,history:false,oWeight:0}).list.length,0);
 assert.equal(tagCombinations(rows,{...p,weights:{tags:0}}).list.length,0);
 assert.equal(tagCombinations(rows,{...p,skip:["a"]}).list.length,0);
 const neg=clip(7,"abc",{rating100:0,os:200,signal:3});
 assert.ok(tagCombinations([...rows,neg],p).list[0].score<tagCombinations(rows,p).list[0].score);
});
test("only one best match and no partial bonus",()=>{
 const off=rank(rows,{...p,comboWeight:0}),on=rank(rows,p);
 const score=(list,id)=>list.find(e=>e.row.id===id).score;
 assert.ok(Math.abs(score(on,"4")-score(off,"4")-tagCombinations(rows,p).list[0].score)<1e-8);
 assert.equal(score(on,"5"),score(off,"5"));
 assert.equal(sceneLists(rows,p,"6").similar.length,0);
 assert.ok(rank(rows,p,rows[0]).every(x=>x.score<=100.00001));
});
test("adaptive curve raises infrequent associations, preserves caps and opt out",()=>{
 const data=Array.from({length:20},(_,i)=>clip(i,"a",{performers:[{id:"p",favorite:true}],studios:[{id:i?"usual":"rare"}]}));
 const old=indirectWeights(data,{...p,adaptiveLinks:false}),next=indirectWeights(data,p);
 assert.ok(Math.abs(old.studios.get("rare")-.15/23)<1e-10);
 assert.ok(next.studios.get("rare")>old.studios.get("rare"));
 assert.ok(next.studios.get("usual")<.15);
 assert.equal(next.tags.size,0);
});
