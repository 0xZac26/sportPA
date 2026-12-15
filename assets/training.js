import { exercises, fitnessCue, englishCue, inspectFitness, actionOptions } from "./fitness.js";
import { strokes, strokeCue } from "./strokes.js";

export function sportPicker(h, {manual, choose, disabled, titles, icon}) {
  return h("label", null, titles[manual].title, icon,
    h("select", {
      "aria-label": "实时运动项目", disabled, value:manual,
      onChange:event=>choose(event.target.value),
    },...actionOptions(h,titles)));
}

export function createCoach({analyze, distance, findRaise, visible, moved, measure, cue, stabilize, titles, names}) {
  let missed = false;
  let rep = {};
  let phase = {};
  let hadCue = false;
  let waitingForAddress = false;

  function resetRep() {
    waitingForAddress = false;
    rep = {};
    phase = {};
    hadCue = false;
  }

  // Recognize the return to standing or arms-down position without requiring
  // the user to pause after every squat or raise. Don't cut a swing in half
  // just because one bent arm briefly passed through shoulder height.
  function returnedToStart(frames, aspect, sport, hand) {
    if (frames.length < 6) return false;
    if (exercises[sport]) {
      if (distance(frames[0].points,frames.at(-1).points,aspect) >= .042) return false;
      return !!inspectFitness({frames,width:aspect,height:1},sport,hand,measure,visible);
    }
    if (sport !== "squat" && sport !== "raise") return false;
    if (frames.length < 12) return false;
    const points = frames.at(-1).points;
    return [0, 1].some(side => {
      const hand = side ? "right" : "left";
      const shoulder = points[11 + side], hip = points[23 + side], wrist = points[15 + side];
      if (!visible(shoulder) || !visible(hip)) return false;
      const torso = hip.y - shoulder.y;
      if (torso < .06) return false;
      if (sport === "squat" && measure(points, aspect, hand).knee > 155) {
        const start = frames[0].points[23 + side];
        if (visible(start) && Math.abs(start.y - hip.y) < .18 * torso &&
            frames.filter(f => {
              const low = f.points[23 + side];
              return visible(low) && low.y - start.y > .38 * torso &&
                (measure(f.points, aspect, hand).knee ?? 180) < 130;
            }).length >= 3) return true;
      }
      if (sport !== "raise") return false;
      if (!visible(wrist) || wrist.y - shoulder.y < .88 * torso) return false;
      const raise = findRaise(frames, side, aspect, visible);
      return Boolean(raise);
    });
  }

  function segment(frame, width, height, sport, hand) {
    const aspect = width / height;
    const frames = rep.frames ??= [];
    const previous = frames.at(-1);
    frames.push(frame);
    const first = frames[0];
    const duration = frame.t - first.t;
    const travel = distance(first.points, frame.points, aspect);
    const sensitivity = sport==="putt" ? .3 : sport==="chip" ? .6 : 1;
    if (!rep.moved) {
      if (travel > .045*sensitivity) {
        rep.moved = true;
        rep.lastMotion = frame.t;
      } else if (duration > 1) frames.shift();
      return;
    }
    const recent = frames.find(f => f.t >= frame.t - .32);
    if (distance(recent.points, frame.points, aspect) > .035*sensitivity ||
        distance(previous.points, frame.points, aspect) > .045*sensitivity) rep.lastMotion = frame.t;
    // Give a stationary backswing or a held squat time to continue.
    const settled = frame.t - rep.lastMotion >= (travel > .085 ? 1.2 : .72);
    if (duration >= 10 || (duration >= 1 &&
        (settled || returnedToStart(frames, aspect, sport, hand)))) {
      return {frames, width, height, duration};
    }
  }

  function observe(frame, width, height, {manual:sport, side}) {
    const aspect = width / height;
    const hand = side || "right";
    // Lowering the club after the finish isn't a second swing. Wait for
    // the hands to drop back to the address position before measuring again.
    if (waitingForAddress) {
      const offset = Number(hand === "right");
      const [shoulder,wrist,hip] = [11,15,23].map(i=>frame.points[i+offset]);
      if (![shoulder,wrist,hip].every(visible) ||
          wrist.y < shoulder.y + .5*(hip.y-shoulder.y)) return;
      waitingForAddress = false;
      rep.frames = [];
    }
    const clip = segment(frame, width, height, sport, hand);
    if (clip) {
      const coached = hadCue;
      resetRep();
      rep.frames = [frame];
      if (!moved(clip.frames, aspect) && !exercises[sport] && !strokes[sport]) return;
      const result = analyze({sport, hand, clip});
      if (result.warning) {
        if (missed || coached) return;
        missed = true;
        return {kind:"guide",text:"请再试一次。" + titles[sport].guide,
          en:"Try another full " + names[sport].toLowerCase() + ". Pause at the end."};
      }
      missed = false;
      waitingForAddress = sport === "golf";
      return summarize(result, clip, {sport, hand});
    }
    if (strokes[sport]) {
      const angles=measure(frame.points,aspect,hand);
      const next=strokeCue(frame.points,aspect,sport,hand,angles,visible,phase);
      if (!next || !rep.moved) return;
      const message=stabilize(phase,next,frame.t*1000);
      if (message) hadCue=true;
      return message;
    }
    if (exercises[sport]) {
      const next = fitnessCue(frame.points, aspect, sport, hand, measure, visible, phase);
      if (!next || !rep.moved) return;
      const message = stabilize(phase, next, frame.t * 1000);
      if (message) hadCue = true;
      return message;
    }
    if (!rep.moved) return;
    const angles = measure(frame.points, aspect, hand);
    const next = cue(frame.points, angles, sport, Number(hand === "right"), phase.last);
    // A knee opening on the way up is not a shallow squat. Likewise a
    // wrist below shoulder height during the return is not a low raise.
    if (sport === "squat" && angles.knee != null) {
      phase.deepest = Math.min(phase.deepest ?? Infinity, angles.knee);
      if (next.key === "depth" && angles.knee > phase.deepest + 6) return;
    }
    if (sport === "raise" && next.key === "raise") {
      if (next.delta >= 0) phase.reachedHeight = true;
      if (phase.reachedHeight && next.delta < 0) return;
    }
    const message = stabilize(phase, next, frame.t * 1000);
    if (!message || message.kind === "guide") return;
    hadCue = true;
    return message;
  }

  return {observe, resetRep};
}

