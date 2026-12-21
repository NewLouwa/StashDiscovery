const test=require("node:test"),assert=require("node:assert/strict");
const {migrateProfile,rank,mixedList,sceneLists,tagCombinations,clearCombinationCache,topWeights}=require("../discovery.js");
const p=migrateProfile({likes:["a"],skip:[],history:false,unseen:false,mode:"mixed"});
const clip=(id,extra={})=>({id:String(id),tags:[{id:"a"},{id:"b"}],play_count:0,...extra});
test("legacy profiles default to strict independently of learning",()=>{
 for(const unseen of [false,true,undefined])assert.equal(migrateProfile({unseen}).strictUnplayed,true);
 assert.equal(migrateProfile({...p,strictUnplayed:false}).strictUnplayed,false);
 const rows=[clip(1,{play_count:1}),clip(2,{play_duration:.1}),clip(3,{resume_time:.1}),
  clip(4,{play_history:["2025-01-01"]}),clip(5,{last_played_at:"2025-01-01"}),clip(6,{started:true}),clip(7,{play_count:null}),clip(8)];
 assert.deepEqual(rank(rows,p).map(x=>x.row.id),["8"]);
 assert.equal(rank(rows,{...p,strictUnplayed:false}).length,8);
 assert.equal(mixedList(rows,p,topWeights(rows,p)).length,1);
 const r=sceneLists(rows,p,"1",12);
 assert.deepEqual([...r.similar,...r.forYou].map(x=>x.id),["8"]);
 rows.pop();
 assert.equal(rank(rows,p).length,0);
 const empty=sceneLists(rows,p,"1",12);
 assert.equal(empty.similar.length+empty.forYou.length,0);
});
test("a started scene teaches preferences without entering the results",()=>{
 const profile={...p,history:true,likes:[]};
 const rows=[clip(1,{started:true,signal:2,play_count:2}),clip(2)];
 assert.ok(topWeights(rows,profile).tags.get("a")>0);
 assert.deepEqual(rank(rows,profile).map(x=>x.row.id),["2"]);
});
test("one model survives rematerialization and invalidates on effective changes",()=>{
 const rows=[clip(1,{rating100:90}),clip(2,{rating100:90}),clip(3,{tags:[]})];
 const model=tagCombinations(rows,p);
 assert.ok(model.list.length);
 tagCombinations([],p);
 assert.equal(model,tagCombinations(structuredClone(rows),p));
 rows[1].rating100=10;
 assert.equal(tagCombinations(rows,p).list.length,0);
 rows[1].rating100=90;
 const next=tagCombinations(rows,p);
 assert.notEqual(next,tagCombinations(rows,{...p,comboWeight:8}));
 rows[0].tags.pop();
 assert.equal(tagCombinations(rows,p).list.length,0);
 rows[0]=clip(1,{rating100:90});
 const again=tagCombinations(rows,p);
 clearCombinationCache();
 assert.notEqual(again,tagCombinations(rows,p));
});
