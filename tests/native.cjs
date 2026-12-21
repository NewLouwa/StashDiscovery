const test=require("node:test");
const assert=require("node:assert/strict");
const {rank,sceneLists,nativePoints}=require("../discovery.js");
const p={likes:[],skip:[],history:false,mode:"mixed",weights:{tags:5,performers:5,studios:5}};
const row=(id,info={})=>({id:String(id),play_count:0,tags:[],performers:[],studios:[],...info});
const heart={id:"a",favorite:true},high={id:"b",rating100:100},low={id:"c",rating100:20};
const score=(r,profile=p)=>rank([r],profile)[0]?.score;
test("one Stash heart per category and no duplicate local preference",()=>{
 const r=row(1,{tags:[heart]});
 assert.equal(score(r),1);
 assert.equal(score(r,{...p,favoriteWeight:0}),0);
 assert.equal(score(r,{...p,likes:["a"]}),4);
 assert.equal(nativePoints(heart,"tags",{...p,likes:["a"]}),0);
 assert.equal(score(row(2,{tags:[heart,{id:"z",favorite:true}]})),1);
});
test("studio and performer ratings use distinct levels and preserve neutral",()=>{
 assert.equal(score(row(1,{performers:[high]})),.8);
 assert.equal(score(row(1,{studios:[high]})),.7);
 assert.equal(score(row(1,{studios:[high]}),{...p,mode:"tags"}),0);
 assert.equal(score(row(1,{studios:[high]}),{...p,studioRatingWeight:0}),0);
 assert.equal(score(row(1,{performers:[{...high,rating100:50}]})),0);
 assert.equal(score(row(1,{performers:[high]}),{...p,performerRatingWeight:0}),0);
 assert.equal(nativePoints(low,"studios",p),-.42);
});
test("only rated and eligible cast members share the budget",()=>{
 const r=row(1,{performers:[high,{...low,gender:"MALE"},{id:"x"}]});
 assert.ok(Math.abs(score(r)-.16)<1e-10);
 assert.equal(score(r,{...p,ignoreGenders:["MALE"]}),.8);
});
test("skips, gender exclusions and category switches remain authoritative",()=>{
 const r=row(1,{performers:[{...heart,gender:"MALE"}],studios:[high]});
 assert.equal(score(r,{...p,studios:{likes:[],skip:["b"]}}),undefined);
 assert.equal(score(r,{...p,weights:{studios:0},ignoreGenders:["MALE"]}),0);
 assert.equal(score(r,{...p,unseen:true,performerStudios:0,studioPerformers:0}),1.7);
 assert.ok(Math.abs(score(r,{...p,unseen:true})-1.7725)<1e-10);
 assert.equal(score({...r,play_count:1},{...p,unseen:true}),undefined);
});
test("native feedback changes weighted similarity without inventing matches",()=>{
 const seed=row(1,{performers:[high,low]}),good=row(2,{performers:[high]}),bad=row(3,{performers:[low]});
 const result=rank([bad,good,seed,row(4,{tags:[heart]})],p,seed);
 assert.deepEqual(result.map(x=>x.row.id),["2","3"]);
 assert.ok(result[0].score>50&&result[1].score<50);
 assert.equal(rank([good],{...p,performerRatingWeight:0},seed)[0].score,50);
});
test("theme API receives distinct matches with no raw preference data",()=>{
 const result=sceneLists([row(1,{tags:[heart]}),row(2,{tags:[heart]}),row(3,{studios:[high]})],p,1);
 assert.deepEqual(result.similar,[{id:"2",score:100}]);
 assert.deepEqual(result.forYou,[{id:"3",score:.7}]);
});
