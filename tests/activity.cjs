const {test}=require("node:test");
const assert=require("node:assert/strict");
const {signalFor,coverage,rank}=require("../discovery.js");
const now=Date.UTC(2026,10,1);
const ago=days=>now-86400000*days;
const row={duration:100,play_duration:80,play_count:1,dates:[now]};
test("time and percentage thresholds",()=>{
  for(const [time,score] of [[2,0],[5,.1],[20,.4],[50,.8],[80,1],[150,1]])
    assert.equal(signalFor({...row,play_duration:time},now),score);
  assert.equal(coverage({...row,play_duration:150}),1);
  assert.equal(coverage({...row,play_count:2,play_duration:14,duration:24}),14/48);
});
test("each counted date has an independent age",()=>{
  for(const [days,score] of [[0,1],[7,.85],[30,.65],[90,.45],[180,.25]])
    assert.equal(signalFor({...row,dates:[ago(days)]},now),score);
  assert.equal(signalFor({...row,play_duration:400,play_count:4,dates:[now,ago(30),ago(180),ago(200)]},now),1.9);
});
test("missing metadata and partial activity",()=>{
  assert.equal(signalFor({...row,play_duration:0},now),1);
  assert.equal(signalFor({...row,duration:0},now),1);
  assert.equal(signalFor({...row,play_count:0,dates:[]},now),1);
  assert.equal(signalFor({play_count:0},now),0);
});
test("unplayed recommendations reflect stronger and newer signals",()=>{
 const rows=[1,2,3].map(id=>({id,play_count:0,tags:[{id}]}));
 const source=rows.map(x=>({...x,...row,id:x.id+3,dates:[Date.now()]}));
 source[0].dates=[ago(9999)];
 source[1].play_duration=5;
 const profile={history:true,unseen:true,likes:[],skip:[]};
 const list=rank([...rows,...source],profile);
 assert.deepEqual(list.map(x=>x.row.id),[3,1,2]);
 assert.ok(rank([...rows,...source],{...profile,history:false}).every(x=>x.score===0));
});
