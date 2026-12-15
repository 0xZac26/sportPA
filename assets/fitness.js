import {tennisIds, golfIds} from "./strokes.js";
import {poseIcon, simpleGuide} from "./pose-icons.js";
// Exercise IDs are also used for saved sessions. Keep squat and raise compatible.
export const sections = {
  "下肢": ["squat", "lunge", "sideLunge", "hinge"],
  "肩部与手臂": ["raise", "lateral", "curl", "extension"],
  "胸背": ["pushup", "kneeling", "row", "reverseFly"],
  "核心与臀部": ["bridge", "crunch", "legRaise", "sideBend"],
  "全身训练": ["press", "thruster", "jack", "highKnee"],
};
export const fitnessIds = Object.values(sections).flat();
export const floorIds = ["bridge", "pushup", "crunch", "kneeling", "legRaise"];
export const armIds = ["raise", "lateral", "curl", "press", "row", "reverseFly", "extension"];

export const exercises = {
  sideLunge: {
    title: "侧弓步", en: "Lateral lunge", hand: "屈膝侧",
    guide: "面对镜头，双脚分开站宽。向选定的一侧屈膝坐下，另一腿保持伸展，再回到中间。",
    phases: ["宽站距准备", "重心侧移", "侧蹲最低点", "蹬地起身", "回到中间"],
    checks: [
      [0, "trunk", 0, 15, "起始站姿", "", "站直，把重心放在双脚中间。"],
      [2, "knee", 85, 135, "侧蹲幅度", "蹲得较深，稍微抬高臀部。", "在舒服的范围内，臀部再往后坐一点。"],
      [4, "knee", 150, 180, "起身伸展", "向上站稳，再开始下一次。", ""],
    ],
  },
  highKnee: {
    title: "高抬腿", en: "High knees", hand: "观察侧",
    guide: "侧面对着镜头，原地交替抬腿，把膝盖抬向腰部再放下。选择靠近镜头的腿。",
    phases: ["站立准备", "屈膝抬腿", "抬腿最高点", "下放", "脚落地"],
    checks: [
      [1, "trunk", 0, 18, "躯干稳定", "", "上身保持直立，避免后仰。"],
      [2, "hip", 70, 110, "抬腿高度", "抬腿幅度稍大，膝盖到腰附近就好。", "站稳后，膝盖再向腰部抬一点。"],
      [4, "knee", 135, 180, "落地姿势", "落地时稳住膝盖，放慢节奏。", ""],
    ],
  },
  sideBend: {
    title: "站姿侧屈", en: "Standing side bend",
    guide: "面对镜头站直，双脚踩稳。手沿大腿向下滑，上身向一侧轻轻弯，再回正。",
    phases: ["站直", "向侧面弯", "侧屈", "缓慢回正", "回到直立"],
    checks: [
      [0, "trunk", 0, 10, "准备姿势", "", "先站直，肩膀放松。"],
      [2, "trunk", 15, 32, "侧屈幅度", "在舒适范围内，再向侧面弯一点。", "侧弯幅度偏大，收回一点。"],
      [4, "trunk", 0, 10, "回正姿势", "", "上身回到正中再换边。"],
    ],
  },
  kneeling: {
    title: "跪姿俯卧撑", en: "Knee push-up",
    guide: "从侧面拍全身，双膝和手掌撑地。肩、髋、膝保持一条线，屈肘下落，再推起。",
    phases: ["跪姿支撑", "屈肘", "最低点", "推起", "回到支撑"],
    checks: [
      [1, "hip", 150, 180, "躯干对齐", "收紧腹部，肩、髋、膝一起下降。", ""],
      [2, "elbow", 75, 115, "下落幅度", "下落偏深，减小幅度。", "手肘再弯一点，让胸口慢慢靠近地面。"],
      [4, "elbow", 150, 180, "推起伸展", "双手推地，慢慢伸展手臂。", ""],
    ],
  },
  legRaise: {
    title: "仰卧举腿", en: "Lying leg raise",
    guide: "侧面拍全身，仰卧，双腿一起向上抬，再慢慢放下。腰部保持贴地。",
    phases: ["仰卧", "抬起双腿", "举腿最高点", "控制下放", "回到起点"],
    checks: [
      [1, "knee", 145, 180, "双腿伸展", "双腿稍微伸展，膝盖保持放松。", ""],
      [2, "hip", 78, 115, "举腿幅度", "腿到竖直附近就好，减少向头部倾斜。", "腰部贴稳，在舒适范围内把腿再抬高一点。"],
      [3, "knee", 140, 180, "下放控制", "下放时双腿保持自然伸展。", ""],
    ],
  },
  thruster: {
    title: "深蹲推举", en: "Squat to press",
    guide: "斜侧面拍全身，双手放在肩旁。先蹲下，再站起把手举过头顶，最后回到肩旁。",
    phases: ["肩旁准备", "深蹲最低点", "向上推举", "手臂下放", "回到肩旁"],
    checks: [
      [1, "knee", 80, 125, "下蹲幅度", "蹲得较深，减小幅度。", "先把臀部向后坐，蹲稳再起身。"],
      [2, "elbow", 150, 180, "推举伸展", "站稳后，双手再向上延伸一点。", ""],
      [4, "trunk", 0, 16, "还原姿势", "", "双手回到肩旁时，身体保持直立。"],
    ],
  },
  reverseFly: {
    title: "俯身反向飞鸟", en: "Bent-over reverse fly", hand: "观察侧",
    guide: "从斜前方拍摄，屈髋俯身。双臂自然下垂，向两侧展开到接近肩高，再收回。",
    phases: ["俯身准备", "向外展开", "双臂打开", "控制下放", "双臂回落"],
    checks: [
      [0, "trunk", 22, 78, "俯身角度", "从髋部再向前折叠一点。", "抬起胸口，减小前倾幅度。"],
      [2, "elbow", 135, 175, "手臂舒展", "手肘弯得较多，双手向两侧伸远一点。", "手肘稍微放松，保留自然弯曲。"],
      [3, "trunk", 22, 78, "俯身稳定", "放下手臂时，保持俯身。", "稍微抬起胸口，保持稳定。"],
    ],
  },
  extension: {
    title: "过顶臂屈伸", en: "Overhead triceps extension", hand: "训练侧",
    guide: "从侧面拍摄。手臂向上举，保持上臂靠近耳朵，弯肘把手放到脑后，再向上伸直。",
    phases: ["举起手臂", "向后屈肘", "脑后位置", "向上伸臂", "手回到头顶"],
    checks: [
      [0, "elbow", 145, 180, "起始伸展", "先把手臂向上伸展。", ""],
      [2, "elbow", 65, 110, "屈肘幅度", "弯曲幅度偏大，手稍微抬高一些。", "稳住上臂，让手再向脑后落一点。"],
      [4, "trunk", 0, 15, "躯干稳定", "", "手向上伸时，避免身体后仰。"],
    ],
  },
  lunge: {
    title: "弓步蹲", en: "Split squat", hand: "前腿",
    guide: "侧身分腿站好，双脚不换位。屈膝下蹲，再起身，拍全两只脚。",
    phases: ["分腿站立", "屈膝下蹲", "最低点", "向上发力", "回到站立"],
    checks: [
      [2, "knee", 75, 115, "前腿屈膝", "前膝弯得较多，缩小下蹲幅度。", "在舒适范围内，重心再下移一点。"],
      [3, "trunk", 0, 32, "起身稳定", "", "上身前倾较多，起身时抬起胸口。"],
      [4, "hip", 145, 180, "髋部伸展", "站稳后再伸展髋部。", ""],
    ],
  },
  hinge: {
    title: "髋铰链", en: "Hip hinge",
    guide: "从侧面拍全身。双膝微屈，臀部向后推，上身随髋部前倾，再回到直立。",
    phases: ["直立", "髋部后移", "折髋", "髋部前移", "站稳"],
    checks: [
      [1, "knee", 135, 175, "膝盖弯曲", "膝盖弯得较多，试着把臀部向后推。", "膝盖稍微放松。"],
      [2, "hip", 70, 125, "折髋幅度", "减小折髋幅度，保持稳定。", "臀部再向后移一点。"],
      [4, "trunk", 0, 15, "还原姿态", "", "回到直立再开始下一次。"],
    ],
  },
  bridge: {
    title: "臀桥", en: "Glute bridge",
    guide: "从侧面拍摄，仰卧屈膝，双脚踩地。抬起髋部，稍停再放下。",
    phases: ["仰卧准备", "抬髋", "最高点", "缓慢下放", "回落"],
    checks: [
      [0, "knee", 60, 115, "脚跟位置", "脚跟离臀部稍远一点。", "脚跟往臀部收一点。"],
      [2, "hip", 155, 180, "髋部伸展", "髋部偏低，试着让肩、髋和膝接近一条直线。", ""],
      [3, "knee", 65, 125, "下放支撑", "脚跟向外移一点。", "脚跟稍微收近，脚掌踩稳。"],
    ],
  },
  lateral: {
    title: "侧平举", en: "Lateral raise", hand: "观察侧",
    guide: "正对镜头，双手从身体两侧向外抬至肩高，再慢慢放下，手腕全程入镜。",
    phases: ["手臂下垂", "向外抬起", "肩高位置", "控制下放", "回落"],
    checks: [
      [1, "elbow", 135, 175, "抬臂肘角", "手肘收得太紧，向两侧展开。", "手肘放松，保留自然弯曲。"],
      [2, "trunk", 0, 12, "上身稳定", "", "上身偏斜，保持身体居中。"],
      [3, "elbow", 135, 175, "下放肘角", "下放时手臂再展开一点。", "手肘不要锁直。"],
    ],
  },
  curl: {
    title: "站姿弯举", en: "Standing curl", hand: "训练侧",
    guide: "从侧面拍到肩、肘、手和髋部。上臂靠近身体，屈肘把手抬向肩膀，再慢慢放下。",
    phases: ["手臂下垂", "屈肘", "最高点", "缓慢下放", "还原"],
    checks: [
      [0, "elbow", 145, 180, "起始肘角", "准备时手臂再展开一点。", ""],
      [2, "elbow", 30, 75, "弯举幅度", "不用挤到肩膀，放松手腕。", "上臂保持稳定，手再靠近肩膀一点。"],
      [3, "trunk", 0, 15, "身体稳定", "", "身体有些摇摆，放慢下放速度。"],
    ],
  },
  press: {
    title: "肩上推举", en: "Overhead press", hand: "训练侧",
    guide: "正面或斜侧面站立，双手在肩旁，向上推起再回到肩旁。头顶留出一臂空间。",
    phases: ["肩旁准备", "向上推", "最高点", "控制下放", "回到肩旁"],
    checks: [
      [0, "elbow", 60, 115, "起始肘角", "手肘展开一点。", "起始位置手腕再靠近肩部。"],
      [2, "elbow", 150, 180, "推举伸展", "手臂还有些弯，向上延伸一点。", ""],
      [3, "trunk", 0, 15, "躯干稳定", "", "保持躯干直立，避免借力摆动。"],
    ],
  },
  pushup: {
    title: "俯卧撑", en: "Push-up",
    guide: "从侧面拍到肩、手腕、髋和脚踝。从直臂支撑开始，屈肘下落，再推起。",
    phases: ["直臂支撑", "下落", "最低点", "推起", "支撑还原"],
    checks: [
      [1, "hip", 155, 180, "躯干对齐", "让肩、髋和膝接近一条直线。", ""],
      [2, "elbow", 70, 110, "下落幅度", "下降较深，缩小到舒适的范围。", "手肘弯曲较少，可在舒适范围内慢慢下落。"],
      [4, "elbow", 150, 180, "还原伸展", "手掌推地，手臂再伸展一点。", ""],
    ],
  },
  row: {
    title: "俯身划船", en: "Bent-over row", hand: "训练侧",
    guide: "侧身站立，先屈髋俯身。保持上身角度，手臂从下垂拉向腰侧，再缓慢还原。",
    phases: ["俯身准备", "向后拉", "收肘", "缓慢下放", "还原"],
    checks: [
      [1, "trunk", 30, 75, "俯身角度", "从髋部适度向前折叠。", "减小前倾幅度，保持支撑。"],
      [2, "elbow", 50, 110, "收肘幅度", "手肘收得过紧，减小弯曲幅度。", "手肘沿身体向后拉一点。"],
      [4, "elbow", 140, 180, "手臂还原", "慢慢把手臂向下伸展。", ""],
    ],
  },
  crunch: {
    title: "卷腹", en: "Crunch",
    guide: "从侧面拍摄。仰卧屈膝，双脚着地，抬起肩部向腹部卷起，再慢慢放下。",
    phases: ["仰卧准备", "卷起", "最高点", "缓慢下放", "回落"],
    checks: [
      [0, "knee", 60, 115, "屈膝准备", "脚跟离臀部稍远一点。", "脚跟稍微收近。"],
      [2, "hip", 65, 120, "卷起幅度", "卷起幅度偏大，缩小一点。", "肩膀轻轻离地，避免拉头借力。"],
      [3, "knee", 60, 120, "下放支撑", "脚跟稍微向前移。", "双脚靠近臀部一些。"],
    ],
  },
  jack: {
    title: "开合跳", en: "Jumping jack", hand: "观察侧",
    guide: "正面全身入镜。双腿跳开时双手向上举，手脚再一起收回。头顶和两侧留出空间。",
    phases: ["并脚准备", "跳开", "打开", "收回", "落地"],
    checks: [
      [1, "elbow", 130, 180, "摆臂伸展", "双臂向外展开一点。", ""],
      [2, "trunk", 0, 15, "身体平衡", "", "身体有些偏斜，保持重心居中。"],
      [4, "knee", 130, 175, "落地缓冲", "减小跳跃幅度，轻轻落地。", "膝盖稍微弯曲，轻柔缓冲。"],
    ],
  },
};