function summarize(result, clip, {sport, hand}) {
  const issue = result.issues[0];
  if (issue && (exercises[sport] || strokes[sport])) return {
    kind: "adjust", text: issue.phase + "时，" + issue.advice,
    en: englishCue(issue.metric, issue.delta),
  };
  if (issue) {
    // Use the highest-priority issue from the review, with a short spoken cue.
    const corrections = {
      knee: ["膝盖弯得过多，臀部抬高一点。", "膝盖弯得不够，再屈膝一点。"],
      elbow: ["手肘收得太紧，再伸开一点。", "手臂太直，手肘稍微弯一点。"],
      trunk: ["上身不稳，放慢一点。", "上身前倾过多，胸口抬一点。"],
      hip: ["髋部没有伸展，站直一点。", "髋部伸展过度，站稳身体。"],
    };
    const english = {
      knee: ["Too much knee bend. Lift your hips slightly.", "Bend your knees a little more."],
      elbow: ["Your elbow is tucked in. Open it a little.", "Relax your elbow a little."],
      trunk: ["Steady your torso.", "Lift your chest a little."],
      hip: ["Extend your hips as you stand.", "Stand steady."],
    };
    if (sport === "squat") corrections.knee[1] = "蹲得偏浅，臀部再往后下方坐一点。";
    const direction = Number(issue.delta > 0);
    return {
      kind: "adjust",
      text: issue.phase + "时，" + corrections[issue.metric][direction],
      en: english[issue.metric][direction],
    };
  }
  if (result.score == null) return {
    kind: "guide", text: "部分关节被挡住了，请侧身再试一次。", en: "Some joints were hidden. Try again from the side.",
  };
  if (sport === "raise") {
    const points = clip.frames[result.phases[2].index].points;
    const side = Number(hand === "right");
    const shoulder = points[11 + side].y;
    const level = (shoulder - points[15 + side].y) / (points[23 + side].y - shoulder);
    if (Math.abs(level) > .18) return {
      kind: "adjust",
      text: level > 0 ? "手抬高了，到肩高就停。" : "手偏低，再抬到肩膀的高度。",
      en: level > 0 ? "Lower your wrists to shoulder height." : "Lift your wrists to shoulder height.",
    };
  }
  return {kind: "good", text: "这次动作挺稳，保持这个节奏。", en: "Nice work. Keep that rhythm."};
}

// Never cancel a sentence to start the next one. Keep only one relevant
// follow-up so rapid camera updates cannot build up a backlog of speech.
export function createSpeaker(speak) {
  let active, pending, watchdog;

  function clear() {
    clearTimeout(watchdog);
    active = pending = null;
  }

  function offer(message, language) {
    if (active) {
      if (!pending || message.corrected ||
          message.kind === "adjust" || pending.message.kind !== "adjust") {
        pending = {message, language};
      }
      return;
    }
    const utterance = speak(message, language);
    if (!utterance) return;
    active = utterance;
    function finish() {
      if (active !== utterance) return;
      const next = pending;
      clear();
      if (next && !document.hidden) offer(next.message, next.language);
    }
    utterance.onend = utterance.onerror = finish;
    watchdog = setTimeout(finish, 10000);
  }
  return {offer, clear};
}
