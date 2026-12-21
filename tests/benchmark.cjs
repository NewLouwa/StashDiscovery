// Synthetic ranking only. Run with node --expose-gc tests/benchmark.cjs
const {rank}=require("../discovery.js");
const assert=require("node:assert/strict");
const pool=n=>Array.from({length:n},(_,i)=>({id:String(i),name:"Name "+i}));
const tags=pool(2000),people=pool(10000),studios=pool(500);
const rows=Array.from({length:100000},(_,i)=>({
  id:String(i+1),title:"Clip "+i,play_count:i%4===0?2:0,
  tags:Array.from({length:8},(_,n)=>tags[(i*31+n*97+i%17*n)%2000]),
  performers:[people[i%10000],people[(i+517)%10000]],studios:[studios[i%500]]
}));
const p={likes:["1","2"],skip:[],history:true,performers:{likes:["5"],skip:[]},studios:{likes:["7"],skip:[]}};
console.log(process.version,process.platform,process.arch,rows.length);
for(const seed of [null,rows[0]]){
  const ms=[];
  let count;
  for(let i=0;i<11;i++){
    global.gc?.();
    const start=performance.now();
    const list=rank(rows,p,seed);
    if(i) ms.push(+(performance.now()-start).toFixed(1));
    count=list.length;
    assert.ok(count && list.every((x,i)=>!i||x.score<=list[i-1].score));
    assert.ok(seed?!list.some(x=>x.row===seed):count===rows.length);
  }
  ms.sort((a,b)=>a-b);
  console.log(seed?"Similar":"For you",{count,ms,median:(ms[4]+ms[5])/2});
}