for (const rule of Object.values(exercises)) rule.hand ??= "靠近镜头的一侧";

// Normalize distances by torso length after compensating for camera aspect.
function sample(points, aspect, side, measure, visible) {
  const [s,e,w,h,k,a] = [11,13,15,23,25,27].map(i => points[i+side]);
  if (!visible(s) || !visible(h)) return null;
  const size = Math.hypot((s.x-h.x)*aspect,s.y-h.y);
  if (size < .07) return null;
  const level = p => visible(p) ? (s.y-p.y)/size : null;
  const spread = (p,q) => visible(p) && visible(q) ? Math.abs(p.x-q.x)*aspect/size : null;
  return {
    ...measure(points,aspect,side ? "right" : "left"),
    size, shoulder:s.y, pelvis:h.y, vertical:(h.y-s.y)/size,
    handLevel:level(w), otherLevel:level(points[16-side]),
    hands:spread(w,points[16-side]), feet:spread(a,points[28-side]),
    kneeLift:visible(k) ? (h.y-k.y)/size : null,
    ankleLift:visible(a) ? (h.y-a.y)/size : null,
    arm:visible(e) ? (e.y-s.y)/size : null,
    standing:visible(a) && a.y-h.y > .65*size,
  };
}

// A complete exercise must enter the start pose, move through the active
// phase and return. Avoid classifying a single static pose as a repetition.
const patterns = {
  sideLunge: {
    start: p => p.standing && p.feet > 1.15 && p.knee > 148,
    motion: (p,b) => p.feet > 1 && p.knee > 45 && p.knee < 145 &&
      b.knee-p.knee > 20 && p.pelvis-b.pelvis > .16*b.size ? 180-p.knee : 0,
  },
  highKnee: {
    start: p => p.standing && p.knee > 140 && p.vertical > .82,
    motion: (p,b) => p.kneeLift != null && p.kneeLift > -.5 &&
      p.kneeLift-b.kneeLift > .33 && p.knee > 24 && p.knee < 145 &&
      p.vertical > .78 ? p.kneeLift-b.kneeLift : 0,
  },
  sideBend: {
    start: p => p.standing && p.trunk != null && p.trunk <= 10,
    motion: (p,b) => p.trunk > 11 && p.trunk-b.trunk > 8 &&
      Math.abs(p.pelvis-b.pelvis) < .17*b.size ? p.trunk : 0,
  },
  kneeling: {
    start: p => Math.abs(p.vertical) < .77 && p.elbow > 135 && p.handLevel < -.4 &&
      p.hip > 130 && p.knee > 35 && p.knee < 155,
    motion: (p,b) => p.elbow > 20 && p.elbow < 135 && b.elbow-p.elbow > 30 &&
      p.shoulder-b.shoulder > .16*b.size && p.handLevel < -.08 ? 180-p.elbow : 0,
  },
  legRaise: {
    start: p => Math.abs(p.vertical) < .32 && p.hip > 142 && p.knee > 132 &&
      p.ankleLift != null && Math.abs(p.ankleLift) < .65,
    motion: (p,b) => p.hip > 40 && p.hip < 138 && p.ankleLift > .74 &&
      p.ankleLift-b.ankleLift > .55 && Math.abs(p.pelvis-b.pelvis) < .2*b.size
      ? 180-p.hip : 0,
  },
  thruster: {
    start: p => p.knee > 143 && patterns.press.start(p),
    prepare: (p,b) => p.knee > 40 && p.knee < 138 && p.pelvis-b.pelvis > .23*b.size
      ? 180-p.knee : 0,
    motion: (p,b) => p.knee > 130 ? patterns.press.motion(p,b) : 0,
  },
  reverseFly: {
    start: p => p.vertical > .1 && p.vertical < .96 && p.handLevel < -.48 &&
      p.otherLevel < -.48 && p.hands != null,
    motion: (p,b) => p.hands > Math.max(1.6,b.hands+.7) && p.handLevel != null &&
      p.otherLevel != null && p.handLevel > -.48 && p.otherLevel > -.48 &&
      Math.abs(p.shoulder-b.shoulder) < .3*b.size ? p.hands : 0,
  },
  extension: {
    start: p => p.vertical > .84 && p.handLevel > .6 && p.elbow > 135,
    motion: (p,b) => p.arm != null && p.arm < -.15 && p.elbow > 15 && p.elbow < 130 &&
      b.elbow-p.elbow > 30 && b.handLevel-p.handLevel > .23 ? 180-p.elbow : 0,
  },
  jack: {
    start: p => p.standing && p.feet != null && p.feet < .85 && p.handLevel < -.4,
    motion: (p,b) => p.feet > b.feet+.54 && p.handLevel > .2 && p.otherLevel > .2
      ? p.feet-b.feet + Math.min(p.handLevel,p.otherLevel) : 0,
  },
  lateral: {
    start: p => p.vertical > .85 && p.handLevel < -.6 && p.otherLevel < -.6 && p.hands > .25,
    motion: (p,b) => p.hands > Math.max(1.65,b.hands+.85) && p.handLevel != null &&
      p.otherLevel != null && p.handLevel > -.45 && p.otherLevel > -.45 &&
      Math.abs(p.handLevel-p.otherLevel) < .4 &&
      (p.feet == null || b.feet == null || Math.abs(p.feet-b.feet) < .35) ? p.hands : 0,
  },
  curl: {
    // A swing can pass through a flexed elbow but the elbow then lifts
    // away from the torso. Don't join it to the next ready position.
    interrupted: p => p.handLevel > .3 || (p.arm != null && p.arm < .16),
    start: p => p.vertical > .87 && p.elbow > 135 && p.handLevel < -.55,
    motion: (p,b) => p.vertical > .85 && p.arm > .26 && p.elbow > 10 &&
      p.elbow < 108 && b.elbow-p.elbow > 48 && p.handLevel > b.handLevel+.43 &&
      p.handLevel < .35 && Math.abs(p.pelvis-b.pelvis) < b.size*.25 ? 180-p.elbow : 0,
  },
  press: {
    start: p => p.vertical > .86 && p.elbow > 30 && p.elbow < 128 &&
      p.handLevel != null && Math.abs(p.handLevel) < .48,
    motion: (p,b) => p.vertical > .86 && p.handLevel > .68 && p.otherLevel > .55 &&
      p.elbow > 122 && p.elbow-b.elbow > 28 && Math.abs(p.pelvis-b.pelvis) < b.size*.24
      ? p.handLevel : 0,
  },
  row: {
    start: p => p.vertical > .18 && p.vertical < .86 && p.elbow > 135 && p.handLevel < -.55 && p.standing,
    motion: (p,b) => p.elbow > 20 && p.elbow < 125 && b.elbow-p.elbow > 38 &&
      p.handLevel > b.handLevel+.26 && Math.abs(p.vertical-b.vertical) < .19 &&
      Math.abs(p.shoulder-b.shoulder) < b.size*.28 && p.arm != null && p.arm < .32
      ? 180-p.elbow : 0,
  },
  lunge: {
    start: p => p.standing && p.feet > .95 && p.knee > 140,
    motion: (p,b) => p.feet > .95 && Math.abs(p.feet-b.feet) < .35 &&
      p.knee > 35 && p.knee < 137 && b.knee-p.knee > 29 && p.vertical > .7 &&
      p.pelvis-b.pelvis > b.size*.26 ? 180-p.knee : 0,
  },
  hinge: {
    start: p => p.standing && p.vertical > .92 && p.hip > 145 && p.knee > 135,
    motion: (p,b) => p.standing && p.knee > 125 && p.hip > 35 && p.hip < 134 &&
      p.vertical < .77 && Math.abs(p.pelvis-b.pelvis) < .35*b.size &&
      p.shoulder-b.shoulder > .24*b.size ? 180-p.hip : 0,
  },
  pushup: {
    start: p => Math.abs(p.vertical) < .67 && p.elbow > 135 && p.handLevel < -.42 && p.hip > 135 && p.knee > 135,
    motion: (p,b) => p.elbow > 20 && p.elbow < 128 && b.elbow-p.elbow > 35 &&
      p.hip > 125 && p.shoulder-b.shoulder > .18*b.size && p.handLevel < -.08
      ? 180-p.elbow : 0,
  },
  bridge: {
    start: p => Math.abs(p.vertical) < .32 && p.knee > 35 && p.knee < 132 && !p.standing,
    motion: (p,b) => p.hip > 120 && b.pelvis-p.pelvis > .23*b.size &&
      Math.abs(p.shoulder-b.shoulder) < .16*b.size ? (b.pelvis-p.pelvis)/b.size : 0,
  },
  crunch: {
    start: p => Math.abs(p.vertical) < .26 && p.knee > 35 && p.knee < 132 && !p.standing,
    motion: (p,b) => p.hip > 30 && p.hip < 135 && b.shoulder-p.shoulder > .22*b.size &&
      Math.abs(p.pelvis-b.pelvis) < .15*b.size ? (b.shoulder-p.shoulder)/b.size : 0,
  },
};

