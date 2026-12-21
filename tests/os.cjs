const test=require("node:test");
const assert=require("node:assert/strict");
const {oStats,oWeights,rank}=require("../discovery.js");
const t=id=>({id,name:id}),a=t("a"),b=t("b"),c=t("c");
const p={likes:[],skip:[],history:false,mode:"mixed"};
const tags=(id,tt,os=0)=>({id,tags:tt,os,play_count:0,signal:0});
const seed=tags("0",[a,b]),first=tags("1",[a]),second=tags("2",[b]),third=tags("3",[c]);
const rows=[first,second,third,tags("4",[b],4)];
const scored=(profile,reference)=>rank(rows,profile,reference).map(e=>[e.row.id,e.score]);
test("O boost is optional, independent and bounded in each mode",()=>{
 for(const mode of ["mixed","tags","classic"]){
  const profile={...p,mode};
  assert.deepEqual(scored(profile),scored({...profile,oWeight:0}));
  const full=scored({...profile,oWeight:10});
  assert.deepEqual(full[0],["2",1]);
  assert.equal(scored({...profile,oWeight:5})[0][1],.5);
  assert.equal(scored(profile)[0][1],0);
 }
});
test("similarity remains a bounded weighted overlap, unrelated scenes stay out",()=>{
 assert.equal(scored(p,seed)[0][1],50);
 const pairs=scored({...p,oWeight:10},seed);
 assert.equal(pairs[0][0],"2");
 assert.ok(Math.abs(pairs[0][1]-200/3)<1e-8);
 assert.ok(!pairs.some(([id])=>id==="3"));
 assert.equal(rank([seed,...rows],{...p,oWeight:10},first).find(x=>x.row.id==="0").score,pairs.find(([id])=>id==="1")[1]);
});
test("blocked scenes and ignored performers contribute nothing",()=>{
 const data=[{...rows[3],performers:[a,{...b,gender:"MALE"}],studios:[c]}];
 const w=oWeights(data,{...p,oWeight:6,ignoreGenders:["MALE"]});
 assert.equal(w.performers.get("a"),.6);assert.equal(w.performers.has("b"),false);
 assert.equal(w.studios.get("c"),.6);
 assert.equal(oWeights(data,{...p,oWeight:10,skip:["b"]}).studios.size,0);
});
const date=(d,h=12)=>new Date(2026,0,d,h).getTime();
const events=[{...first,oDates:[date(3),date(4),date(4),date(0)],play_count:1,os:5,performers:[a,b]}];
test("Monday boundary, undated events, local hour, year and streak",()=>{
 const x=oStats(events,0,new Date(date(5)));
 assert.deepEqual([x.total,x.active,x.current,x.best,x.record,x.lastWeek,x.thisWeek,x.undated],[5,3,2,2,2,4,0,1]);
 assert.equal(x.tops[1][0].score,2.5);
 const y=oStats(events,2026,new Date(date(6)));
 assert.deepEqual([y.total,y.qualified,y.months[0].count,y.hours[12],y.current,y.best],[3,3,3,3,0,2]);
 assert.equal(y.months[0].leaders[0],"a");
 assert.deepEqual(y.years,[2026,2025]);
});
test("missing and zero O leave the profile unchanged",()=>{
 assert.equal(oStats([]).total,0);
 assert.deepEqual(scored({...p,oWeight:0},seed),scored(p,seed));
});
test("high ratings outweigh a play, work without views, and can be disabled",()=>{
 const good={...second,id:"8",rating100:100,play_count:1}, low={...first,id:"7",rating100:10,play_count:1};
 const played={...first,id:"9",play_count:1,signal:1};
 for(const mode of ["mixed","classic","tags"]){
  const profile={...p,history:true,unseen:true,mode};
  const list=[first,second,good,low,played];
  assert.equal(rank(list,profile)[0].row.id,"2");
  assert.equal(rank(list,{...profile,ratingWeight:0})[0].row.id,"1");
  assert.equal(rank(list,profile,seed)[0].row.id,"2");
  assert.equal(rank(list,profile).length,2);
 }
});
test("metadata-free ratings apply directly but do not create similarity",()=>{
 const good={...tags("7",[]),rating100:100};
 const neutral={...tags("8",[]),rating100:50};
 const list=rank([first,good,neutral],p);
 assert.equal(list[0].row.id,"7");
 assert.deepEqual(list.slice(1).map(e=>e.score),[0,0]);
 assert.equal(rank([good,neutral],p,seed).length,0);
});
test("ratings are sensitive to profile filters and stay independent from O",()=>{
 const {ratingWeights}=require("../discovery.js");
 const row={...first,id:"8",os:2,rating100:80,performers:[a,{...b,gender:"MALE"}]};
 assert.equal(ratingWeights([row],{...p,ignoreGenders:["MALE"]}).performers.has("b"),false);
 assert.equal(ratingWeights([row],{...p,skip:["a"]}).performers.size,0);
 const profile={...p,ratingWeight:0,oWeight:10};
 assert.deepEqual(rank([first,row],profile).map(e=>[e.row.id,e.score]),[["8",1.6],["1",1]]);
 assert.deepEqual(rank([first,{...row,rating100:0}],profile).map(e=>e.score),[1.6,1]);
});

test("rating curve preserves neutral and negative signals",()=>{
 const {ratingSignal}=require("../discovery.js");
 assert.deepEqual([null,0,20,40,50,55,60,80,100].map(rating100=>ratingSignal({rating100})),[0,-1,-.6,-.2,0,.35,.7,.85,1]);
});
test("log O weighting follows aggregation and preserves raw totals",()=>{
 const data=[tags("a",[a],1),tags("b",[b],1),tags("c",[b],2),tags("d",[c],15)];
 const w=oWeights(data,{...p,oWeight:6}).tags;
 assert.deepEqual([...w.values()],[.15,.3,.6]);
 assert.equal(oStats(data).total,19);
});
