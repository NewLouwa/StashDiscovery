(() => {
  "use strict";
  const kinds=["tags","performers","studios"];
  const defaults={tags:5,performers:3,studios:2};
  const empty=[];
  const items=(row,k)=>row?.[k] || (k==="studios" && row?.studio?[row.studio]:empty);
  const prefs=(p,k)=>k==="tags"?p:p[k]||{likes:[],skip:[]};
  const weight=(p,k)=>p.weights?.[k]??defaults[k];

  function threshold(duration){
    return duration>0 && duration<300 ? duration*4/5 : 300;
  }
  function playerThreshold(tracker){
    const duration=tracker.player?.duration?.();
    return threshold(duration>0?duration:tracker.lastDuration);
  }
  function qualified(count,seconds,duration){
    if(count==null)return null;
    return Math.min(count,Math.floor(Math.max(0,seconds||0)/threshold(duration)));
  }
  function gateActivity(tracker){
    if(!tracker||typeof tracker.sendActivity!=="function"||
       typeof tracker.totalPlayDuration!=="number"||tracker.sdFiveMinutes)return;
    const original=tracker.sendActivity;
    tracker.sendActivity=function(...args){
      // Keep Stash's elapsed time, pause, reset and single-increment logic.
      const percent=this.minimumPlayPercent;
      this.minimumPlayPercent=this.totalPlayDuration>=playerThreshold(this)?0:Infinity;
      try{return original.apply(this,args)}
      finally{this.minimumPlayPercent=percent;if(typeof document!=="undefined")flushSession(this)}
    };
    // The native tracker normally flushes every ten seconds or on pause.
    const tick=tracker.intervalHandler;
    if(typeof tick==="function")tracker.intervalHandler=function(...args){
      const result=tick.apply(this,args);
      if(this.enabled&&!this.playCountIncremented&&this.totalPlayDuration>=playerThreshold(this))
        this.sendActivity();
      return result;
    };
    const reset=tracker.reset;
    if(typeof reset==="function")tracker.reset=function(...args){
      const result=reset.apply(this,args);
      sessions.delete(this);
      return result;
    };
    tracker.sdFiveMinutes=true;
  }
  function coverage(row){
    if(!(row.duration>0) || !(row.play_duration>0))return null;
    return Math.min(1,row.play_duration/(row.duration*Math.max(1,row.play_count||0)));
  }
  function signalFor(row,now=Date.now()){
    const ratio=coverage(row);
    const plays=Math.min(3,row.play_count||0);
    if(ratio===null && !plays)return 0;
    const strength=ratio===null?1:ratio<.05?0:ratio<.2?.1:ratio<.5?.4:ratio<.8?.8:1;
    let sum=0;
    for(let i=0;i<Math.max(1,plays);i++){
      const date=row.dates?.[i];
      const days=date?(now-date)/86400000:0;
      sum+=days<7?1:days<30?.85:days<90?.65:days<180?.45:.25;
    }
    return strength*sum;
  }

  const allowed=(p,x)=>!p.ignoreGenders?.includes(x.gender||"UNKNOWN");
  const viewLevel=p=>p.history?Math.max(0,Math.min(10,Number(p.viewWeight??5)||0))/10:0;
  function normalize(groups,level,curve=v=>v){
    for(const k of kinds){
      const values=groups[k];
      let peak=0;
      for(const [id,raw] of values){
        const value=curve(raw);
        if(!value){values.delete(id);continue}
        values.set(id,value);
        peak=Math.max(peak,Math.abs(value));
      }
      for(const [id,v] of values)values.set(id,level*(v/peak));
    }
    return groups;
  }
  function topWeights(rows,p,now=Date.now()){
    const totals=Object.fromEntries(kinds.map(k=>[k,new Map()]));
    if(!viewLevel(p))return totals;
    const blocks=kinds.map(k=>new Set(prefs(p,k).skip));
    for(const row of rows){
      const points=row.signal??signalFor(row,now);
      if(!points||kinds.some((k,i)=>items(row,k).some(x=>blocks[i].has(x.id))))continue;
      for(const k of kinds){
        if(!weight(p,k))continue;
        const ids=new Set(items(row,k).filter(x=>k!=="performers"||allowed(p,x)).map(x=>x.id));
        for(const id of ids)totals[k].set(id,(totals[k].get(id)||0)+points/(k==="performers"?ids.size:1));
      }
    }
    return normalize(totals,viewLevel(p));
  }
  const used=(mode,k)=>mode==="classic"||k==="tags"||(mode==="mixed"&&k==="performers");
  const ratingLevel=p=>Math.max(0,Math.min(10,Number(p.ratingWeight??8)||0))/10;
  function ratingSignal(row){
    const r=row?.rating100;
    if(!Number.isFinite(r))return 0;
    if(r<=50)return Math.max(-1,(r-50)/50);
    if(r<60)return (r-50)*7/100;
    return Math.min(1,(280+3*(r-60))/400);
  }
  const nativeDefaults={favoriteWeight:10,performerRatingWeight:8,studioRatingWeight:7};
  const nativeLevel=(p,key)=>Math.max(0,Math.min(10,Number(p[key]??nativeDefaults[key])||0))/10;
  function entityRating(x,k,p){
    if(k==="tags"||!Number.isFinite(x.rating100))return 0;
    return ratingSignal(x)*nativeLevel(p,k==="performers"?"performerRatingWeight":"studioRatingWeight");
  }
  function nativePoints(x,k,p){
    if(!weight(p,k)||prefs(p,k).skip.includes(x.id)||(k==="performers"&&!allowed(p,x)))return 0;
    const favorite=x.favorite&&!prefs(p,k).likes.includes(x.id)?nativeLevel(p,"favoriteWeight"):0;
    return favorite+entityRating(x,k,p);
  }
  const links=[
    ["performerTags","performers","tags",25],
    ["performerStudios","performers","studios",15],
    ["studioPerformers","studios","performers",20],
    ["studioTags","studios","tags",20]
  ];
  const linkDefaults=Object.fromEntries(links.map(([key,,,n])=>[key,n]));
  function indirectWeights(rows,p){
    const out=Object.fromEntries(kinds.map(k=>[k,new Map()]));
    const paths=links.map(([key,from,to,n])=>({
      key,from,to,rate:Math.max(0,Math.min(100,Number(p[key]??n)||0))/100
    })).filter(a=>a.rate&&weight(p,a.from)&&weight(p,a.to));
    if(!paths.length)return out;
    const blocks=kinds.map(k=>new Set(prefs(p,k).skip));
    const likes=Object.fromEntries(kinds.map(k=>[k,new Set(prefs(p,k).likes)]));
    const sources={performers:new Map(),studios:new Map()},frequency=new Map();
    const heart=nativeLevel(p,"favoriteWeight");
    let count=0;
    for(const row of rows){
      if(kinds.some((k,i)=>items(row,k).some(x=>blocks[i].has(x.id))))continue;
      count++;
      for(const x of items(row,"tags"))frequency.set(x.id,(frequency.get(x.id)||0)+1);
      for(const from of ["performers","studios"]){
        for(const x of items(row,from)){
          if(from==="performers"&&!allowed(p,x))continue;
          const strength=Math.max(0,likes[from].has(x.id)?1:0,x.favorite?heart:0,entityRating(x,from,p));
          if(!strength)continue;
          let src=sources[from].get(x.id);
          if(!src){
            src={strength,n:0,targets:{}};
            for(const path of paths)if(path.from===from)src.targets[path.to]=new Map();
            sources[from].set(x.id,src);
          }
          src.n++;
          for(const path of paths){
            if(path.from!==from)continue;
            const to=path.to,map=src.targets[to];
            const members=to==="performers"?items(row,to).filter(y=>allowed(p,y)):items(row,to);
            for(const y of members){
              if(entityRating(y,to,p)<0)continue;
              map.set(y.id,(map.get(y.id)||0)+(to==="performers"?1/members.length:1));
            }
          }
        }
      }
    }
    // One hop only. Three extra observations dampen small samples.
    for(const {from,to,rate} of paths){
      const combined=new Map();
      for(const src of sources[from].values()){
        for(const [id,hits] of src.targets[to]){
          const rarity=to==="tags"?1-frequency.get(id)/count:1;
          const share=hits/src.n;
          const blend=to==="tags"||p.adaptiveLinks===false?0:(src.n-1)/(src.n+9);
          const adjusted=share+blend*(Math.sqrt(share)-share);
          const value=rate*src.strength*adjusted*src.n/(src.n+3)*rarity;
          if(value>0)combined.set(id,Math.min(rate,(combined.get(id)||0)+value));
        }
      }
      for(const [id,n] of combined)out[to].set(id,(out[to].get(id)||0)+n);
    }
    return out;
  }


  function migrateProfile({unseen,...p}){
    return {...p,strictUnplayed:p.strictUnplayed!==false};
  }
  function isStarted(row){
    return row.started===true || row.play_count>0 || row.play_duration>0 ||
      row.resume_time>0 || !!row.play_history?.length || !!row.dates?.length ||
      Date.parse(row.last_played_at)>0;
  }
  let combinationCache;
  function clearCombinationCache(){combinationCache=undefined}

  // Learn from distinct scenes, never from other inferred preferences.
  function tagCombinations(rows,p,now=Date.now()){
    const cap=Math.max(0,Math.min(10,Number(p.comboWeight??3)||0))/10;
    const emptyModel={best:()=>null,list:[]};
    if(!rows.length||!cap||!weight(p,"tags"))return emptyModel;
    const blocks=kinds.map(k=>new Set(prefs(p,k).skip));
    const frequency=new Map(),evidence=[],seen=new Set();
    let count=0;
    for(const row of rows){
      if(seen.has(row.id)||kinds.some((k,i)=>items(row,k).some(x=>blocks[i].has(x.id))))continue;
      seen.add(row.id);count++;
      const tags=items(row,"tags");
      for(const x of tags)frequency.set(x.id,(frequency.get(x.id)||0)+1);
      if(tags.length<2)continue;
      const rating=ratingLevel(p)*ratingSignal(row);
      const views=viewLevel(p)*Math.min(1,(row.signal??signalFor(row,now))/3);
      const os=oLevel(p)*Math.log1p(Math.max(0,row.os||0));
      const value=rating<0?rating:Math.min(1,rating+views+os);
      if(value)evidence.push({tags,value});
    }
    if(evidence.length<2){clearCombinationCache();return emptyModel}
    // One in-memory entry. Compare exact effective inputs, including decay and exclusions.
    const signature=JSON.stringify([cap,count,[...frequency],
      evidence.map(({tags,value})=>[tags.map(t=>t.id),value])]);
    if(combinationCache?.signature===signature)return combinationCache.model;
    clearCombinationCache();
    // Dense local indices keep the pair and triple keys compact.
    const ids=[...frequency.keys()].filter(id=>frequency.get(id)>=2)
      .sort((a,b)=>frequency.get(a)-frequency.get(b)||String(a).localeCompare(String(b)));
    const index=new Map(ids.map((id,i)=>[id,i+1])),base=ids.length+1;
    const compact=base<=208063;
    const pair=(a,b)=>a*base+b;
    const triple=(ab,c)=>compact?ab*base+c:ab+":"+c;
    function codes(tags){
      const a=[];
      for(const tag of tags){
        const id=index.get(tag.id);
        if(id&&!a.includes(id))a.push(id);
      }
      return a.sort((x,y)=>x-y);
    }
    const pairs=new Map(),triples=new Map();
    function record(map,key,value){
      const entry=map.get(key);
      if(entry){entry.total+=value;if(value>0)entry.support++}
      else map.set(key,{total:value,support:Number(value>0)});
    }
    for(const item of evidence){
      const a=item.codes=codes(item.tags).slice(0,20);
      for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)
        record(pairs,pair(a[i],a[j]),item.value);
    }
    for(const {codes:a,value} of evidence){
      for(let i=0;i<a.length-2;i++)for(let j=i+1;j<a.length-1;j++){
        const ab=pair(a[i],a[j]);
        if(pairs.get(ab).support<3)continue;
        for(let l=j+1;l<a.length;l++){
          if(pairs.get(pair(a[j],a[l])).support>=3&&pairs.get(pair(a[i],a[l])).support>=3)
            record(triples,triple(ab,a[l]),value);
        }
      }
    }
    const list=[];
    function finish(map,size){
      for(const [key,c] of map){
        if(c.support<size||c.total<=0){map.delete(key);continue}
        let ab=key,last;
        if(size===3){
          if(compact){ab=Math.floor(key/base);last=key%base}
          else [ab,last]=key.split(":").map(Number);
        }
        c.ids=[ids[Math.floor(ab/base)-1],ids[ab%base-1]];
        if(size===3)c.ids.push(ids[last-1]);
        const rarity=1-c.ids.reduce((s,id)=>s+frequency.get(id),0)/(count*size);
        c.score=cap*rarity*c.total/(c.total+(size===3?2:3));
        if(c.score>0)list.push(c);
        else map.delete(key);
      }
    }
    finish(pairs,2);finish(triples,3);
    list.sort((a,b)=>b.score-a.score||b.support-a.support);
    const memo=new WeakMap();
    function best(tags,shared){
      if(tags.length<2||!list.length)return null;
      if(!shared&&memo.has(tags))return memo.get(tags);
      const a=codes(shared?tags.filter(t=>shared.has(t.id)):tags);
      let match=null;
      for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
        const ab=pair(a[i],a[j]),two=pairs.get(ab);
        if(two&&(!match||two.score>match.score))match=two;
        if(!triples.size)continue;
        for(let l=j+1;l<a.length;l++){
          const three=triples.get(triple(ab,a[l]));
          if(three&&(!match||three.score>match.score))match=three;
        }
      }
      if(!shared)memo.set(tags,match);
      return match;
    }


    const model={best,list};
    combinationCache={signature,model};
    return model;
  }


  function ratingWeights(rows,p){
    const out=Object.fromEntries(kinds.map(k=>[k,new Map()]));
    if(!ratingLevel(p))return out;
    const blocks=kinds.map(k=>new Set(prefs(p,k).skip));
    for(const row of rows){
      const value=ratingSignal(row);
      if(!value||kinds.some((k,i)=>items(row,k).some(x=>blocks[i].has(x.id))))continue;
      for(const k of kinds){
        if(!weight(p,k))continue;
        const members=items(row,k).filter(x=>k!=="performers"||allowed(p,x));
        for(const x of members)out[k].set(x.id,(out[k].get(x.id)||0)+value/(k==="performers"?members.length:1));
      }
    }
    return normalize(out,ratingLevel(p),v=>v/(1+Math.abs(v)));
  }
  const oLevel=p=>Math.max(0,Math.min(10,Number(p.oWeight)||0))/10;
  function oWeights(rows,p){
    const out=Object.fromEntries(kinds.map(k=>[k,new Map()]));
    if(!oLevel(p))return out;
    const blocks=kinds.map(k=>new Set(prefs(p,k).skip));
    for(const row of rows){
      if(!(row.os>0)||!Number.isFinite(row.os)||kinds.some((k,i)=>items(row,k).some(x=>blocks[i].has(x.id))))continue;
      for(const k of kinds){
        if(!weight(p,k))continue;
        const ids=items(row,k).filter(x=>k!=="performers"||allowed(p,x));
        for(const x of ids)out[k].set(x.id,(out[k].get(x.id)||0)+row.os/(k==="performers"?ids.length:1));
      }
    }
    return normalize(out,oLevel(p),Math.log1p);
  }
  const dayNumber=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
  function oStats(rows,year=0,now=new Date()){
    const today=dayNumber(now),start=today-(now.getDay()+6)%7;
    const years=new Set(),calendar=new Map(),week=Array(7).fill(0),hours=Array(24).fill(0);
    const buckets=()=>kinds.map(()=>new Map()),all=buckets(),months=Array.from({length:12},()=>({count:0,groups:buckets()}));
    let total=0,scenes=0,qualified=0,seen=0,undated=0,thisWeek=0,lastWeek=0;
    function credit(groups,row,n){
      kinds.forEach((k,i)=>{
        const members=items(row,k),m=groups[i];
        for(const x of members){
          if(!m.has(x.id))m.set(x.id,{x,score:0,count:0});
          const e=m.get(x.id);e.score+=n/(i===1?members.length:1);e.count++;
        }
      });
    }
    for(const r of rows){
      if(!r.os)continue;
      const dates=r.oDates||[];
      const missing=Math.max(0,r.os-dates.length);
      let n=year?0:missing;
      if(!year)undated+=missing;
      for(const ms of dates){
        const d=new Date(ms),y=d.getFullYear();years.add(y);
        if(year&&y!==year)continue;
        const day=dayNumber(d),month=months[d.getMonth()];
        n++;calendar.set(day,(calendar.get(day)||0)+1);
        hours[d.getHours()]++;week[(d.getDay()+6)%7]++;
        month.count++;credit(month.groups,r,1);
        if(day>=start&&day<=today)thisWeek++;
        if(day>=start-7&&day<start)lastWeek++;
      }
      if(!n)continue;
      total+=n;scenes++;credit(all,r,n);
      if(r.play_count>0){qualified+=n;seen++}
    }
    const dates=[...calendar.keys()].sort((a,b)=>a-b);
    let current=0,best=0,run=0,record=0,recordDate=null;
    for(const day of dates){
      run=calendar.has(day-1)?run+1:1;
      best=Math.max(best,run);
      if(calendar.get(day)>record){record=calendar.get(day);recordDate=day}
      if(day===today||day===today-1)current=run;
    }
    return {years:[...years].sort((a,b)=>b-a),year,calendar,week,hours,total,scenes,qualified,seen,undated,thisWeek,lastWeek,
      current,best,record,recordDate,active:dates.length,tops:all.map(recapTop),
      months:months.map(m=>({count:m.count,leaders:m.groups.map((g,i)=>recapTop(g,i)[0]?.x.name)}))};
  }
  function rank(rows, profile, seed, top) {
    const now=Date.now();
    const mode=seed?"classic":profile.mode||"classic";
    if(!seed&&!top)top=topWeights(rows,profile,now);
    const boost=top?.boost||oWeights(rows,profile);
    const ratings=top?.ratings||ratingWeights(rows,profile);
    const combos=top?.combos||tagCombinations(rows,profile,now);
    const indirect=top?.indirect||indirectWeights(rows,profile);
    const favoriteLevel=nativeLevel(profile,"favoriteWeight");
    const feature=(k,x)=>Math.max(.15,1+(boost[k].get(x.id)||0)+(ratings[k].get(x.id)||0)
      +(x.favorite?favoriteLevel:0)+entityRating(x,k,profile)+(indirect[k].get(x.id)||0));
    const groups=kinds.map(k=>{
      const {likes,skip}=prefs(profile,k);
      const nativeOnly=mode==="mixed"&&k==="studios";
      const w=used(mode,k)||nativeOnly?weight(profile,k):0;
      const affinity=top?.[k];
      const source=new Map(items(seed,k).filter(x=>!skip.includes(x.id)&&(k!=="performers"||allowed(profile,x))).map(x=>[x.id,x]));
      let sourceWeight=0;
      for(const x of source.values())sourceWeight+=feature(k,x);
      return {k,w,nativeOnly,liked:new Set(likes),blocked:new Set(skip),affinity,
        source,sourceWeight};
    });
    const result=[];
    scenes: for(const row of rows){
      if(row.id===seed?.id || ((profile.strictUnplayed??profile.unseen) && (row.started==null&&row.play_count==null || isStarted(row)))) continue;
      let total=0,denom=0;
      for(const {k,w,nativeOnly,liked,blocked,affinity,source,sourceWeight} of groups){
        const values=items(row,k);
        let matches=0,points=0,favorite=0,entitySum=0,entityCount=0;
        let linkBonus=0,size=0,bonus=0,plus=0,minus=0;
        for(const x of values){
          const {id}=x;
          if(blocked.has(id)) continue scenes;
          if(!w||(k==="performers"&&!allowed(profile,x))) continue;
          const extra=boost[k].get(id)||0;
          if(seed){
            const factor=feature(k,x);
            size+=factor;
            if(source.has(id))matches+=factor;
          }
          else {
            if(x.favorite&&(nativeOnly||!liked.has(id)))favorite=favoriteLevel;
            if(k!=="tags"&&Number.isFinite(x.rating100)){
              entitySum+=entityRating(x,k,profile);entityCount++;
            }
            linkBonus=Math.max(linkBonus,indirect[k].get(id)||0);
            if(nativeOnly)continue;
            matches+=Number(liked.has(id));
            points+=(affinity.get(id)||0);
            bonus=Math.max(bonus,extra);
            const value=ratings[k].get(id)||0;
            plus=Math.max(plus,value);minus=Math.min(minus,value);
          }
        }
        if(seed && source.size){
          const shared=k==="tags"&&w?combos.best(values,source)?.score||0:0;
          total+=w*(matches+shared)/(sourceWeight+size-matches+shared);
          denom+=w;
        } else if(!seed) total+=w*(4*matches+Math.min(viewLevel(profile),points)+bonus+plus+minus+
          favorite+entitySum/Math.max(1,entityCount)+linkBonus+(k==="tags"&&w?combos.best(values)?.score||0:0));
      }
      if(seed && !total) continue;
      const direct=ratingSignal(row)*ratingLevel(profile);
      // Direct ratings never make unrelated items similar or override the unseen filter.
      const score=seed?100*total/denom*(1+Math.min(0,direct)*.8):
        Math.max(0,total/defaults.tags+direct*1.5)*(1+Math.min(0,direct)*.8);
      result.push({row,score});
    }
    return result.sort((a,b)=>b.score-a.score);
  }

  function mixedList(rows,profile,top,ranked){
    const source=profile.mode==="mixed"&&ranked?ranked:rank(rows,{...profile,mode:"mixed"},null,top);
    const fresh=[],seen=[];
    for(const entry of source){
      if(source[0].score>0 && !entry.score)break;
      const {row}=entry;
      (row.play_count?seen:fresh).push(entry);
    }
    return fresh.concat(seen);
  }

  // Weighted sampling without replacement, shared across all four shelves.
  function allocate(pools,previous={},random=Math.random,limit=12){
    const last=new Set(Object.values(previous).flatMap(v=>v.ids||[]));
    const lanes=Object.entries(pools).map(([kind,entries])=>{
      const queue=entries.map(entry=>{
        const {row,score}=entry;
        const tier=Number(!!row.play_count)*4+
          Number(!score)*2+Number(last.has(row.id));
        const priority=-Math.log(1-random(kind,row.id))/(score||1);
        return {entry,tier,priority};
      }).sort((a,b)=>a.tier-b.tier||a.priority-b.priority);
      return {kind,queue,cards:[]};
    }).sort((a,b)=>a.queue.length-b.queue.length);
    const owner=new Map();
    // Only move an existing pick if a constrained shelf has no free alternative.
    function take(lane,visited){
      if(visited.has(lane))return false;
      visited.add(lane);
      for(const {entry} of lane.queue){
        if(owner.has(entry.row.id))continue;
        owner.set(entry.row.id,lane);
        lane.cards.push(entry);
        return true;
      }
      for(const {entry} of lane.queue){
        const other=owner.get(entry.row.id);
        if(!other||visited.has(other)||!take(other,visited))continue;
        other.cards.splice(other.cards.findIndex(c=>c.row.id===entry.row.id),1);
        owner.set(entry.row.id,lane);
        lane.cards.push(entry);
        return true;
      }
      return false;
    }
    for(let i=0;i<limit;i++){
      let changed=false;
      for(const lane of lanes)if(take(lane,new Set()))changed=true;
      if(!changed)break;
    }
    for(const {kind,cards,queue} of lanes){
      const old=previous[kind]?.ids||[];
      if(cards.length>1&&cards[0].row.id===old[0]){
        const tier=queue.find(x=>x.entry===cards[0]).tier;
        const next=queue.find(x=>x.tier===tier&&x.entry!==cards[0]&&cards.includes(x.entry));
        if(next)cards.unshift(...cards.splice(cards.indexOf(next.entry),1));
      }
    }
    return Object.fromEntries(lanes.map(l=>[l.kind,l.cards]));
  }

  function draw(list, previous, random=Math.random) {
    const pool = list.length>1 ? list.filter(x=>x.row.id!==previous) : list;
    let r = random()*pool.reduce((n,x)=>n+1+x.score,0);
    return pool.find(x=>(r-=1+x.score)<0) || pool.at(-1);
  }

  function recapTop(bucket,i){
    return [...bucket.values()].filter(x=>x.score>0).sort((a,b)=>b.score-a.score||
      (i===2?b.x.librarySize-a.x.librarySize||a.x.name.localeCompare(b.x.name):a.x.id.localeCompare(b.x.id))).slice(0,10);
  }
  // Estimate dates only, never assign historical cumulative seconds to a month.
  function timeline(rows,journal=null){
    const events=[];
    if(journal){
      const lookup=new Map(rows.map(r=>[r.id,r]));
      for(const [id,day,n] of journal)if(lookup.has(id)&&n>0)events.push([lookup.get(id),day,n]);
    }else{
      for(const r of rows)if(r.play_count>0)
        for(const ms of (r.dates||[]).slice(0,Math.min(3,r.play_count)))
          if(Number.isFinite(ms))events.push([r,Math.floor(ms/86400000),1]);
    }
    if(!events.length)return null;
    let first=Infinity,last=-Infinity;
    for(const [,day] of events){first=Math.min(first,day);last=Math.max(last,day)}
    if(first===last)return null;
    const mid=Math.floor((first+last)/2),counts=[0,0],maps=kinds.map(()=>new Map()),totals=kinds.map(()=>[0,0]);
    const bars=Array(Math.min(12,last-first+1)).fill(0);
    for(const [r,day,n] of events){
      const side=Number(day>mid);counts[side]+=n;
      bars[Math.floor((day-first)*bars.length/(last-first+1))]+=n;
      kinds.forEach((k,i)=>{
        const members=r[k]||[];
        if(!members.length)return;
        totals[i][side]+=n;
        for(const x of members){
          if(!maps[i].has(x.id))maps[i].set(x.id,{name:x.name,v:[0,0]});
          maps[i].get(x.id).v[side]+=n/(i===1?members.length:1);
        }
      });
    }
    const changes=maps.map((map,i)=>{
      const [a,b]=totals[i];
      if(!a||!b)return [];
      return [...map.values()].map(({name,v})=>({name,from:100*v[0]/a,to:100*v[1]/b}))
        .sort((a,b)=>Math.max(b.from,b.to)-Math.max(a.from,a.to)||b.to-a.to).slice(0,4);
    });
    return {first,last,mid,counts,changes,totals,bars};
  }
  function sceneKey(value){
    if(!["string","number"].includes(typeof value)||!/^[1-9]\d*$/.test(String(value))||
      !Number.isSafeInteger(Number(value)))throw new TypeError("Invalid scene ID");
    return String(value);
  }
  function sceneLists(rows,p,sceneId,limit=12){
    const id=sceneKey(sceneId);
    if(!Number.isInteger(limit)||limit<1||limit>48)throw new RangeError("Expected 1–48 scenes");
    const seed=rows.find(r=>String(r.id)===id);
    if(!seed)throw new RangeError("Scene unavailable");
    const top={...topWeights(rows,p),combos:tagCombinations(rows,p),indirect:indirectWeights(rows,p),ratings:ratingWeights(rows,p),boost:oWeights(rows,p)};
    const near=rank(rows,p,seed,top);
    const personal=mixedList(rows,p,top).filter(x=>x.score>0&&x.row.id!==seed.id);
    // Keep similarity order. Reserve space if a small library has overlapping lists.
    const similar=[],forYou=[],taken=new Set([id]);
    const candidates=new Set(personal.map(x=>String(x.row.id)));
    const union=new Set(candidates);
    for(const entry of near)union.add(String(entry.row.id));
    const reserve=Math.min(limit,Math.floor(union.size/2));
    const add=(list,entry)=>{
      const key=String(entry.row.id);
      if(taken.has(key))return;
      taken.add(key);
      list.push({id:key,score:entry.score});
    };
    for(const entry of near){
      const key=String(entry.row.id);
      if(candidates.has(key)&&candidates.size<=reserve&&union.size>1)continue;
      candidates.delete(key);
      add(similar,entry);
      if(similar.length===limit)break;
    }
    for(const entry of personal){
      add(forYou,entry);
      if(forYou.length===limit)break;
    }
    return {sceneId:id,similar,forYou};
  }
  const api = globalThis.PluginApi;
  if (!api) {
    if (typeof module !== "undefined") module.exports={migrateProfile,isStarted,clearCombinationCache,tagCombinations,indirectWeights,nativePoints,sceneLists,qualified,gateActivity,allocate,rank,topWeights,mixedList,draw,coverage,signalFor,recapTop,timeline,oWeights,oStats,ratingWeights,ratingSignal};
    return;
  }
  function attachTracker(event){
    const player=event.target?.closest?.(".video-js")?.player;
    if(player?.usingPlugin?.("trackActivity")){
      const tracker=player.trackActivity();
      gateActivity(tracker);
      trackSession(tracker);
    }
  }
  document.addEventListener("playing",attachTracker,true);
  const {createElement:h,useState,useEffect,useMemo,Fragment}=api.React;
  const {Bootstrap,ReactRouterDOM}=api.libraries;
  const route="/plugins/discovery";
  const base=new URL(document.querySelector("base")?.href || location.origin+"/");
  const key="stash-discovery.v1:"+base.pathname;
  const journalKey=key+":session-consent";
  function consent(){
    try{return localStorage.getItem(journalKey)||""}catch{return ""}
  }
  function randomId(){
    return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
  }
  async function operation(args){
    const res=await fetch(new URL("graphql",base),{
      method:"POST",keepalive:args.action==="record",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({query:'mutation DiscoverySessions($args:Map!){runPluginOperation(plugin_id:"discovery",args:$args)}',variables:{args}})
    });
    const data=await res.json();
    if(!res.ok||data.errors)throw Error("Session service unavailable");
    const result=data.data.runPluginOperation;
    return typeof result==="string"?JSON.parse(result):result;
  }
  const sessions=new WeakMap();
  function trackSession(tracker){
    if(!tracker?.enabled)return;
    const token=consent();
    if(!token)return;
    const match=location.pathname.match(/\/scenes\/(\d+)\/?$/);
    if(!match)return;
    const prior=sessions.get(tracker);
    if(prior?.token===token&&prior.scene===match[1])return;
    sessions.set(tracker,{scene:match[1],session:randomId(),token,baseline:tracker.totalPlayDuration,last:0});
  }
  function flushSession(tracker){
    const s=sessions.get(tracker);
    if(!s||s.token!==consent()||!tracker.enabled)return;
    const seconds=tracker.totalPlayDuration-s.baseline;
    const duration=tracker.player?.duration?.()||tracker.lastDuration;
    if(!Number.isFinite(duration)||duration<=0||seconds<=s.last)return;
    if(tracker.intervalID && seconds-s.last<30 && seconds!==Math.ceil(threshold(duration)))return;
    s.last=seconds;
    operation({action:"record",session:s.session,scene:s.scene,seconds,duration}).then(result=>{
      if(!result?.ok)throw Error("Save failed");
      sessionStorage.removeItem(journalKey+":error");
    }).catch(()=>{
      if(s.last===seconds)s.last=0;
      try{sessionStorage.setItem(journalKey+":error","1")}catch{}
    });
  }
  function JournalControl({t}){
    const [enabled,setEnabled]=useState(()=>!!consent());
    const [failure,setFailure]=useState(()=>{
      try{return !!sessionStorage.getItem(journalKey+":error")}catch{return true}
    });
    useEffect(()=>{
      const sync=()=>setEnabled(!!consent());
      window.addEventListener("storage",sync);
      return ()=>window.removeEventListener("storage",sync);
    },[]);
    return h("div",{className:"sd-panel"},
      h("label",null,h("input",{type:"checkbox",className:"sd-opt-in",checked:enabled,onChange:e=>{
        try{
          if(e.target.checked)localStorage.setItem(journalKey,randomId());
          else localStorage.removeItem(journalKey);
          setEnabled(!!consent());setFailure(false);
        }catch{setFailure(true)}
      }})," ",t("Record sessions from this browser on Stash","Enregistrer les sessions de ce navigateur sur Stash")),
      h("p",null,t("Optional. On scene pages, save scene ID, timing and duration on this server. Shared by all users of this Stash instance. Up to 400 days of reports. Turning off stops new uploads and keeps existing data.",
      "Facultatif. Sur les fiches vidéo, enregistre sur ce serveur l’identifiant de scène, les horaires et les durées. Données communes aux utilisateurs de ce Stash. Bilans sur 400 jours au maximum. Désactiver arrête les envois et conserve les données précédentes.")),
      failure&&h("p",{role:"alert"},t("Check browser storage and session service.","Vérifie le stockage du navigateur et le service de sessions.")));
  }
  function OView({report:r,part,t,lang}){
    const labels=["Tags",t("Performers","Acteurs"),"Studios"];
    const fmt=n=>n.toLocaleString(lang,{maximumFractionDigits:2});
    const day=n=>new Date(n*86400000).toLocaleDateString(lang,{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
    const header=title=>h("div",{className:"so-title"},title);
    const frame=(title,...children)=>h("div",{className:"so-view","data-o":part},header(title),...children);
    const cards=values=>h("div",{className:"so-grid"},values.map(([label,n])=>h("div",{key:label},h("strong",null,n),h("small",null,label))));
    if(part==="summary")return frame(r.year?"O · "+r.year:t("O history","Historique des O"),
      cards([[t("Total O","Total des O"),r.total],[t("Scenes","Scènes"),r.scenes],[t("Active days","Jours actifs"),r.active],
        [t("O on qualifying scenes","O sur scènes qualifiées"),r.qualified],[t("Qualifying scenes with O","Scènes qualifiées avec O"),r.seen],
        [t("Best streak (days)","Série record (jours)"),r.best],
        [t("Daily record","Record quotidien")+(r.recordDate!==null?" · "+day(r.recordDate):""),r.record],
        ...(!r.year||r.year===new Date().getFullYear()?[[t("Current streak (days)","Série actuelle (jours)"),r.current],
          [t("This week","Cette semaine"),r.thisWeek],[t("Last week","Semaine précédente"),r.lastWeek]]:[])]),
      h("p",null,t("Stash scene counters, independent of plays. Local time. Weeks begin Monday.","Compteurs Stash des scènes, indépendants des vues. Heure locale. Semaines à partir du lundi.")+
        (r.undated?" "+r.undated+t(" undated O included in totals only."," O sans date inclus dans les cumuls uniquement."):"")));
    if(part==="calendar"){
      const year=r.year||r.years[0];if(!year)return null;
      const start=Date.UTC(year,0,1)/86400000,end=Date.UTC(year+1,0,1)/86400000;
      const offset=(new Date(start*86400000).getUTCDay()+6)%7;
      const cells=Array.from({length:offset+end-start},(_,i)=>{
        const d=start+i-offset,n=r.calendar.get(d)||0;
        return h("span",{key:i,title:i<offset?"":day(d)+" · "+n+" O",style:{opacity:i<offset?0:n?.35+.65*Math.sqrt(n/r.record):.1}});
      });
      return frame(t("Active days","Jours actifs")+" · "+year,
        h("div",{className:"so-year"},cells),
        h("p",null,t("January to December · each column runs Monday to Sunday. Brighter days have more O.","Janvier à décembre · chaque colonne va du lundi au dimanche. Les jours les plus clairs ont le plus de O.")),
        h("div",{className:"so-bars"},r.months.map((m,i)=>h("div",{key:i},
          h("i",{style:{height:100*m.count/Math.max(1,...r.months.map(x=>x.count))+"%"}},h("b",null,m.count)),
          h("small",null,new Date(year,i,1).toLocaleDateString(lang,{month:"narrow"}))))));
    }
    if(part==="hours"){
      const bars=(values,labels)=>h("div",{className:"so-bars"},values.map((v,i)=>h("div",{key:i,title:labels[i]+" · "+v+" O"},
        h("i",{style:{height:100*v/Math.max(...values,1)+"%"}},v>0&&h("b",null,v)),
        h("small",null,values.length===24&&i%3?"":labels[i]))));
      return frame(t("O by weekday and hour","O par jour et par heure"),
        bars(r.week,Array.from({length:7},(_,i)=>new Date(2024,0,i+1).toLocaleDateString(lang,{weekday:"short"}))),
        bars(r.hours,Array.from({length:24},(_,i)=>i+"h")),h("p",null,t("Local hour · dated O only","Heure locale · O datés uniquement")));
    }
    if(part==="months")return frame(t("Monthly favorites","Favoris par mois")+" · "+r.year,
      h("div",{className:"so-months"},[h("b",{key:"month"},t("Month","Mois")),...labels.map(n=>h("b",{key:n},n))],
        r.months.map((m,i)=>h(Fragment,{key:i},
          h("span",null,new Date(r.year,i,1).toLocaleDateString(lang,{month:"short"})+" · "+m.count),
          ...m.leaders.map((name,j)=>h("span",{key:j},name||"—"))))),
      h("p",null,t("Dated O per month and the leading name in each category.","O datés par mois et premier nom de chaque catégorie.")));
    const i=Number(part.slice(-1)),a=r.tops[i];
    return frame(labels[i]+" · Top "+a.length+" · O",
      a.length?h("div",{className:"sw-chart"},a.map(({x,score},j)=>h("div",{key:x.id,style:{"--i":j}},
        h("b",null,j+1),h("span",null,x.name),h("strong",null,fmt(score)),
        h("i",{style:{width:100*score/a[0].score+"%"}})))):h("p",null,t("No matching metadata.","Aucune métadonnée disponible.")),
      h("p",null,i===1?t("Each O is divided equally between credited performers.","Chaque O est partagé entre les acteurs de la scène."):
        t("Each matching entry gets one point per O.","Chaque entrée associée reçoit un point par O.")));
  }
  function OPanel({report,annual,year,setYear,t,lang,launch}){
    const [part,select]=useState("summary");
    if(!report.total)return h("p",null,t("No O recorded on scenes.","Aucun O enregistré sur les scènes."));
    const selected=year?annual:report;
    const series=["calendar","months"].includes(part);
    return h("section",{className:"so-panel"},
      h("div",{className:"sd-line"},h("h3",null,t("O activity","Activité O")),
        h("select",{className:"form-control so-select","aria-label":t("O period","Période des O"),value:year,
          onChange:e=>setYear(+e.target.value)},option(0,t("All dates","Toutes les dates")),...report.years.map(y=>option(y,y))),
        h("button",{type:"button",className:"btn btn-primary so-launch",onClick:()=>launch("only")},t("Play O recap","Lancer le bilan O")+" ▶")),
      h("div",{className:"so-tabs"},[["summary",t("Records","Records")],["top0","Tags"],["top1",t("Performers","Acteurs")],["top2","Studios"],
        ...(report.years.length?[["calendar",t("Calendar","Calendrier")],["hours",t("Habits","Habitudes")],["months",t("By month","Par mois")]]:[])].map(([key,title])=>
        h("button",{key,type:"button","aria-pressed":key===part,onClick:()=>select(key)},title))),
      h(OView,{part,report:series?annual:selected,t,lang}));
  }
  // A local 96 BPM loop. Four bars fit a ten-second story page.
  function scorePlayer(){
    const ctx=new AudioContext(),master=ctx.createGain();
    master.gain.value=.16;master.connect(ctx.destination);
    const chords=[[38,57,60,65,69],[34,53,57,62,65],[41,57,60,64,69],[36,55,60,62,64]];
    function note(at,midi,volume,duration,type="sine"){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.035);
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
      osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+duration+.01);
    }
    let next=ctx.currentTime+.06,idx=0;
    const schedule=()=>{
      if(next<ctx.currentTime)next=ctx.currentTime+.05;
      while(next<ctx.currentTime+.45){
        const c=chords[idx%4];
        c.slice(1).forEach((m,j)=>note(next+j*.024,m,.26,3.8));
        note(next,c[0],.57,1.9);note(next+1.25,c[0],.35,1.2);
        [3,4,2,1].forEach((k,j)=>note(next+[0,.469,.938,1.875][j],c[k]+(idx%8<4?12:0),.15,1.15,"triangle"));
        next+=2.5;idx++;
      }
    };
    schedule();const timer=setInterval(schedule,180);
    return {set:playing=>playing?ctx.resume():ctx.suspend(),stop:()=>{clearInterval(timer);ctx.close()}};
  }
  function Wrapped({stats,rows,days,dates,t,lang,close,os,annual,only}){
    const ref=api.React.useRef(null),touch=api.React.useRef(null);
    const reduced=useMemo(()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,[]);
    const [index,go]=useState(0),[paused,pause]=useState(!!reduced);
    const [model]=useState(()=>({tops:stats.buckets.map(recapTop),line:timeline(rows,days?dates||[]:null),stats}));
    const {tops,line}=model;
    const {total,plays,seconds}=model.stats;
    const names=["Tags",t("Performers","Acteurs"),"Studios"];
    const oPages=os?.total?["summary","top0","top1","top2",...(os.years.length?["calendar","hours","months"]:[])]:[];
    const pages=only?[...oPages,"final"]:["intro","time",0,1,2,"pulse",...(line?line.changes.map((v,i)=>v.length?i+3:null).filter(x=>x!==null):[]),...oPages,"final"];
    const [music,sound]=useState(false),player=api.React.useRef(null);
    const page=pages[index],end=page==="final",rank=typeof page==="number"&&page<3;
    const themes=[["#281055","#deff54","#ff659f"],["#063936","#70ffe3","#cff442"],["#530f40","#ffb5ce","#ff7253"],["#18175d","#b6a4ff","#62f9ff"],["#461707","#ffbf6a","#ff785b"]];
    const [bg,ink,alt]=themes[(typeof page==="number"?page%3+2:index)%5];
    const label=days?days+t(" days · journal"," jours · journal"):t("Stash history","Historique Stash");
    const fmt=n=>n.toLocaleString(lang,{maximumFractionDigits:1})+" %";
    const date=d=>new Date(d*86400000).toLocaleDateString(lang,{day:"numeric",month:"short",year:"2-digit",timeZone:"UTC"});
    const time=n=>n>=3600?Math.floor(n/3600)+" h "+String(Math.floor(n/60)%60).padStart(2,"0"):Math.floor(n/60)+" min "+Math.floor(n%60)+" s";
    useEffect(()=>()=>{player.current?.stop();player.current=null},[]);
    useEffect(()=>{player.current?.set(music&&!paused&&!end)},[music,paused,end]);
    const step=n=>go(v=>Math.max(0,Math.min(pages.length-1,v+n)));
    useEffect(()=>{
      const el=ref.current;el.showModal();
      const hide=()=>{if(document.hidden)pause(true)};
      document.addEventListener("visibilitychange",hide);
      return ()=>{el.close();document.removeEventListener("visibilitychange",hide)};
    },[]);
    useEffect(()=>{ref.current.scrollTop=0},[index]);
    const art=h("svg",{className:"sw-art",viewBox:"-250 -250 500 500","aria-hidden":true},
      page==="time"||page===1||page===4?Array.from({length:60},(_,i)=>h("line",{key:i,x1:0,x2:0,y1:97+36*Math.sin(i*Math.PI/6),y2:i%5?175:205,
        stroke:i%5?ink:alt,strokeWidth:i%5?6:11,strokeLinecap:"round",transform:"rotate("+(i*6)+")"})):
      end||page===2||page===5?Array.from({length:18},(_,i)=>h("ellipse",{key:i,cx:0,cy:80,rx:52,ry:125,
        fill:"none",stroke:i%2?ink:alt,strokeWidth:5,transform:"rotate("+(20*i)+")"})):
      Array.from({length:28},(_,i)=>h("rect",{key:i,x:-145+i*1.9,y:-185+i*2.7,width:290-i*3.8,height:370-i*5.4,rx:75+i*2,
        fill:"none",stroke:i%4===0?alt:ink,strokeWidth:3.3,transform:"rotate("+(i*(5+index%4))+")"})));
    const big=(v,cls="")=>h("div",{className:"sw-big "+cls},v);
    const lead=v=>h("div",{className:"sw-lead"},v);
    const note=v=>h("p",{className:"sw-note"},v);
    const noData=t("More dated plays with metadata are needed for a comparison.","Il manque des lectures datées avec des métadonnées pour comparer.");
    let content;
    if(oPages.includes(page))content=h(OView,{report:["calendar","months"].includes(page)?annual:os,part:page,t,lang});
    else if(only&&end)content=h(Fragment,null,lead("O  /  "+(os.year||t("All dates","Toutes les dates"))),big(t("Your #1s","Tes nº 1"),"sw-winner"),
      os.tops.map((a,i)=>a.length?h("div",{className:"sw-pick",key:i,style:{"--i":i}},h("small",null,names[i]),h("strong",null,a[0].x.name)):null),
      note(os.total+" O · "+os.scenes+t(" scenes"," scènes")));
    else if(page==="intro")content=h(Fragment,null,lead(label),big(t("Your rewind","Ton récap")),
      note(line?date(line.first)+" — "+date(line.last)+" · "+t("dated plays","lectures datées"):t("Your favorites in motion.","Tes favoris en mouvement.")));
    else if(page==="time")content=h(Fragment,null,lead(t("Time spent watching","Temps de visionnage")),big(time(seconds),"sw-time"),
      h("div",{className:"sw-sub"},total+t(" scenes"," scènes")+"  ·  "+plays+(days?t(" plays"," lectures"):t(" estimated plays"," lectures estimées"))),
      note(t("Cumulative time on qualifying scenes, including partial plays.","Temps cumulé des scènes qualifiées, lectures partielles incluses.")));
    else if(rank){
      const top=tops[page],sum=top.reduce((s,x)=>s+x.score,0);
      content=h(Fragment,null,lead(names[page]+"  /  TOP "+top.length),
        top.length?big(top[0].x.name,"sw-winner"):note(t("No matching metadata.","Aucune métadonnée disponible.")),
        h("div",{className:"sw-chart"},top.map(({x,score},i)=>h("div",{key:x.id,style:{"--i":i}},
          h("b",null,String(i+1).padStart(2,"0")),h("span",null,x.name),h("strong",null,fmt(100*score/sum)),
          h("i",{style:{width:(100*score/top[0].score)+"%"}})))),
        note(days?t("Share of the displayed watch time scores.","Part des scores de temps affichés."):t("Share of the displayed affinity scores.","Part des scores d’affinité affichés.")));
    }else if(page==="pulse")content=h(Fragment,null,lead(t("Your rhythm","Ton rythme")),
      line?h(Fragment,null,big(line.counts[0]+line.counts[1],"sw-time"),h("div",{className:"sw-sub"},days?t("dated plays","lectures datées"):t("estimated dated plays","lectures datées estimées")),
        h("div",{className:"sw-pulse"},line.bars.map((n,i)=>{
          const edge=j=>line.first+Math.ceil(j*(line.last-line.first+1)/line.bars.length);
          return h("div",{key:i,title:date(edge(i))+" – "+date(edge(i+1)-1),style:{height:(100*n/Math.max(...line.bars))+"%","--i":i}},h("b",null,n))})),
      h("div",{className:"sw-range"},date(line.first),h("span",null,date(line.last))),
      note(days?t("Qualifying sessions by time interval (UTC).","Sessions qualifiées par intervalle (UTC)."):t("Up to three recent dates per scene. Missing dates are excluded.","Jusqu’à trois dates récentes par scène. Dates manquantes exclues."))):note(noData));
    else if(!end){
      const i=page-3;
      content=h(Fragment,null,lead(t("How your tastes changed","L’évolution de tes goûts")),big(names[i],"sw-winner"),
        h("div",{className:"sw-periods"},[0,1].map(s=>h("div",{key:s},date(s?line.mid+1:line.first)+" – "+date(s?line.last:line.mid),
          h("b",null,line.totals[i][s]+(line.totals[i][s]===1?t(" play"," lecture"):t(" plays"," lectures")))))),
        line.changes[i].map(({name,from,to},j)=>h("div",{className:"sw-change",key:j,style:{"--i":j}},
          h("div",{className:"sw-range"},h("strong",null,name),h("b",null,fmt(from)+" → "+fmt(to))),
          [from,to].map((n,k)=>h("i",{key:k,style:{width:n+"%"}})))),
        note((days?"":t("Estimated. ","Estimation. "))+t("Share of dated plays with this metadata in each period.","Part des lectures datées renseignées dans chaque période.")+(i===1?t(" Credit split by cast."," Poids partagé entre acteurs."):"")));
    }else content=h(Fragment,null,lead(label),big(t("Your #1s","Tes nº 1"),"sw-winner"),
      tops.map((a,i)=>a.length?h("div",{className:"sw-pick",key:i,style:{"--i":i}},h("small",null,names[i]),h("strong",null,a[0].x.name)):null),
      note(time(seconds)+"  ·  "+total+t(" scenes"," scènes")));
    const btn=(name,symbol,onClick,extra)=>h("button",{type:"button",title:name,"aria-label":name,onClick,...extra},symbol);
    return h("dialog",{ref,className:"sd-wrapped"+(paused?" sw-paused":""),"aria-label":"Discovery Wrapped",
      style:{"--bg":bg,"--ink":ink,"--alt":alt,"--sec":"10s"},
      onCancel:e=>{e.preventDefault();close()},
      onKeyDown:e=>{
        if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();step(e.key==="ArrowLeft"?-1:1)}
        if(e.key===" "&&!end){e.preventDefault();pause(v=>!v)}
      },
      onTouchStart:e=>{touch.current=e.touches[0]},
      onTouchEnd:e=>{const a=touch.current,b=e.changedTouches[0];if(a&&Math.abs(a.clientX-b.clientX)>Math.max(60,Math.abs(a.clientY-b.clientY)))step(a.clientX>b.clientX?1:-1)}},
      h("header",null,h("div",{className:"sw-track"},pages.map((p,i)=>h("span",{key:i,className:i<index||end?"sw-done":""},
        i===index&&!end&&h("i",{onAnimationEnd:()=>step(1)})))),
        h("div",{className:"sw-brand"},"✳ DISCOVERY  /  WRAPPED",btn(t("Close","Fermer"),"×",close,{className:"sw-close"}))),
      h("section",{key:index,className:"sw-stage"+(rank||typeof page==="number"||page==="pulse"||oPages.includes(page)?" sw-dense":""),"aria-live":"polite"},art,h("div",{className:"sw-copy"},content)),
      h("footer",null,btn(t("Previous","Précédent"),"←",()=>step(-1),{disabled:index===0}),
        end?btn(t("Replay","Revoir"),"↻ "+t("Replay","Revoir"),()=>{go(0);pause(false)}):
        btn(paused?t("Play","Lire"):t("Pause","Pause"),paused?"▶":"Ⅱ",()=>pause(v=>!v),{className:"sw-play"}),
        !end&&typeof AudioContext!=="undefined"&&btn(t("Music","Musique"),music?"♫":"♪",()=>{
          if(!player.current)player.current=scorePlayer();
          sound(v=>!v);
        },{"aria-pressed":music,className:"sw-music"}),
        h("span",null,(index+1)+" / "+pages.length),btn(t("Next","Suivant"),"→",()=>step(1),{disabled:end,className:"sw-next"})));
  }
  function Recap({rows,t,lang,available}){
    const [year,setYear]=useState(0),[include,setInclude]=useState(true);
    const os=useMemo(()=>oStats(rows),[rows]);
    const annual=useMemo(()=>oStats(rows,year||os.years[0]||new Date().getFullYear()),[rows,year,os]);
    const [show,open]=useState(false),[dates,setDates]=useState([]);
    const [days,period]=useState(0),[report,setReport]=useState(null);
    useEffect(()=>{
      if(!days)return;
      let live=true;
      operation({action:"summary",days,timeline:true}).then(r=>{if(live){setDates(r.dates||[]);setReport(r.items)}}).catch(()=>{if(live)setReport(false)});
      return ()=>{live=false};
    },[days]);
    const historic=!days;
    const stats=useMemo(()=>{
      const buckets=kinds.map(()=>new Map()),lookup=new Map(rows.map(r=>[r.id,r]));
      let total=0,plays=0,seconds=0,short=0;
      const data=historic?rows.filter(r=>r.play_count).map(r=>[r.id,0,r.play_duration,r.play_count]):report||[];
      for(const [id,,time,n] of data){
        const row=lookup.get(id);
        if(!row||!n)continue;
        total++;plays+=n;seconds+=time;
        if(row.duration>0&&row.duration<300)short++;
        kinds.forEach((kind,i)=>{
          const members=row[kind];
          for(const x of members){
            const m=buckets[i];
            if(!m.has(x.id))m.set(x.id,{x,score:0,count:0});
            const entry=m.get(x.id);
            entry.score+=(historic?row.signal:time)/(i===1?members.length:1);
            entry.count++;
          }
        });
      }
      return {total,plays,seconds,short,buckets};
    },[rows,historic,report]);
    const labels=["Tags",t("Performers","Acteurs"),"Studios"];
    const metric=(n,title)=>h("div",null,h("b",null,n),h("small",null,title));
    const durationText=seconds=>seconds<60?Math.round(seconds)+" s":seconds<3600?
      Math.floor(seconds/60)+" min "+Math.floor(seconds%60)+" s":
      Math.floor(seconds/3600)+" h "+String(Math.floor(seconds/60)%60).padStart(2,"0");
    return h(Fragment,null,
      h("div",{className:"sd-line"},h("h2",null,t("Your recap","Ton bilan")),
        h("select",{className:"form-control",value:days,"aria-label":t("Period","Période"),
          onChange:e=>{setReport(null);period(Number(e.target.value))}},
          option(0,t("Stash history · affinity","Historique Stash · affinité")),
          ...[7,30,90,365,400].map(n=>option(n,t("Journal · ","Journal · ")+n+t(" days"," jours"))))),
      h("p",null,historic?t("Shared library history, before profile filters. Estimated plays and accumulated time. Percentages are shares of each weighted top ten.",
        "Historique commun avant filtres du profil. Vues estimées et temps cumulé. Les pourcentages indiquent la part de chaque score dans son top 10."):
        t("Recorded sessions only. Ranking by time for scenes with a qualifying session, split across performers. No historical backfill.",
        "Journal uniquement, à partir de l’activation. Classement par temps cumulé des scènes ayant une session qualifiée, réparti entre les acteurs.")),
      historic&&available===false&&h("p",null,t("O history unavailable.","Historique des O indisponible.")),
      historic&&!!available&&os.total>0&&stats.total>0&&h("label",null,h("input",{type:"checkbox",checked:include,onChange:e=>setInclude(e.target.checked)}),
        t(" Include O activity in this recap"," Inclure l’activité O dans ce bilan")),
      show&&h(Wrapped,{stats,rows,days,dates,t,lang,close:()=>open(false),only:show==="only",annual,
        os:show==="only"?(year?annual:os):historic&&include?os:null}),
      !historic&&!report?h("p",null,report===false?t("Journal unavailable","Journal indisponible"):t("Loading…","Chargement…")):
      !stats.total?h("p",null,t("No qualifying plays for this period.","Aucune lecture qualifiée pour cette période.")):
      h(Fragment,null,
        h("button",{type:"button",className:"sw-launch",onClick:()=>open(true)},
          h("span",null,"✳  DISCOVERY WRAPPED"),h("strong",null,t("Play my recap","Lancer mon bilan")+"  ▶")),

        h("div",{className:"sd-metrics"},
        metric(stats.total,t("Scenes","Scènes")),metric(stats.plays,t("Plays","Lectures")),
        metric(durationText(stats.seconds),t("Watch time","Temps de lecture")),
        metric(stats.short,t("Under five minutes","Moins de cinq minutes"))),
        h("div",{className:"sd-tops"},stats.buckets.map((bucket,i)=>{
          const top=recapTop(bucket,i);
          const sum=top.reduce((n,x)=>n+x.score,0);
          return h("section",{key:i,"data-recap":kinds[i]},h("strong",null,labels[i]+" · Top 10"),
            h("ol",null,top.map(({x,count,score})=>h("li",{key:x.id},
              h("div",null,h("span",null,x.name),h("b",null,(100*score/sum).toLocaleString(lang,{maximumFractionDigits:2})+" %")),
              h("progress",{max:sum,value:score,"aria-label":x.name}),
              h("small",null,count+(count===1?t(" scene · "," scène · "):t(" scenes · "," scènes · "))+(historic?score.toFixed(3)+" pts":durationText(score)))))));
        }))),
      historic&&available&&h(OPanel,{report:os,annual,year,setYear,t,lang,launch:open}),
      h(JournalControl,{t}));
  }
  const fresh=name=>({name,likes:[],skip:[],history:true,strictUnplayed:true});
  function read() {
    try {
      const s=JSON.parse(localStorage.getItem(key));
      if (s?.profiles?.[s.index]) return {...s,profiles:s.profiles.map(migrateProfile)};
    } catch {}
    return {lang:"en",index:0,profiles:[fresh("1")]};
  }
  const cacheName="stash-discovery-cache.v1:"+base.pathname;
  async function snapshot(mode,value) {
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open(cacheName,1);
      req.onupgradeneeded=()=>req.result.createObjectStore("library");
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
    try {
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction("library",mode==="read"?"readonly":"readwrite");
        const store=tx.objectStore("library");
        const req=mode==="read"?store.get("snapshot"):mode==="clear"?store.clear():store.put(value,"snapshot");
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=()=>reject(tx.error);
      });
    } finally {db.close()}
  }

  function materialize(records,names,history){
    const catalog=Object.fromEntries(kinds.map(k=>[k,new Map()]));
    const rows=records.map(([id,stamp,play_count,title,...links])=>{
      const count=qualified(play_count,links[4],links[3]);
      const row={id,title,started:links[6],play_count:count,duration:links[3],play_duration:count?links[4]:0,dates:count?links[5]:[]};
      row.signal=history?signalFor(row):0;
      kinds.forEach((k,i)=>{
        const map=catalog[k];
        row[k]=[];
        for(const ref of links[i]){
          if(!Object.hasOwn(names[k],ref)) continue;
          if(!map.has(ref))map.set(ref,{id:ref,name:names[k][ref],gender:k==="performers"?names.genders?.[ref]:undefined});
          const item=map.get(ref);
          if(k==="studios")item.librarySize=(item.librarySize||0)+1;
          row[k].push(item);
        }
      });
      return row;
    });
    return {rows,catalog,history};
  }

  async function library(signal,progress,force){
    async function query(body){
      const response=await fetch(new URL("graphql",base),{
        method:"POST",signal,headers:{"Content-Type":"application/json"},
        body:JSON.stringify({query:"query Discovery {"+body+"}"})
      });
      const data=await response.json();
      if(!response.ok || data.errors) throw Error(data.errors?.[0]?.message||"GraphQL");
      return data.data;
    }
    // Check access before showing a local copy. Do not serve offline after logout.
    const [,raw]=await Promise.all([
      query("findScenes(filter:{per_page:1}){count scenes{id}}"),
      force?null:snapshot("read").catch(()=>null)
    ]);
    let cached=null,storage=true;
    try {cached=JSON.parse(raw||"null")} catch {}
    signal.throwIfAborted();
    // Reuse metadata only. Never display candidates before fresh playback data arrives.
    if(![4,5].includes(cached?.schema)||!cached?.names?.genders||!Array.isArray(cached.records))cached=null;
    let history=true,activity=true,os=true,ratings=true;
    // Counters and deletions need not advance a scene timestamp.
    async function index(){
      const {findScenes:r}=await query("findScenes(filter:{per_page:-1,sort:\"id\",direction:ASC}){count scenes{id updated_at "+(history?(activity?"play_count play_duration play_history resume_time last_played_at":"play_count"):"")+(os?" o_counter o_history":"")+(ratings?" rating100":"")+"}}");
      if(r.scenes.length!==r.count || new Set(r.scenes.map(s=>s.id)).size!==r.count)throw Error("Incomplete index");
      return r.scenes;
    }
    let manifest;
    try{
      while(!manifest){
        try{manifest=await index()}catch(err){
          if(os&&/o_counter|o_history/.test(err.message)){os=false;continue}
          if(ratings&&/rating100/.test(err.message)){ratings=false;continue}
          throw err;
        }
      }
    }catch(e){
      if(!/play_count|play_duration|play_history|resume_time|last_played_at/.test(e.message))throw e;
      activity=false;
      try{manifest=await index()}catch(err){
        if(!err.message.includes("play_count"))throw err;
        history=false;manifest=await index();
      }
    }
    if(manifest.some(s=>s.play_count==null))history=false;
    const old=new Map(cached?.records.map(r=>[r[0],r]));
    const records=[],pending=[];
    let counters=0;
    for(const s of manifest){
      const r=old.get(s.id);
      if(!r || r[1]!==s.updated_at)pending.push(s.id);
      // In strict mode an incomplete activity response cannot prove a scene is fresh.
      s.started=!activity||s.play_count==null||s.play_duration==null||!Array.isArray(s.play_history)||
        s.resume_time==null||isStarted(s);
      s.dates=(s.play_history||[]).map(Date.parse).filter(Number.isFinite).sort((a,b)=>b-a).slice(0,3);
      if(r && (r[2]!== (s.play_count??null)||r[8]!== (s.play_duration??null)||
        r[10]!==s.started||String(r[9])!==String(s.dates)))counters++;
    }
    const removed=old.size-manifest.reduce((n,s)=>n+Number(old.has(s.id)),0);
    const batch=500;
    for(let i=0;i<pending.length;i+=batch){
      signal.throwIfAborted();
      const ids=pending.slice(i,i+batch);
      const {findScenes:r}=await query('findScenes(ids:'+JSON.stringify(ids)+',filter:{per_page:-1}){scenes{id title updated_at files{basename duration} tags{id} performers{id} studio{id}}}');
      const expected=new Set(ids);
      for(const s of r.scenes){
        if(!expected.delete(s.id))throw Error("Unexpected ID");
        old.set(s.id,[s.id,s.updated_at,null,s.title||s.files[0]?.basename||"#"+s.id,
          s.tags.map(x=>x.id),s.performers.map(x=>x.id),s.studio?[s.studio.id]:[],s.files[0]?.duration??null]);
      }
      if(expected.size)throw Error("Library changed during sync");
      progress((i+ids.length)+" / "+pending.length);
    }
    for(const s of manifest){
      const r=old.get(s.id);
      r[2]=s.play_count??null;
      r[8]=s.play_duration??null;r[9]=s.dates;r[10]=s.started;
      records.push(r);
    }
    // Related entity renames can occur independently of scene edits.
    const fetchCatalog=(favorites,scores)=>query(kinds.map(k=>"find"+k[0].toUpperCase()+k.slice(1)+
      "(filter:{per_page:-1}){count "+k+"{id name"+(k==="performers"?" gender":"")+
      (favorites?" favorite":"")+(scores&&k!=="tags"?" rating100":"")+"}}").join(" "));
    let favorites=true,scores=true,dictionaries;
    for(;;){
      try{dictionaries=await fetchCatalog(favorites,scores);break}
      catch(err){
        if(favorites&&/favorite/i.test(err.message)){favorites=false;continue}
        if(scores&&/rating100/i.test(err.message)){scores=false;continue}
        throw err;
      }
    }
    const names={genders:Object.fromEntries(dictionaries.findPerformers.performers.map(x=>[x.id,x.gender||"UNKNOWN"]))};
    for(const k of kinds){
      const result=dictionaries["find"+k[0].toUpperCase()+k.slice(1)];
      if(result.count!==result[k].length) throw Error("Incomplete dictionary");
      names[k]=Object.fromEntries(result[k].map(x=>[x.id,x.name||"#"+x.id]));
    }
    const changed=cached?.schema!==5||pending.length||removed||counters||history!==cached.history||
      JSON.stringify(names)!==JSON.stringify(cached.names);
    signal.throwIfAborted();
    if(changed){
      try{await snapshot("write",JSON.stringify({schema:5,records,names,history}))}catch{storage=false}
    }
    // Never persist O timestamps or counts in the shared IndexedDB snapshot.
    const result=materialize(records,names,history);
    // Attach feedback only after writing the metadata snapshot.
    for(const k of kinds){
      for(const entry of dictionaries["find"+k[0].toUpperCase()+k.slice(1)][k]){
        const x=result.catalog[k].get(entry.id);
        if(x){x.favorite=!!entry.favorite;x.rating100=entry.rating100??null}
      }
    }
    const rows=result.rows.slice(),positions=new Map(rows.map((r,i)=>[r.id,i]));
    for(const s of manifest)if(s.rating100!=null||s.o_counter||s.o_history?.length){
      const oDates=(s.o_history||[]).map(Date.parse).filter(Number.isFinite);
      const i=positions.get(s.id);
      rows[i]={...rows[i],rating100:s.rating100,os:Math.max(oDates.length,s.o_counter||0),oDates};
    }
    return {...result,rows,activity,os,ratings,favorites,scores,fetched:pending.length,removed,counters,storage};
  }
  const tr=lang=>(en,fr)=>lang==="fr"?fr:en;
  const option=(id,label)=>h("option",{key:id,value:id},label);
  const SceneCard=api.React.lazy(async()=>{
    const mod=await api.loadableComponents.SceneCard();
    return {default:mod.SceneCard||mod.default};
  });
  function NativeCards({rows,render,shelf}){
    const {data,loading,error}=api.GQL.useFindScenesQuery({
      variables:{scene_ids:rows.map(r=>Number(r.id)),filter:{per_page:rows.length}},
      skip:!rows.length,fetchPolicy:"cache-first"
    });
    if(!rows.length)return null;
    const waiting=h("span",{className:"spinner-border spinner-border-sm",role:"status"});
    if(loading)return waiting;
    if(error)return h("span",{role:"alert"},tr(read().lang)("Unable to load cards","Chargement des cartes impossible"));
    const found=new Map(data?.findScenes?.scenes.map(scene=>[scene.id,scene]));
    if(shelf){
      const scenes=rows.map(row=>found.get(row.id)).filter(Boolean);
      const cards=scenes.map((scene,index)=>h(SceneCard,{scene,index,zoomIndex:1,key:scene.id}));
      return h(api.React.Suspense,{fallback:waiting},
        h(api.components.FilteredRecommendationRow,{
          className:"scene-recommendations",heading:shelf.heading,url:shelf.url,
          count:cards.length,loading:false,isTouch:window.matchMedia("(pointer: coarse)").matches,
          filter:{criteria:[],itemsPerPage:12}
        },cards));
    }
    return h(api.React.Suspense,{fallback:waiting},rows.map(row=>{
      const scene=found.get(row.id);
      if(!scene)return null;
      const card=h(SceneCard,{scene});
      return h("div",{className:"sd-native",key:row.id},render?render(row,card):card);
    }));
  }
  const lastKey=key+":home";
  function readLast(){
    try{return JSON.parse(sessionStorage.getItem(lastKey)||"null")||{}}catch{return {}}
  }
  function HomeRows({list,mixed,p,top,mode,t,modeField,mixLabel,index}){
    const tags=useShelf("tags",p,list,top,mode);
    const performers=useShelf("performers",p,list,top,mode);
    const studios=useShelf("studios",p,list,top,mode);
    const [last]=useState(readLast);
    const [lottery]=useState(()=>new Map());
    const picks=useMemo(()=>allocate({
      mixed,tags:tags.pool,performers:performers.pool,studios:studios.pool
    },last.index===index?last.shelves:{},(kind,id)=>{
      const k=kind+":"+id;
      if(!lottery.has(k))lottery.set(k,Math.random());
      return lottery.get(k);
    }),[mixed,tags.pool,performers.pool,studios.pool,index,last,lottery]);
    useEffect(()=>{
      const shelves={};
      for(const [k,entries] of Object.entries(picks)){
        shelves[k]={ids:entries.map(e=>e.row.id),groupId:entries[0]?.row&&
          ({tags,performers,studios})[k]?.active?.x.id};
      }
      try{sessionStorage.setItem(lastKey,JSON.stringify({index,mode,shelves}))}catch{}
    },[picks,index,mode,tags.active,performers.active,studios.active]);
    const mix=picks.mixed;
    return h(Fragment,null,
      h("section",{className:"sd-group","data-kind":"mixed","aria-label":mixLabel},
        mix.length?h("div",{className:"sd-shelf recommendations-container"},
          h(NativeCards,{rows:mix.map(x=>x.row),shelf:{
            heading:mix[0].score?mixLabel:t("Explore · no weighted matches","Découvrir · aucune correspondance pondérée"),
            url:route+"?mixed=1"
          }})):h("p",null,t("No other eligible scenes","Aucune autre scène éligible"))),
      h("div",{className:"sd-line"},modeField),
      ...[tags,performers,studios].map(s=>h(Shelf,{...s,key:s.kind,p,t,candidates:picks[s.kind].map(x=>x.row)})));
  }
  function useShelf(kind,p,list,top,mode){
    const [q,search]=useState(""),[selected,select]=useState("");
    const eligible=x=>kind!=="performers"||allowed(p,x);
    const learned=x=>eligible(x)&&weight(p,kind)?(top[kind].get(x.id)||0)+(top.boost[kind].get(x.id)||0)+(top.ratings[kind].get(x.id)||0)+nativePoints(x,kind,p)+(top.indirect[kind].get(x.id)||0):0;
    const groups=useMemo(()=>{
      const byId=new Map();
      for(const entry of list){
        const {row}=entry;
        for(const x of row[kind]){
          if(!byId.has(x.id))byId.set(x.id,{x,entries:[],count:0});
          const g=byId.get(x.id);
          g.count++;
          g.entries.push(entry);
        }
      }
      const likes=new Set(prefs(p,kind).likes);
      const liked=g=>Number(eligible(g.x)&&likes.has(g.x.id));
      return [...byId.values()].sort((a,b)=>liked(b)-liked(a)||
        learned(b.x)-learned(a.x)||b.count-a.count||a.x.name.localeCompare(b.x.name));
    },[kind,list,p,top,mode]);
    const matches=groups.filter(g=>g.x.name.toLowerCase().includes(q.toLowerCase()));
    const active=matches.find(g=>g.x.id===selected)||matches[0];
    return {kind,q,search,select,eligible,learned,matches,active,pool:active?.entries||empty};
  }
  function Shelf({kind,p,t,q,search,select,eligible,learned,matches,active,candidates}){
    const labels={tags:t("By genre","Par genre"),performers:t("By performer","Par acteur"),studios:t("By studio","Par studio")};
    const btn=(label,onClick,on=false,key=label)=>h("button",{key,type:"button",onClick,
      "aria-pressed":on,className:"btn btn-sm "+(on?"btn-primary":"btn-secondary")},label);
    return h("section",{className:"sd-group","data-kind":kind,"aria-label":labels[kind]},
      h("div",{className:"sd-line"},
        h("h4",{className:"mb-0"},labels[kind]),
        h("input",{className:"form-control form-control-sm",value:q,
          "aria-label":labels[kind],placeholder:kind==="tags"?t("Search tags","Chercher un tag"):kind==="studios"?t("Search studios","Chercher un studio"):t("Search performers","Chercher un acteur"),
          onChange:e=>{search(e.target.value);select("")}})),
      h("div",{className:"sd-chips"},matches.slice(0,12).map(({x})=>btn(x.name,()=>{select(x.id)},active?.x.id===x.id,x.id))),
      !active?h("p",null,t("No matches in this profile.","Aucun résultat pour ce profil.")):
      !candidates.length?h("p",null,t("All matches are already shown above or below.","Toutes les scènes correspondantes figurent dans les autres carrousels.")):
      h("div",{className:"sd-shelf recommendations-container"},
        h(NativeCards,{key:kind+":"+active.x.id,rows:candidates,shelf:{
          heading:active.x.name+" · "+(eligible(active.x)&&(prefs(p,kind).likes.includes(active.x.id)||(active.x.favorite&&nativeLevel(p,"favoriteWeight")))?
            t("Preferred","Favori"):learned(active.x)?
            t("Based on your preferences","Selon tes goûts"):t("Explore","Découvrir")),
          url:route+"?"+new URLSearchParams({[kind]:active.x.id})
        }})));
  }
  const sceneClaims=new Map();
  const notifyClaims=()=>window.dispatchEvent(new Event("stash-discovery:claims"));
  function claimScenePage(sceneId){
    const id=sceneKey(sceneId);
    if(sceneClaims.has(id))throw new Error("Scene page already claimed");
    const token={};
    sceneClaims.set(id,token);
    notifyClaims();
    return ()=>{
      if(sceneClaims.get(id)!==token)return;
      sceneClaims.delete(id);
      notifyClaims();
    };
  }
  async function getSceneRecommendations(sceneId,{limit=12,signal=new AbortController().signal}={}){
    const id=sceneKey(sceneId);
    if(!Number.isInteger(limit)||limit<1||limit>48)throw new RangeError("Expected 1–48 scenes");
    signal.throwIfAborted();
    const data=await library(signal,()=>{},false);
    signal.throwIfAborted();
    const state=read(),p=state.profiles[state.index];
    return sceneLists(data.rows,{...p,history:data.history&&p.history},id,limit);
  }
  globalThis.StashDiscovery=Object.freeze({version:1,getSceneRecommendations,claimScenePage});
  const notifyProfile=()=>window.dispatchEvent(new Event("stash-discovery:profile"));
  window.addEventListener("storage",e=>{if(!e.key||e.key===key)notifyProfile()});
  window.dispatchEvent(new Event("stash-discovery:ready"));
  class RelatedBoundary extends api.React.Component {
    state={failed:false};
    static getDerivedStateFromError(){return {failed:true}}
    render(){return this.state.failed?null:this.props.children}
  }
  function RelatedScenes({id}){
    const [claimed,setClaimed]=useState(()=>sceneClaims.has(id));
    useEffect(()=>{
      const sync=()=>setClaimed(sceneClaims.has(id));
      window.addEventListener("stash-discovery:claims",sync);
      sync();
      return ()=>window.removeEventListener("stash-discovery:claims",sync);
    },[id]);
    return claimed?null:h(NativeRelatedScenes,{id});
  }
  function NativeRelatedScenes({id}){
    const [state,setState]=useState(read);
    const p=state.profiles[state.index],t=tr(state.lang);
    const [data,setData]=useState(null),[failed,fail]=useState(false);
    const [limit,more]=useState(12),[attempt,retry]=useState(0);
    const target=api.React.useRef(null);
    useEffect(()=>{
      const sync=e=>{if(!e.key||e.key===key)setState(read())};
      window.addEventListener("storage",sync);
      window.addEventListener("discovery-language",sync);
      return ()=>{
        window.removeEventListener("storage",sync);
        window.removeEventListener("discovery-language",sync);
      };
    },[]);
    useEffect(()=>{
      setData(null);fail(false);more(12);
      if(!p.sceneRelated||sceneClaims.has(id))return;
      const c=new AbortController();
      const start=()=>library(c.signal,()=>{},false).then(d=>{
        if(!c.signal.aborted)setData(d);
      }).catch(()=>{if(!c.signal.aborted)fail(true)});
      let observer;
      if(typeof IntersectionObserver==="undefined")start();
      else {
        observer=new IntersectionObserver(entries=>{
          if(entries.some(entry=>entry.isIntersecting)){
            observer.disconnect();start();
          }
        },{rootMargin:"400px"});
        observer.observe(target.current);
      }
      return ()=>{observer?.disconnect();c.abort()};
    },[p.sceneRelated,attempt,id]);
    const matches=useMemo(()=>{
      const seed=data?.rows.find(r=>r.id===id);
      return seed?rank(data.rows,p,seed):[];
    },[data,p,id]);
    if(!p.sceneRelated)return null;
    const button=(label,fn)=>h("button",{type:"button",className:"btn btn-secondary btn-sm",onClick:fn},label);
    const title=t("Similar scenes","Scènes similaires");
    return h("section",{ref:target,className:"sd-scene-related","data-scene":id,"aria-label":title},
      h("header",null,h("h4",null,title),
        matches.length>limit?button(t("Show more","Afficher plus"),()=>more(n=>n+12)):null),
      failed?button(t("Retry","Réessayer"),()=>retry(n=>n+1)):
      !data?h("span",{className:"spinner-border spinner-border-sm",role:"status","aria-label":t("Loading","Chargement")}):
      !matches.length?h("p",null,t("No similar scenes for this profile.","Aucune scène similaire pour ce profil.")):
      h("div",{className:"sd-related-grid"},h(NativeCards,{rows:matches.slice(0,limit).map(entry=>entry.row)})));
  }
  function Page({home=false}){
    const [state,set]=useState(read), [saved,save]=useState(true);
    const [busy,setBusy]=useState(true), [failed,fail]=useState(false);
    const [data,load]=useState(null), [tick,reload]=useState(0), [status,show]=useState("");
    const [seedId,select]=useState(""), [query,search]=useState(""), [filter,filterTags]=useState("");
    const [pick,choose]=useState(null), [limit,expand]=useState(24);
    const {profiles,index,lang}=state, p=profiles[index], t=tr(lang);
    const reset=()=>{choose(null);expand(24)};
    function update(change){
      const next={...state,...change};
      set(next);reset();
      try {localStorage.setItem(key,JSON.stringify(next));save(true);notifyProfile()} catch {save(false)}
      window.dispatchEvent(new Event("discovery-language"));
    }
    const edit=change=>update({profiles:profiles.map((x,i)=>i===index?{...x,...change}:x)});
    useEffect(()=>{
      const c=new AbortController();
      load(null);show("");reset();fail(false);setBusy(true);
      library(c.signal,show,tick<0).then(d=>{
        if(!c.signal.aborted){load(d);choose(null);setBusy(false)}
      }).catch(()=>{if(!c.signal.aborted){fail(true);setBusy(false)}});
      return ()=>c.abort();
    },[tick]);
    const [tabId,setTab]=useState("watch"),[term,setTerm]=useState("");
    useEffect(reset,[tabId]);
    const rows=data?.rows, seed=tabId==="similar"?rows?.find(x=>x.id===seedId):null;
    const [kind,setKind]=useState("tags");
    const names={tags:"Tags",performers:t("Performers","Acteurs"),studios:"Studios"};
    const current=prefs(p,kind);
    const options=useMemo(()=>[...(data?.catalog?.[kind]?.values()||[])]
      .sort((a,b)=>a.name.localeCompare(b.name)),[data,kind]);
    const params=new URLSearchParams(ReactRouterDOM.useLocation().search);
    const group=!home&&kinds.find(k=>params.get(k));
    const groupId=group&&params.get(group);
    const mixedPage=!home&&params.get("mixed")==="1";
    const mode=mixedPage?"mixed":p.mode||"mixed";
    const profile=useMemo(()=>({...p,mode,history:!!data?.history&&p.history}),[p,mode,data?.history]);
    const top=useMemo(()=>({...topWeights(rows||[],profile),combos:tagCombinations(rows||[],profile),indirect:indirectWeights(rows||[],profile),boost:oWeights(rows||[],profile),ratings:ratingWeights(rows||[],profile)}),[rows,profile]);
    const [lastHome]=useState(readLast);
    const list=useMemo(()=>{
      const ranked=rank(rows||[],profile,seed,top);
      if(!group&&!mixedPage)return ranked;
      const filtered=group?ranked.filter(({row})=>row[group].some(x=>x.id===groupId)):ranked;
      if(seed)return filtered;
      const played=x=>Number(!!x.row.play_count);
      const ordered=mixedPage?mixedList(rows||[],profile,top,ranked):filtered.sort((a,b)=>played(a)-played(b));
      const last=lastHome.shelves?.[mixedPage?"mixed":group];
      if(!last||lastHome.index!==index||(!mixedPage&&(last.groupId!==groupId||lastHome.mode!==mode)))return ordered;
      const positions=new Map(last.ids.map((id,i)=>[id,i]));
      return ordered.sort((a,b)=>(positions.get(a.row.id)??99)-(positions.get(b.row.id)??99));
    },[rows,profile,seed,group,groupId,top,mixedPage,index,lastHome,mode]);
    const mixed=useMemo(()=>home&&rows?mixedList(rows,profile,top,list):[],[home,rows,profile,top,list]);
    useEffect(reset,[group,groupId,mixedPage]);
    const button=(label,onClick,disabled=false,primary=false)=>h("button",{type:"button",
      className:"btn "+(primary?"btn-primary":"btn-secondary"),onClick,disabled},label);
    const field=(label,value,onChange,children)=>h("label",null,label,
      h("select",{className:"form-control",value,onChange:e=>onChange(e.target.value)},children));
    const input=(label,value,change)=>h("input",{className:"form-control",placeholder:label,
      "aria-label":label,value,onChange:e=>change(e.target.value)});
    const line=(...children)=>h("div",{className:"sd-line"},...children);
    const languageField=field(t("Language","Langue"),lang,lang=>update({lang}),[option("en","English"),option("fr","Français")]);
    const cacheActions=[
      button(t("Refresh","Actualiser"),()=>reload(Math.abs(tick)+1),busy),
      button(t("Rebuild cache","Reconstruire le cache"),()=>reload(-Math.abs(tick)-1),busy),
      button(t("Clear cache","Vider le cache"),async()=>{
        try{clearCombinationCache();await snapshot("clear");try{sessionStorage.removeItem(lastKey)}catch{}load(null);fail(false);show(t("Cache cleared. Click Refresh.","Cache vidé. Clique sur Actualiser."))}
        catch{fail(true)}
      },busy)];
    const header=line(h("h2",null,t("Discovery","Découverte")),languageField,...cacheActions);
    const info=h("small",{className:"d-block mb-3","data-sync":failed?"error":busy?"busy":data?"ready":"empty",role:"status"},
      failed?t("Sync failed. Results may be stale. Retry with Refresh.","Échec de synchronisation. Résultats potentiellement obsolètes. Clique sur Actualiser."):
      busy?(data?t("Cached results · updating","Cache local · synchronisation"):t("Loading","Chargement"))+" "+status:
      data?[(data.storage?t("Cache ready","Cache à jour"):t("Storage unavailable","Stockage indisponible")),
        t("Scene details","Fiches chargées")+" "+data.fetched,t("Removed","Retraits")+" "+data.removed,
        t("Activity changes","Activités modifiées")+" "+data.counters].join(" · "):status);
    const mixLabel=t("Mixed · tags + performers","Mixte · tags + acteurs");
    const modeField=mixedPage?h(ReactRouterDOM.Link,{to:route},mixLabel+" · "+t("Clear filter","Retirer le filtre")):field(t("Ranking","Classement"),mode,mode=>edit({mode}),[
      option("mixed",t("Mixed · tags + performers","Mixte · tags + acteurs")),
      option("tags",t("Weighted tags","Tags pondérés")),
      option("classic",t("Classic · all categories","Classique · toutes catégories"))]);
    const genderOptions=[
      ["MALE","Male","Homme"],["FEMALE","Female","Femme"],
      ["TRANSGENDER_MALE","Trans man","Homme trans"],["TRANSGENDER_FEMALE","Trans woman","Femme trans"],
      ["INTERSEX","Intersex","Intersexe"],["NON_BINARY","Non-binary","Non binaire"],["UNKNOWN","Unspecified","Non renseigné"]];
    const ignored=p.ignoreGenders||[];
    const rated=useMemo(()=>rows?.filter(r=>Number.isFinite(r.rating100))||[],[rows]);
    const feedback=useMemo(()=>kinds.map(k=>[k,[...(data?.catalog[k].values()||[])]
      .filter(x=>x.favorite||Number.isFinite(x.rating100))
      .map(x=>({x,n:nativePoints(x,k,p)})).sort((a,b)=>b.n-a.n||a.x.name.localeCompare(b.x.name))]),[data,p]);
    const comboLabel=c=>c.ids.map(id=>data?.catalog.tags.get(id)?.name||String(id)).join(" + ");
    const settings=h("section",{className:"sd-panel sd-settings"},
      h("h4",null,t("Scene ratings","Notes des scènes")),
      h("p",{className:"so-rated"},rated.length+t(" rated scenes · "," scènes notées · ")+rated.filter(r=>kinds.some(k=>r[k].length)).length+
        t(" with metadata · rating weight "," avec métadonnées · poids des notes ")+(p.ratingWeight??8)+"/10 · O "+(p.oWeight||0)+"/10 · "+t("Views ","Vues ")+(p.viewWeight??5)+"/10"),
      h("p",null,t("These signals apply separately from the play weights below.","Ces signaux s’ajoutent séparément aux poids des lectures ci-dessous.")),
      h("h4",null,t("Stash favorites and ratings","Favoris et notes Stash")),
      h("p",null,t("Points before category weights. Only entries linked to scenes are listed. Local preferences take precedence over duplicate hearts.",
        "Points avant pondération des catégories. Seuls les éléments associés à des scènes sont listés. Les préférences locales priment sur les cœurs en double.")),
      ...feedback.map(([k,entries])=>h("details",{key:k,"data-feedback":k},
        h("summary",null,names[k]+" · "+entries.length),
        h("div",{style:{maxHeight:"18rem",overflow:"auto"}},...entries.map(({x,n})=>
          h("div",{key:x.id},x.name+(x.favorite?" ♥":"")+(Number.isFinite(x.rating100)?" · "+x.rating100/20+" ★":"")+" · "+(n>0?"+":"")+n.toFixed(3)+" pt"))))),
      h("h4",null,t("Tag combinations","Combinaisons de tags")),
      h("p",null,top.combos.list.length+t(" learned combinations · top 10"," combinaisons apprises · top 10")),
      h("ol",{"data-combos":true},top.combos.list.slice(0,10).map(c=>h("li",{key:JSON.stringify(c.ids)},
        comboLabel(c)+" · "+c.support+t(" scenes"," scènes")+" · +"+c.score.toFixed(4)+" pt"))),
      h("h4",null,t("Indirect preferences","Préférences indirectes")),
      ...kinds.map(k=>tabId==="taste"&&h("details",{key:"via-"+k,"data-indirect":k},
        h("summary",null,names[k]+" · "+top.indirect[k].size),
        h("div",{style:{maxHeight:"18rem",overflow:"auto"}},...[...top.indirect[k]].sort((a,b)=>b[1]-a[1]).map(([id,n])=>
          h("div",{key:id},data?.catalog[k].get(id)?.name+" · +"+n.toFixed(5)+" pt"))))),
      h("h4",null,t("Viewing scores and performer settings","Points de visionnage et réglages des acteurs")),
      h("p",null,t("Ignore these genders in performer scores. Videos remain eligible.","Ignorer ces genres dans le poids des acteurs. Les vidéos restent éligibles.")),
      line(...genderOptions.map(([id,en,fr])=>h("label",{key:id},
        h("input",{type:"checkbox",value:id,checked:ignored.includes(id),
          onChange:e=>edit({ignoreGenders:e.target.checked?[...ignored,id]:ignored.filter(v=>v!==id)})})," ",t(en,fr)))),
      h("div",{className:"sd-tops"},kinds.map(k=>
        h("section",{key:k,"data-top":k},h("strong",null,names[k]+" · Top 10"),
          top[k].size?h("ol",null,[...top[k]].sort((a,b)=>b[1]-a[1]).slice(0,10).map(([id,n])=>h("li",{key:id},
            h("div",null,h("span",null,data?.catalog[k].get(id)?.name),h("b",null,n.toFixed(3)+" pt")),
            h("progress",{max:viewLevel(profile),value:n,"aria-label":data?.catalog[k].get(id)?.name})))):
          h("p",null,t("No weighted history","Aucun historique pondéré"))))),
      h("small",null,t("Only the top ten viewing scores are displayed. All eligible entries contribute. Classic also uses studio history.",
        "Seuls les dix premiers scores de visionnage sont affichés. Tous les éléments admissibles comptent. Le mode classique utilise aussi les lectures par studio.")));
    if(home)return h("section",{className:"sd-page sd-home"},
      line(h("h3",null,t("Recommended for you","Recommandations pour toi")),
        h(ReactRouterDOM.Link,{to:route},t("Preferences","Préférences")+" · "+p.name)),
      (busy||failed||!data||!data.storage)&&info,
      data&&h(HomeRows,{list,mixed,p:profile,top,mode,t,modeField,mixLabel,index}));
    if(!data)return h("main",{className:"sd-page"},header,info);
    const strictToggle=h("label",null,h("input",{type:"checkbox",checked:p.strictUnplayed,
      onChange:e=>edit({strictUnplayed:e.target.checked})})," ",t("Never started only","Jamais commencées uniquement"));
    const toggle=(k,label)=>h("label",null,h("input",{type:"checkbox",checked:data.history&&p[k],
      disabled:!data.history,onChange:e=>edit({[k]:e.target.checked})})," ",label);
    function changeTag(id,value){
      const change={};
      for(const k of ["likes","skip"]) change[k]=value===k?[...current[k],id]:current[k].filter(x=>x!==id);
      edit(kind==="tags"?change:{[kind]:change});
    }
    const matching=[],q=query.toLowerCase();
    for(const s of rows){
      if(s.id===query || s.title.toLowerCase().includes(q)) matching.push(s);
      if(matching.length===100) break;
    }
    if(seed&&!matching.includes(seed)) matching.unshift(seed);
    const visibleTags=options.filter(x=>x.name.toLowerCase().includes(filter.toLowerCase()));
    function explanation(row,score){
      const reasons=kinds.map(k=>{
        const nativeOnly=!seed&&mode==="mixed"&&k==="studios";
        if(!weight(p,k)||(!seed&&!used(mode,k)&&!nativeOnly))return null;
        const values=items(row,k).filter(x=>k!=="performers"||allowed(p,x));
        const feedbackReasons=h(Fragment,null,
          reasonNative(t("Indirect preference","Préférence indirecte"),values.filter(x=>top.indirect[k].has(x.id)&&(!seed||items(seed,k).some(y=>y.id===x.id)))
            .map(x=>({...x,name:x.name+" (+"+top.indirect[k].get(x.id).toFixed(5)+")"}))),
          reasonNative(t("Stash favorite","Favori Stash"),values.filter(x=>x.favorite&&nativeLevel(p,"favoriteWeight")&&(seed||nativeOnly||!prefs(p,k).likes.includes(x.id)))),
          reasonNative(t("Stash rating","Note Stash"),values.filter(x=>entityRating(x,k,p)).map(x=>({...x,name:x.name+" ("+x.rating100/20+" ★)"}))));
        function reasonNative(label,a){return a.length?h("div",null,names[k]+" · "+label+" · "+a.map(x=>x.name).join(", ")):null}
        if(nativeOnly)return h(Fragment,{key:k},feedbackReasons);
        const hits=values.filter(x=>seed?items(seed,k).some(y=>y.id===x.id):prefs(p,k).likes.includes(x.id));
        const learned=!seed && data.history && p.history ? values.filter(x=>top[k]?.has(x.id)):[];
        const reason=(label,a)=>a.length?h("div",null,label+" · "+a.map(x=>x.name).join(", ")):null;
        return h(Fragment,{key:k},feedbackReasons,reason(names[k]+(seed?"":t(" · Preferred"," · Préférés")),hits),
          reason(names[k]+t(" · History"," · Historique"),learned),
          reason(names[k]+t(" · Positive ratings"," · Bonnes notes"),values.filter(x=>top.ratings[k].get(x.id)>0&&(!seed||hits.includes(x)))),
          reason(names[k]+t(" · Low ratings"," · Notes faibles"),values.filter(x=>top.ratings[k].get(x.id)<0&&(!seed||hits.includes(x)))),
          reason(names[k]+" · O",values.filter(x=>top.boost[k].has(x.id)&&(!seed||hits.includes(x)))));
      });
      const combo=top.combos.best(items(row,"tags"),seed?new Set(items(seed,"tags").map(x=>x.id)):null);
      return h("details",{className:"sd-text"},h("summary",null,t("Why this scene?","Pourquoi cette scène ?")),
          seed&&h("b",null,Math.round(score)+"% "+t("similarity","de similarité")),
          ratingLevel(p)>0&&Number.isFinite(row.rating100)&&h("div",null,t("Scene rating","Note de la scène")+" · "+row.rating100+"/100"),
          combo&&h("div",null,t("Tag combination","Combinaison de tags")+" · "+comboLabel(combo)+" · +"+combo.score.toFixed(4)),
          reasons,!score&&t("Explore · no match","Exploration · aucune correspondance"),
          data.history&&h("small",null,t("Estimated plays","Lectures estimées")+" ("+
            (threshold(row.duration)<300?"≥ 80 %":"≥ 5 min")+") · "+row.play_count,
            coverage(row)!==null&&(" · ≈ "+Math.round(100*coverage(row))+" % "+t("per play","par lecture")),
            row.dates?.length>0&&(" · "+new Date(row.dates[0]).toLocaleDateString(lang))));
    }
    function card({row,score},native){
      return h("article",{className:"sd-result",key:row.id},native,
        p.showReasons!==false&&explanation(row,score),
        button(t("More like this","Scènes similaires"),()=>{setTab("similar");select(row.id);search("");reset();window.scrollTo(0,0)}));
    }
    const needle=term.trim().toLowerCase();
    const results=tabId==="watch"&&needle?list.filter(({row})=>row.id===needle||row.title.toLowerCase().includes(needle)):list;
    const displayed=pick?[pick]:results.slice(0,limit);
    const matchesById=new Map(displayed.map(x=>[x.row.id,x]));
    const profileField=field(t("Profile","Profil"),index,v=>update({index:+v}),profiles.map((x,i)=>option(i,x.name)));
    const panel=(title,...children)=>h("section",{className:"sd-panel"},h("h4",null,title),...children);
    const tab=(id,label)=>h("button",{type:"button","data-tab":id,"aria-pressed":tabId===id,
      onClick:()=>setTab(id)},label);
    const navigation=h("nav",{className:"sd-tabs"},
      tab("watch",t("Recommendations","Recommandations")),
      tab("similar",t("Similar scenes","Scènes similaires")),
      tab("taste",t("My tastes","Mes goûts")),
      tab("recap",t("Recap","Bilan")),
      tab("profile",t("Settings","Réglages")));
    const preferences=h(Fragment,null,
      panel(t("Active profile","Profil actif"),line(
        button(t("New profile","Nouveau profil"),()=>{
          const name=window.prompt(t("Profile name","Nom du profil"))?.trim();
          if(name)update({profiles:[...profiles,fresh(name)],index:profiles.length});
        }),button(t("Delete profile","Supprimer le profil"),()=>{
          if(window.confirm(t("Delete","Supprimer")+" "+p.name+" ?"))update({profiles:profiles.filter((_,i)=>i!==index),index:0});
        },profiles.length===1),strictToggle,toggle("history",t("Learn from viewing","Apprendre de mes lectures")),
        h("label",null,h("input",{type:"checkbox",checked:p.showReasons!==false,onChange:e=>edit({showReasons:e.target.checked})}),
          " ",t("Show “Why this scene?”","Afficher « Pourquoi cette scène ? »")),
        h("label",null,h("input",{type:"checkbox",checked:!!p.sceneRelated,onChange:e=>edit({sceneRelated:e.target.checked})}),
          " ",t("Show similar scenes on scene pages","Afficher les scènes similaires sur les fiches vidéo")))),
      panel(t("Profile weights","Pondération du profil"),
        line(...kinds.map(k=>h("div",{key:k},field(names[k],weight(p,k),
          v=>edit({weights:{...p.weights,[k]:+v}}),
          Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé")))))),
          ...[["favoriteWeight","Stash favorites","Favoris Stash"],["performerRatingWeight","Performer ratings","Notes des acteurs"],
            ["studioRatingWeight","Studio ratings","Notes des studios"]].map(([key,en,fr])=>h("div",{key},
              field(t(en,fr),p[key]??nativeDefaults[key],v=>edit({[key]:+v}),
                Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé")))))),
          field(t("Rating weight","Poids des notes"),p.ratingWeight??8,v=>edit({ratingWeight:+v}),
            Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé")))),
          field(t("View weight","Poids des vues"),p.viewWeight??5,v=>edit({viewWeight:+v}),
            Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé")))),
          field(t("O weight","Poids des O"),p.oWeight||0,v=>edit({oWeight:+v}),
            Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé")))),
          button(t("Reset weights","Poids par défaut"),()=>edit({...nativeDefaults,...linkDefaults,adaptiveLinks:true,comboWeight:3,weights:defaults,viewWeight:5,oWeight:0,ratingWeight:8}))),
        h("p",null,t("3 ★ = 70%, 4 ★ = 85%, 5 ★ = 100% of the rating bonus. Unrated and 2.5 ★ are neutral. Lower ratings reduce scores. Each additional O has less impact.",
          "3 ★ = 70 %, 4 ★ = 85 %, 5 ★ = 100 % du bonus de note. Sans note ou à 2,5 ★, effet neutre. En dessous, le score baisse. Chaque O supplémentaire pèse un peu moins.")),
        h("p",null,t("Stash hearts and ratings refresh on sync. Mixed also uses explicit studio feedback. Multiple rated performers share one score.",
          "Les cœurs et les notes Stash sont actualisés à la synchronisation. Le mode mixte inclut les cœurs et les notes des studios. Les notes des acteurs sont moyennées.")),
        (data.favorites===false||data.scores===false)&&h("p",null,t("Some Stash feedback fields are unavailable.","Certains champs de préférences Stash sont indisponibles.")),
        data.ratings===false&&h("p",null,t("Ratings unavailable.","Notes indisponibles.")),
        h("p",null,t("O history is shared by this Stash instance. This independent weight boosts recommendations and weights matching features in similar scenes. It never counts as a play.",
          "Les O proviennent de toute l’instance Stash. Ce poids indépendant renforce les recommandations et les critères communs aux scènes similaires. Il ne valide aucune vue.")),
        data.os===false&&h("p",null,t("O history unavailable.","Historique des O indisponible."))),
      panel(t("Indirect preferences","Préférences indirectes"),
        line(h("label",null,h("input",{type:"checkbox",checked:p.adaptiveLinks!==false,onChange:e=>edit({adaptiveLinks:e.target.checked})}),
          " ",t("Adaptive performer and studio links","Liens adaptatifs entre acteurs et studios")),
          field(t("Tag combination weight","Poids des combinaisons de tags"),p.comboWeight??3,v=>edit({comboWeight:+v}),
            Array.from({length:11},(_,i)=>option(i,i||t("Off","Désactivé"))))),
        h("p",null,t("Only the strongest full pair or triple counts. Turn off adaptive links and combinations for 0.9.6 scoring.",
          "Seule la meilleure paire ou le meilleur trio complet compte. Désactive les liens adaptatifs et les combinaisons pour retrouver le calcul de la 0.9.6.")),
        h("p",null,t("Positive ratings and favorites can boost related entries. Percentages are caps. Set a link to zero to disable it.",
          "Les notes positives et les favoris renforcent les éléments associés. Les pourcentages sont des plafonds. Zéro désactive le lien.")),
        line(...links.map(([key,from,to,n])=>h("div",{key},field(names[from]+" → "+names[to],p[key]??n,v=>edit({[key]:+v}),
          Array.from({length:21},(_,i)=>option(5*i,5*i+" %"))))))),
      panel(t("Preferences and exclusions","Préférences et exclusions"),
        line(field(t("Category","Catégorie"),kind,k=>{setKind(k);filterTags("")},kinds.map(k=>option(k,names[k]))),
          input(t("Filter by name","Filtrer par nom"),filter,filterTags),
          h("span",null,"+"+current.likes.length+" / −"+current.skip.length+" · "+Math.min(100,visibleTags.length)+" / "+visibleTags.length)),
        h("div",{className:"sd-tags"},visibleTags.slice(0,100).map(({id,name})=>h("div",{key:id},
          field(name,current.likes.includes(id)?"likes":current.skip.includes(id)?"skip":"",v=>changeTag(id,v),
            [option("",t("Neutral","Neutre")),option("likes",t("Prefer","Favoriser")),option("skip",t("Exclude","Exclure"))]))))),
      h(JournalControl,{t}),
      panel(t("Browser cache","Cache du navigateur"),info,line(...cacheActions)));
    const toolbar=h("div",{className:"sd-tools"},line(
      tabId==="similar"?h(Fragment,null,
        input(t("Title or ID · first 100","Titre ou ID · 100 premiers"),query,search),
        field(t("Reference scene","Scène de référence"),seed?.id||"",id=>{select(id);reset()},
          [option("",t("Select a scene","Choisir une scène")),...matching.map(x=>option(x.id,"#"+x.id+" "+x.title))])):
        h(Fragment,null,modeField,input(t("Search results by title or ID","Filtrer par titre ou ID"),term,v=>{setTerm(v);reset()})),
      strictToggle,
      button(t("Surprise me","Au hasard"),()=>choose(draw(results,pick?.row.id)),!results.length||tabId==="similar"&&!seed,true),
      pick&&button(t("Show all","Tout afficher"),reset)));
    return h("main",{className:"sd-page sd-discovery"},
      line(h("h2",null,t("Discovery","Découverte")),profileField,languageField,
        button(t("Refresh","Actualiser"),()=>reload(Math.abs(tick)+1),busy)),
      navigation,
      tabId!=="profile"&&(busy||failed||!data.storage)&&info,
      !saved&&h("p",{role:"alert"},t("Storage unavailable. Changes are temporary.","Stockage indisponible. Changements temporaires.")),
      !data.history&&h("p",null,t("Play counts unavailable","Compteurs de lecture indisponibles")),
      !data.activity&&p.strictUnplayed&&h("p",null,t("Playback data incomplete. Strict mode hides unverified scenes.","Données de lecture incomplètes. Le mode strict masque les scènes non vérifiées.")),
      tabId==="profile"?preferences:tabId==="recap"?h(Recap,{rows,t,lang,available:data.os}):tabId==="taste"?settings:h(Fragment,null,
        group&&h(ReactRouterDOM.Link,{to:route},(data.catalog[group].get(groupId)?.name||groupId)+" · "+t("Clear filter","Retirer le filtre")),
        toolbar,
        tabId==="similar"&&!seed?h("p",null,t("Choose a reference scene to compare tags, performers and studios.","Choisis une scène pour comparer les tags, les acteurs et les studios.")):
        h(Fragment,null,
          h("div",{className:"sd-total"},t("Scenes","Scènes")+" · "+results.length.toLocaleString(lang)+" / "+rows.length.toLocaleString(lang)),
          !results.length&&t("No matches. Check your search or filters.","Aucun résultat. Vérifie ta recherche ou tes filtres."),
          h("section",{className:"sd-cards"},h(NativeCards,{rows:displayed.map(x=>x.row),render:(row,native)=>card(matchesById.get(row.id),native)})),
          !pick&&results.length>limit&&button(t("Show more","Voir plus"),()=>expand(limit+24)))));
  }
  function Menu(){
    const [lang,set]=useState(()=>read().lang);
    useEffect(()=>{
      const sync=()=>set(read().lang);
      window.addEventListener("discovery-language",sync);
      return ()=>window.removeEventListener("discovery-language",sync);
    },[]);
    return h(Bootstrap.Nav.Link,{as:"div",eventKey:route,className:"col-4 col-sm-3 col-md-2 col-lg-auto"},
      h(ReactRouterDOM.NavLink,{to:route,exact:true,activeClassName:"active",
        className:"btn minimal p-4 p-xl-2 d-flex d-xl-inline-block flex-column justify-content-between align-items-center"},
        h("svg",{viewBox:"0 0 32 32",width:"1em",height:"1em","aria-hidden":true,
          className:"svg-inline--fa nav-menu-icon d-block d-xl-inline mb-2 mb-xl-0"},
          h("circle",{cx:16,cy:16,r:14,stroke:"currentColor",strokeWidth:3,fill:"none"}),
          h("path",{d:"M25 7 19 19 7 25 13 13Z M16 14a2 2 0 1 0 .01 0",fill:"currentColor",fillRule:"evenodd"})),
        h("span",null,tr(lang)("Discovery","Découverte"))));
  }
  api.patch.after("FrontPage",(...args)=>h(Fragment,null,h(Page,{home:true}),args.at(-1)));
  api.patch.after("ScenePage",(props,...args)=>{
    const id=props?.scene?.id,original=args.at(-1);
    if(!id)return original;
    return h(Fragment,null,original,h(RelatedBoundary,{key:String(id)},h(RelatedScenes,{id:String(id)})));
  });
  api.register.route(route,Page);
  api.patch.before("MainNavBar.MenuItems",props=>[{...props,children:h(Fragment,null,props.children,h(Menu))}]);
})();