function cycle(samples, pattern) {
  let start, peak, best, preparation, strength = 0, hits = 0;
  for (let i = 0; i < samples.length; ++i) {
    const p = samples[i];
    if (!p) continue;
    if (pattern.interrupted?.(p)) {
      start = undefined;
      strength = hits = 0;
      continue;
    }
    if (start == null) {
      preparation = undefined;
      if (pattern.start(p)) start = i;
      continue;
    }
    const base = samples[start];
    // A squat-to-press requires an actual squat before the overhead press.
    if (pattern.prepare && !hits) {
      const depth = pattern.prepare(p,base);
      if (depth > (preparation?.depth ?? 0)) preparation = {index:i,depth};
      if (!preparation) continue;
    }
    const returned = pattern.start(p) &&
      Math.abs(p.pelvis-base.pelvis) < .12*base.size &&
      Math.abs(p.shoulder-base.shoulder) < .12*base.size &&
      (pattern===patterns.highKnee || base.handLevel == null || p.handLevel == null ||
        Math.abs(p.handLevel-base.handLevel) < .20);
    if (returned && hits) {
      if (hits >= 2 && peak-start >= 2 && i-peak >= 2 && (!best || strength > best.strength)) {
        best = {start, peak, end:i, strength, preparation};
      }
      start = i;
      preparation = undefined;
      strength = hits = 0;
    } else {
      const value = pattern.motion(p,base);
      if (value > 0) hits++;
      if (value > strength) {
        peak = i;
        strength = value;
      }
    }
  }
  return best;
}

