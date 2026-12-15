// These are user-selected drills. The camera measures posture and the wrist
// path, not the racket face, club head, ball contact, or shot outcome.
export const tennisIds = ["tennis","backhand","serve","volley"];
export const golfIds = ["golf","halfSwing","chip","putt"];

export const strokes = {
  backhand: {
    title:"网球反手", en:"Backhand", hand:"持拍手",
    guide:"从持拍手斜前方拍。球拍从身体另一侧向前挥，再收到肩旁。双手反拍也选惯用手。",
    phases:["反手引拍","向前挥拍","通过身前","随挥","收拍"],
    checks:[
      [0,"knee",115,160,"引拍屈膝","重心太低，稍微站高一点。","放松膝盖，重心稍微降低。"],
      [2,"elbow",100,175,"挥拍空间","手肘太靠近身体，给挥拍留一点空间。","手肘不要锁死，稍微放松。"],
      [4,"trunk",0,32,"收拍平衡","","收拍时上身偏斜，先稳住脚步。"],
    ],
  },
  serve: {
    title:"网球发球", en:"Serve", hand:"持拍手",
    guide:"从侧面拍全身，头顶留出挥拍空间。从屈膝准备到举拍过头，再自然收拍。",
    phases:["屈膝准备","举拍","向上伸展","随挥","落地站稳"],
    checks:[
      [0,"knee",105,160,"准备屈膝","准备时蹲得较低，稍微站高一些。","双膝微屈，放松准备。"],
      [2,"elbow",145,180,"向上伸展","手肘还弯着，向上延伸一点。",""],
      [4,"trunk",0,40,"收拍平衡","","上身偏斜，先站稳再回位。"],
    ],
  },
  volley: {
    title:"网球截击", en:"Volley", hand:"持拍手",
    guide:"侧面对着镜头，球拍放在身前。向前短促推挡，再收回到准备位置。",
    phases:["持拍准备","迎球","向前推挡","回收","回位"],
    checks:[
      [0,"knee",115,160,"准备重心","重心太低，略微站高。","膝盖微屈，降低重心。"],
      [2,"elbow",100,165,"推挡幅度","手臂再向前延伸一点。","手肘太直，保留一点弯曲。"],
      [4,"trunk",0,28,"回位稳定","","上身前倾较多，回位时抬起胸口。"],
    ],
  },
  halfSwing: {
    title:"高尔夫半挥杆", en:"Half swing", hand:"惯用侧",
    guide:"正面拍全身。双手上到腰和肩之间，向下挥过身前，再平稳收杆。",
    phases:["站位","短上杆","上杆顶点","下杆通过","收杆"],
    checks:[
      [0,"knee",140,170,"站位屈膝","稍微站高一点。","膝盖微屈，不要锁直。"],
      [2,"elbow",85,155,"上杆肘角","手肘收得过紧，双手离身体远一点。","手肘放松，让手臂自然折叠。"],
      [3,"trunk",10,50,"下杆姿态","从髋部稍向前倾。","减小前倾幅度，稳住重心。"],
    ],
  },
  chip: {
    title:"高尔夫切杆", en:"Chip shot", hand:"惯用侧",
    guide:"从正面拍到双手和双脚。双手小幅向后带，再向前挥过起始位置，停住收杆。",
    phases:["站位","向后带杆","短上杆顶点","向前送杆","收杆"],
    checks:[
      [0,"knee",145,175,"站位屈膝","稍微抬高臀部。","双膝放松一点。"],
      [2,"elbow",125,180,"手臂空间","手肘弯得太多，减小带杆幅度。",""],
      [4,"trunk",8,48,"收杆姿态","保持轻微前倾。","上身过低，稍微抬起胸口。"],
    ],
  },
  putt: {
    title:"高尔夫推杆", en:"Putting", hand:"惯用侧",
    guide:"正对镜头，让双手清楚入镜。双脚站稳，用肩膀带动双手小幅后摆，再向前轻推。",
    phases:["瞄准","后摆","后摆顶点","向前轻推","停杆"],
    checks:[
      [0,"knee",145,178,"站位屈膝","膝盖弯曲较多，稍微站高一点。","膝盖放松一点。"],
      [2,"elbow",130,180,"手臂稳定","手肘收得太紧，让肩膀带动双臂。",""],
      [4,"trunk",10,55,"停杆姿态","从髋部稍微前倾。","上身前倾较多，稍微抬起胸口。"],
    ],
  },
};

