const test=require("node:test");
const assert=require("node:assert/strict");
const {timeline,recapTop}=require("../discovery.js");
const day=86400000;
const a={id:"1",name:"Sky"},b={id:"2",name:"Sea"};
const rows=[
 {id:"1",dates:[5*day,4*day,day],play_count:1,tags:[a],performers:[a,b]},
 {id:"2",dates:[2*day],play_count:1,tags:[b],performers:[b]},
 {id:"3",dates:[3*day],play_count:0,tags:[b]}
];
test("compare qualifying dates, sharing performer credit",()=>{
 const t=timeline(rows);
 assert.deepEqual(t.counts,[1,1]);
 assert.equal(t.mid,3);
 assert.deepEqual(t.changes[1].find(x=>x.name==="Sea"),{name:"Sea",from:100,to:50});
 assert.deepEqual(t.changes[2],[]);
 assert.deepEqual(t.bars,[1,0,0,1]);
});
test("journal uses only returned sessions with known scenes",()=>{
 const t=timeline(rows,[["1",2,4],["2",10,2],["4",12,5]]);
 assert.deepEqual(t.counts,[4,2]);
 assert.equal(t.last,10);
 assert.equal(timeline(rows,[]),null);
 assert.equal(timeline(rows.slice(0,1)),null);
});
test("cap at three recent dates, no invented dates",()=>{
 const t=timeline([{dates:[5,4,3,2].map(n=>n*day),play_count:7},{play_count:2}]);
 assert.equal(t.first,3);assert.equal(t.bars.reduce((s,n)=>s+n,0),3);
});
test("recap ranks the same ten scores in both views",()=>{
 const top=recapTop(new Map(Array.from({length:12},(_,i)=>[i,{score:i,x:{id:String(i)}}])),0);
 assert.equal(top.length,10);assert.equal(top[0].score,11);assert.equal(top[9].score,2);
});