function observations(clip, side, measure, visible) {
  return clip.frames.map(f => sample(f.points, clip.width/clip.height, side, measure, visible));
}

export function inspectFitness(clip, sport, hand, measure, visible) {
  const samples = observations(clip, Number(hand==="right"), measure, visible);
  const match = cycle(samples, patterns[sport]);
  if (!match) return null;
  const {start,peak,end} = match;
  return [start,match.preparation?.index ?? Math.floor((start+peak)/2),peak,Math.floor((peak+end)/2),end];
}

export function fitnessCue(points, aspect, sport, hand, measure, visible, phase) {
  const p = sample(points,aspect,Number(hand==="right"),measure,visible);
  const pattern = patterns[sport];
  if (!p || !pattern) return;
  if (pattern.start(p)) phase.base ??= p;
  if (pattern.prepare && phase.base && !phase.prepared) {
    phase.prepared = pattern.prepare(p,phase.base) > 0;
    return;
  }
  if (!phase.base || !pattern.motion(p,phase.base)) return;
  const [,metric,min,max,,low,high] = exercises[sport].checks.find(([i]) => i === 2);
  const value = p[metric];
  if (value == null) return;
  const delta = value - Math.max(min,Math.min(max,value));
  return {
    key:sport, kind:delta ? "adjust" : "good", delta, value,
    joint:{knee:"膝角",elbow:"肘角",hip:"髋角",trunk:"躯干倾角"}[metric],
    text:delta < 0 ? low : delta > 0 ? high : "对了，保持稳定，慢慢还原。",
    en:delta ? englishCue(metric,delta) : "Good position. Return with control.",
  };
}