function wrist(points, aspect, side, visible) {
  const [s,w,h] = [11,15,23].map(i=>points[i+side]);
  if (![s,w,h].every(visible) || h.y-s.y < .065) return null;
  const scale = h.y-s.y;
  return {x:(w.x-h.x)*aspect/scale, y:(s.y-w.y)/scale};
}

// Normalize wrist motion to torso length. Both horizontal directions are valid
// because a left-handed player or a different camera position reverses them.
export function inspectStroke(clip, sport, hand, visible) {
  const aspect=clip.width/clip.height, side=Number(hand==="right");
  const samples=clip.frames.map(({points},i)=>{
    const p=wrist(points,aspect,side,visible);
    return p && {...p,i};
  }).filter(Boolean);
  if(samples.length < Math.max(8,clip.frames.length*.5)) return null;
  const start=samples[0], last=samples.at(-1);
  const between=(a,b)=>samples.filter(p=>p.i>a.i && p.i<b.i);
  const middle=(a,b)=>between(a,b).sort((p,q)=>Math.abs(2*p.i-a.i-b.i)-Math.abs(2*q.i-a.i-b.i))[0];
  const extreme=(list,score)=>list.reduce((best,p)=>!best||score(p)>score(best)?p:best,null);
  const inner=between(start,last).filter(p=>p.i-start.i>=2 && last.i-p.i>=2);
  let peak, finish=last;
  if (sport==="serve") {
    peak=extreme(inner,p=>p.y);
    if(!peak || peak.y<.6 || peak.y-start.y<.65 || peak.y-last.y<.5) return null;
  } else if (sport==="backhand") {
    const left=extreme(samples,p=>-p.x), right=extreme(samples,p=>p.x);
    if(right.x-left.x<.65) return null;
    const [a,b]=left.i<right.i?[left,right]:[right,left];
    const center=middle(a,b);
    const end=extreme(samples.filter(p=>center && p.i>=center.i+2),p=>p.y);
    if (!center || !end) return null;
    const pre=middle(a,center), follow=middle(center,end);
    return pre && follow ? [a.i,pre.i,center.i,follow.i,end.i] : null;
  } else if (sport==="volley") {
    peak=extreme(inner,p=>Math.abs(p.x-start.x));
    if(!peak || Math.abs(peak.x-start.x)<.22 || Math.abs(peak.x-last.x)<.15) return null;
  } else {
    // Find a backswing followed by a change of direction and a follow-through.
    const vertical=sport==="halfSwing";
    const axis=p=>vertical?p.y:p.x;
    const min=vertical?.32:sport==="chip"?.16:.07;
    for (const p of inner) {
      const delta=axis(p)-axis(start);
      if(Math.abs(delta)<min || (vertical && delta<0)) continue;
      const after=extreme(samples.filter(q=>q.i>p.i+1),q=>(axis(p)-axis(q))*Math.sign(delta));
      if(!after || (axis(p)-axis(after))*Math.sign(delta)<Math.abs(delta)*.75) continue;
      if(!peak || Math.abs(delta)>Math.abs(axis(peak)-axis(start))) {
        peak=p;
        finish=after;
      }
    }
    if(!peak) return null;
  }
  const pre=middle(start,peak), follow=middle(peak,finish);
  return pre && follow ? [start.i,pre.i,peak.i,follow.i,finish.i] : null;
}

export function strokeCue(points,aspect,sport,hand,angles,visible,phase) {
  const p=wrist(points,aspect,Number(hand==="right"),visible);
  if (!p) return;
  phase.start ??= p;
  const dx=Math.abs(p.x-phase.start.x);
  if(sport==="serve" ? p.y<.55 : sport==="halfSwing" ? p.y-phase.start.y<.25 :
      dx < (sport==="putt"?.06:sport==="chip"?.13:.2)) return;
  const [,metric,min,max,,low,high]=strokes[sport].checks[1];
  const value=angles[metric];
  if(value==null) return;
  const delta=value-Math.max(min,Math.min(max,value));
  return {key:sport,delta,value,joint:"肘角",kind:delta?"adjust":"good",
    text:delta<0?low:delta>0?high:"手臂位置合适，保持平稳。",
    en:delta<0?"Give your elbow more room.":delta>0?"Soften your elbow.":"Good arm position. Stay steady."};
}
