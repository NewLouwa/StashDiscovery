const test=require("node:test"),assert=require("node:assert/strict");
const {indirectWeights,rank,sceneLists}=require("../discovery.js");
const p={likes:[],skip:[],history:false,mode:"mixed"};
const a={id:"a",gender:"MALE",rating100:100},s={id:"s",rating100:80},t={id:"t"};
const row=(id,performers=[],studios=[],tags=[])=>({id:String(id),performers,studios,tags,play_count:0});
const rows=[row(1,[a],[s],[t]),row(2),row(3,[],[],[t]),row(4)];
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,x+" vs "+y);
test("four paths, sample adjustment and tag frequency",()=>{
 const m=indirectWeights(rows,p);
 near(m.studios.get("s"),.8*.15/4);
 near(m.performers.get("a"),.595*.2/4);
 near(m.tags.get("t"),(.8*.25+.595*.2)/4*.5);
 near(indirectWeights(rows,{...p,studioTags:0}).tags.get("t"),.025);
 near(indirectWeights(rows,{...p,performerTags:0}).tags.get("t"),.595*.2/8);
});
test("no second hop or inference from a low rating",()=>{
 const m=indirectWeights([row(1,[a],[{id:"s"}]),row(2,[{id:"b"}],[{id:"s"}],[t])],p);
 assert.equal(m.tags.size+m.performers.size,0);
 assert.equal(indirectWeights([row(1,[{...a,rating100:20}],[s],[t]),row(2)],p).performers.size,0);
 assert.equal(indirectWeights(rows,{...p,performerRatingWeight:0,studioRatingWeight:0}).tags.size,0);
});
test("blocked scenes and ignored performers contribute nothing",()=>{
 const m=indirectWeights(rows,{...p,skip:["t"]});
 assert.equal(m.tags.size+m.performers.size+m.studios.size,0);
 const b=indirectWeights(rows,{...p,ignoreGenders:["MALE"]});
 assert.equal(b.performers.size+b.studios.size,0);
 assert.equal(indirectWeights(rows,{...p,weights:{tags:0}}).tags.size,0);
});
test("hearts and local preferences count once, equal cast split",()=>{
 const m=indirectWeights([row(1,[a,{id:"b"}],[{...s,favorite:true}])],{...p,studios:{likes:["s"],skip:[]}});
 near(m.performers.get("a"),.025);near(m.performers.get("b"),.025);
});
test("ubiquitous tags and many sources cannot swamp direct signals",()=>{
 const many=Array.from({length:100},(_,i)=>row(i,[{...a,id:String(i)}],[s],[t]));
 const m=indirectWeights(many,p);
 assert.equal(m.tags.size,0);near(m.studios.get("s"),.15);
});
test("theme and similarity use the same evidence, no unrelated similarity",()=>{
 const r=[...rows,row(5,[],[],[t,{id:"other"}])];
 assert.ok(rank(r,p,r[4]).find(x=>x.row.id==="3").score>50);
 assert.deepEqual(sceneLists(r,p,2).similar,[]);
 assert.ok(sceneLists(r,p,2).forYou.some(x=>x.id==="3"));
 assert.equal(rank(r,{...p,performerTags:0,studioTags:0}).find(x=>x.row.id==="3").score,0);
});