export function englishCue(metric, delta) {
  if (metric === "trunk") return delta > 0 ? "Keep your torso more upright." : "Hinge a little more from your hips.";
  const joint = {elbow:"elbow",hip:"hip",knee:"knee"}[metric];
  return delta > 0 ? "Bend your " + joint + " a little more." : "Open your " + joint + " angle slightly.";
}


export const sports = {
  squat:{name:"健身",ids:fitnessIds}, tennis:{name:"网球",ids:tennisIds}, golf:{name:"高尔夫",ids:golfIds}
};
export const supported = Object.values(sports).flatMap(s=>s.ids);
export function sportOf(id) {
  return Object.keys(sports).find(key=>sports[key].ids.includes(id));
}

function shortName(titles,id) {
  if(id==="golf") return "全挥杆";
  if(id==="tennis") return "正手挥拍";
  if(id==="backhand") return "反手挥拍";
  return titles[id].title.replace(/^(健身|高尔夫|网球)/,"");
}

export function actionOptions(h,titles) {
  return Object.values(sports).map(({name,ids})=>
    h("optgroup",{key:name,label:name},...ids.map(id=>h("option",{key:id,value:id},titles[id].title))));
}

export function ActionMenu({React,titles,choice,select,compact,onOpen}) {
  const h=React.createElement;
  const dialog=React.useRef(null);
  const heading=React.useId();
  const [preview,setPreview]=React.useState(choice);
  const key=sportOf(choice);
  const {name,ids}=sports[key];
  const option=id=>h("button",{
    key:id,type:"button","aria-pressed":preview===id,onClick:()=>setPreview(id)
  },poseIcon(h,id),shortName(titles,id));
  return h(React.Fragment,null,
    h("button",{
      className:compact?"picture-picker":"fitness-choice","aria-haspopup":"dialog",
      onClick:()=>{setPreview(choice);onOpen?.(true);dialog.current.showModal();}
    },compact?"看图选动作":h("span",null,poseIcon(h,choice),shortName(titles,choice)),
       !compact && h("span",null,"选动作 · "+ids.length,h("i",{"aria-hidden":true}))),
    h("dialog",{className:"exercise-menu menu-"+key,ref:dialog,onClose:()=>onOpen?.(false),
      "aria-labelledby":heading,onClick:event=>{if(event.target===dialog.current)dialog.current.close();}},
      h("div",{className:"exercise-panel"},
        h("div",{className:"spread"},h("h2",{id:heading},"选择"+name+"动作"),
          h("button",{"aria-label":"关闭",onClick:()=>dialog.current.close()},"×")),
        key==="squat" ? h("div",{className:"exercise-scroll"},
          ...Object.entries(sections).map(([group,items])=>h("section",{key:group},
            h("h3",null,group),h("div",{className:"exercise-options"},...items.map(option))))) :
          h("div",{className:"exercise-options stroke-options"},...ids.map(option)),
        h("p",{"aria-live":"polite"},simpleGuide[preview] || titles[preview].guide),
        h("button",{className:"primary wide",onClick:()=>{
          select(preview);dialog.current.close();
        }},"选择"+shortName(titles,preview)))));
}

export function uploadChoice(React,titles,selected,change,hand,setHand) {
  const h=React.createElement;
  return h("div",{className:"upload-choice"},
    h("div",{className:"spread upload-heading"},h("b",null,"分析动作"),
      h(ActionMenu,{React,titles,compact:true,choice:selected,select:change})),
    h("select",{className:"action-select","aria-label":"分析动作",value:selected,
      onChange:event=>change(event.target.value)},...actionOptions(h,titles)),
    h("div",{className:"spread side"},h("span",null,titles[selected].hand),
      h("div",null,...["left","right"].map(id=>h("button",{
        key:id,"aria-pressed":hand===id,onClick:()=>setHand(id),
      },id==="left"?"左侧":"右侧")))),
    h("p",{className:"tip"},simpleGuide[selected] || titles[selected].guide));
}
