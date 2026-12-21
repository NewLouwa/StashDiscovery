const {mixedList,rank,topWeights}=require("../discovery.js");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const row=(id,tag,actor,signal=0)=>({id,signal,play_count:signal,performers:[{id:actor,gender:"MALE"}],tags:[{id:tag}]});
const rows=[row(1,1,2,1),row(2,2,2),row(3,1,3),row(4,1,2),row(5,9,9)];
const p={history:true,skip:[],likes:[]};
test("global mixed shelf ignores category ranking selector and prioritizes unseen matches",()=>{
 for(const mode of ["classic","tags","mixed"]){
   const profile={...p,mode};
   const list=mixedList(rows,profile,topWeights(rows,profile),rank(rows,profile));
   assert.deepEqual(list.map(x=>x.row.id),[4,3,2,1]);
 }
});
test("mixed shelf respects profile filters, weights and empty history",()=>{
 const ids=options=>mixedList(rows,{...p,...options}).map(x=>x.row.id);
 assert.deepEqual(ids({unseen:true,weights:{performers:10,tags:1}}),[4,2,3]);
 assert.deepEqual(ids({ignoreGenders:["MALE"],unseen:true}),[3,4]);
 assert.deepEqual(ids({skip:[1]}),[2,5]);
 assert.deepEqual(ids({history:false}),[2,3,4,5,1]);
 assert.deepEqual(ids({skip:[1,2,9]}),[]);
});
