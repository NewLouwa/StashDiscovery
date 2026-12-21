const test=require("node:test"),assert=require("node:assert/strict");
const {sceneLists}=require("../discovery.js");
const p={likes:["t"],skip:[],history:true};
const row=(id,tag="t",extra={})=>({id:String(id),tags:[{id:tag}],performers:[],studios:[],play_count:0,signal:0,...extra});
const rows=Array.from({length:31},(_,i)=>row(i+1));
test("separate ordered sections, limited payload and no duplicates",()=>{
 const x=sceneLists(rows,p,1);
 assert.equal(x.similar.length,12);assert.equal(x.forYou.length,12);
 const all=x.similar.concat(x.forYou);
 assert.equal(new Set(all.map(x=>x.id)).size,24);
 assert.ok(all.every(x=>x.id!=="1"&&x.score>0&&Object.keys(x).join()==="id,score"));
 assert.deepEqual(x,sceneLists(rows,p,"1"));
});
test("small overlapping sets split fairly, single result favors similarity",()=>{
 assert.deepEqual(sceneLists(rows.slice(0,3),p,"1").forYou.map(x=>x.id),["3"]);
 assert.equal(sceneLists(rows.slice(0,2),p,"1").similar.length,1);
});
test("zero signal gives no false personalized matches",()=>{
 const x=sceneLists(rows,{...p,likes:[]},"1");
 assert.equal(x.forYou.length,0);assert.equal(x.similar.length,12);
});
test("exclusions, zero-play filter, limited similarity and unrelated preferences",()=>{
 const x=sceneLists([row(1),row(2),row(3,"v"),row(4,"t",{play_count:1}),row(5,"t",{studio:{id:"blocked"},studios:[{id:"blocked"}]})],
 {...p,likes:["v"],unseen:true,studios:{likes:[],skip:["blocked"]}},1);
 assert.deepEqual(x.similar.map(x=>x.id),["2"]);assert.deepEqual(x.forYou.map(x=>x.id),["3"]);
});
test("invalid arguments and unavailable scene",()=>{
 for(const id of [null,0,"","bad",1.3,{},-1,900])assert.throws(()=>sceneLists(rows,p,id));
 for(const n of [-1,0,49,.5,"12"])assert.throws(()=>sceneLists(rows,p,1,n));
});
