// Only include movements with both a recognition rule and coaching cues.
export const groups = {
  "": { label: "全部", sports: ["basketball", "soccer", "tennis", "squat", "raise", "golf"] },
  ball: { label: "球类", sports: ["basketball", "soccer", "tennis"] },
  fitness: { label: "健身", sports: ["squat", "raise"] },
  golf: { label: "高尔夫", sports: ["golf"] },
};

export function categoryFor(sport) {
  return Object.keys(groups).find(id => id && groups[id].sports.includes(sport)) || "";
}

export function categoryPicker(h, category, choose) {
  return h("div", {className: "coach-categories", role: "group", "aria-label": "识别范围"},
    ...Object.entries(groups).map(([id, {label}]) =>
      h("button", {key: id, "aria-pressed": id === category, onClick: () => choose(id)}, label)));
}

// The select also lets a user override an incorrect match or restart detection
// without leaving the camera. A selected category is not a verified movement.
export function sportPicker(h, {category, manual, match, choose, disabled, titles, icon}) {
  const group = groups[category];
  const label = manual ? titles[manual].title : match ? "自动 · " + titles[match.sport].title
    : category ? group.label + " · 识别中" : "自动识别";
  return h("label", null, label, icon,
    h("select", {
      "aria-label": "实时运动项目", disabled,
      value: manual || (match ? "matched" : category ? "group-" + category : ""),
      onChange: event => {
        const choice = event.target.value;
        if (choice.startsWith("group-")) choose(choice.slice(6));
        else choose(categoryFor(choice), choice);
      },
    },
    match && !manual && h("option", {value: "matched", disabled: true}, label),
    h("option", {value: ""}, match ? "重新识别全部动作" : "自动识别全部动作"),
    h("optgroup", {label: "按大类识别"},
      ...Object.entries(groups).filter(([id]) => id).map(([id, group]) =>
        h("option", {key: id, value: "group-" + id}, group.label))),
    h("optgroup", {label: "直接指定动作"},
      ...groups[""].sports.map(id => h("option", {key: id, value: id}, titles[id].title)))));
}

const retry = {
  kind: "guide",
  text: "没认出动作，请再试一次，做完后停一秒。",
  en: "Try one full movement again. Pause for a second at the end.",
};

// Keep detection, rep boundaries and speech independent. A missed rep must
// never discard the selected movement or block the frames of the next rep.
export function createCoach({detect, analyze, distance, findRaise, visible, moved, measure, cue, stabilize, titles, names}) {
  let match = null;
  let missed = false;
  let rep = {};
  let phase = {};
  let hadCue = false;

  function resetRep() {
    rep = {};
    phase = {};
    hadCue = false;
  }

  // Recognize the return to standing or arms-down position without requiring
  // the user to pause after every squat or raise. Don't cut a swing in half
  // just because one bent arm briefly passed through shoulder height.
  function returnedToStart(frames, aspect, sport, category) {
    if (frames.length < 12 || (!sport && category && category !== "fitness")) return false;
    const points = frames.at(-1).points;
    return [0, 1].some(side => {
      const hand = side ? "right" : "left";
      const shoulder = points[11 + side], hip = points[23 + side], wrist = points[15 + side];
      if (!visible(shoulder) || !visible(hip)) return false;
      const torso = hip.y - shoulder.y;
      if (torso < .06) return false;
      if ((!sport || sport === "squat") && measure(points, aspect, hand).knee > 155) {
        const start = frames[0].points[23 + side];
        if (visible(start) && Math.abs(start.y - hip.y) < .18 * torso &&
            frames.filter(f => {
              const low = f.points[23 + side];
              return visible(low) && low.y - start.y > .38 * torso &&
                (measure(f.points, aspect, hand).knee ?? 180) < 130;
            }).length >= 3) return true;
      }
      if (sport && sport !== "raise") return false;
      if (!visible(wrist) || wrist.y - shoulder.y < .88 * torso) return false;
      const raise = findRaise(frames, side, aspect, visible);
      return raise && (sport === "raise" || measure(frames[raise.top].points, aspect, hand).elbow >= 95);
    });
  }

  function segment(frame, width, height, sport, category) {
    const aspect = width / height;
    const frames = rep.frames ??= [];
    const previous = frames.at(-1);
    frames.push(frame);
    const first = frames[0];
    const duration = frame.t - first.t;
    const travel = distance(first.points, frame.points, aspect);
    if (!rep.moved) {
      if (travel > .065) {
        rep.moved = true;
        rep.lastMotion = frame.t;
      } else if (duration > 1) frames.shift();
      return;
    }
    const recent = frames.find(f => f.t >= frame.t - .32);
    if (distance(recent.points, frame.points, aspect) > .035 ||
        distance(previous.points, frame.points, aspect) > .045) rep.lastMotion = frame.t;
    // Give a stationary backswing or a held squat time to continue.
    const settled = frame.t - rep.lastMotion >= (travel > .085 ? 1.2 : .72);
    if (duration >= 10 || (duration >= 1 &&
        (settled || returnedToStart(frames, aspect, sport, category)))) {
      return {frames, width, height, duration};
    }
  }

  function observe(frame, width, height, {manual, category, side}) {
    const aspect = width / height;
    const sport = manual || match?.sport;
    const hand = side || match?.hand || "right";
    const clip = segment(frame, width, height, sport, category);
    if (clip) {
      const coached = hadCue;
      resetRep();
      rep.frames = [frame];
      if (!moved(clip.frames, aspect)) return;

      const candidate = sport ? {sport, hand} : detect(clip, groups[category].sports);
      if (candidate && side) candidate.hand = side;
      const result = candidate && analyze({...candidate, clip});
      if (!result || result.warning) {
        if (missed || coached) return;
        missed = true;
        if (!sport) return retry;
        return {
          ...retry, text: "请再试一次。" + titles[sport].guide,
          en: "Try another full " + names[sport].toLowerCase() + ". Pause at the end.",
        };
      }

      missed = false;
      const first = !match && !manual;
      match = candidate;
      const feedback = summarize(result, clip, match);
      if (first) {
        feedback.text = "识别到" + titles[match.sport].title + "。" + feedback.text;
        feedback.en = "Detected " + names[match.sport].toLowerCase() + ". " + feedback.en;
      }
      return {...feedback, match, recognition: first};
    }

    // Don't coach a resting stance between repetitions. Once in motion,
    // corrections can start immediately, even while the last cue is speaking.
    if (!sport || !rep.moved) return;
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
    if (sport === "soccer") {
      corrections.knee = ["脚跟收得太紧，离臀部远一点。", "引腿时膝盖偏直，再弯一点。"];
      english.knee = ["Move your heel away from your hips.", "Bend your knee on the backswing."];
      if (issue.index === result.phases[3].index) {
        corrections.knee[0] = "小腿收得太早，再向前送一点。";
        english.knee[0] = "Let your lower leg swing forward.";
      }
    }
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
      // The first identification must survive even if an earlier retry
      // prompt is still being read and a new correction arrives.
      if (pending?.message.recognition) return;
      if (!pending || message.recognition || message.corrected ||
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
