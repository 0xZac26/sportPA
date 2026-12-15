// Use presentation timestamps, not a nominal frame rate. Phone recordings can
// have irregular intervals, and the analysis worker rounds seconds to 4 places.
export function frameAt(frames, time) {
  let lo = 0, hi = frames.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (frames[mid].t <= time + .0002) lo = mid;
    else hi = mid;
  }
  return lo;
}

// A new upload gets its own clock, listeners and cancellation tokens. A late
// callback from a previous seek must never change the new playhead.
export function followVideo(video, frames, setIndex) {
  let poll, callback, generation = 0, lastFrame = -Infinity, lastTime;
  let current = -1;
  function sync(time, force = false) {
    if (!Number.isFinite(time)) return;
    const index = frameAt(frames, time);
    if (force || current !== index) setIndex(index);
    current = index;
  }
  function cancel() {
    generation++;
    if (callback != null) video.cancelVideoFrameCallback?.(callback);
    clearInterval(poll);
    poll = callback = undefined;
    lastFrame = -Infinity;
    lastTime = undefined;
  }
  function update() {
    // Some mobile browsers expose video frame callbacks but stop delivering
    // them after a seek. Native timeupdate also works when rAF is suspended.
    if (video.paused || performance.now() - lastFrame > 100) sync(video.currentTime);
  }
  function restart() {
    cancel();
    sync(video.currentTime, true);
    if (video.paused || video.ended) return;
    const token = generation;
    function presented(now, {mediaTime}) {
      if (token !== generation || video.paused) return;
      if (Number.isFinite(mediaTime) && mediaTime !== lastTime) {
        lastTime = mediaTime;
        lastFrame = now;
        sync(mediaTime);
      }
      callback = video.requestVideoFrameCallback(presented);
    }
    // Keep recovery independent of the browser's animation loop. Polling is
    // active only during playback and does no frame lookup on healthy streams.
    poll = setInterval(update, 32);
    if (typeof video.requestVideoFrameCallback === "function")
      callback = video.requestVideoFrameCallback(presented);
  }
  function seek() {
    cancel();
    sync(video.currentTime, true);
  }
  const events = {
    play:restart, playing:restart, pause:restart, ended:restart,
    seeking:seek, seeked:restart, loadeddata:restart, timeupdate:update,
  };
  for (const [name, handler] of Object.entries(events)) video.addEventListener(name,handler);
  if (video.readyState >= 2) restart();
  return () => {
    cancel();
    for (const [name, handler] of Object.entries(events)) video.removeEventListener(name,handler);
  };
}

// The angle highlighted by a coaching card can be unrelated to the point
// being tracked. For example, a golfer's knee may barely move during a swing.
const joint = {
  squat:23, lunge:23, sideLunge:23, hinge:11, bridge:23, crunch:11,
  pushup:11, kneeling:11, sideBend:11, highKnee:25, legRaise:27, soccer:27,
};
export function trailLabel(sport) {
  return ({11:"肩部",23:"髋部",25:"膝盖",27:"脚踝"})[joint[sport]] ?? "手腕";
}

// Paint both overlays from the same frame index. Clear even when detection
// failed, so old landmarks never stay on top of a moving video.
export function drawPose(canvas, props, {links, joints, measure, visible}) {
  const {session, index, frames, pose, trail, reference, metric, geometry} = props;
  const {width, height} = session.clip;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
  ctx.clearRect(0,0,width,height);
  const frame = frames[index], points = frame.points;
  if (!points.length || (!pose && !trail)) return;
  const side = Number(session.hand === "right");
  const unit = Math.min(width,height)/440;
  const color = reference ? "#b6fd41" : "#ff9758";
  const x = p => p.x*width, y = p => p.y*height;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.globalAlpha = 1;
  function dot(p, radius, fill, stroke, thickness) {
    ctx.beginPath();
    ctx.arc(x(p),y(p),radius*unit,0,2*Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = thickness*unit;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  const center = ({elbow:13,knee:25,hip:23,trunk:23})[metric]+side;
  const distal = ({elbow:15,knee:27,hip:11,trunk:11})[metric]+side;
  if (pose) {
    ctx.beginPath();
    for (const [a,b] of links) {
      const p = points[a], q = points[b];
      if (!visible(p) || !visible(q)) continue;
      ctx.moveTo(x(p),y(p));
      ctx.lineTo(x(q),y(q));
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6*unit;
    ctx.stroke();
    for (const id of joints) if (visible(points[id])) dot(points[id],3.8,"white",color,1.6);
  }
  if (trail) {
    const actual = session.clip.frames[index].points;
    if (reference && (actual[center] !== points[center] || actual[distal] !== points[distal]) &&
        visible(actual[center]) && visible(actual[distal])) {
      ctx.beginPath();
      ctx.moveTo(x(actual[center]),y(actual[center]));
      ctx.lineTo(x(actual[distal]),y(actual[distal]));
      ctx.strokeStyle = "white";
      ctx.setLineDash([5*unit,4*unit]);
      ctx.lineWidth = 2*unit;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const id = (joint[session.sport] ?? 15)+side;
    const head = points[id];
    if (visible(head)) {
      let next = head;
      ctx.strokeStyle = color;
      ctx.lineWidth = 4*unit;
      for (let i=index-1; i>=0; i--) {
        const age = frame.t-frames[i].t, p = frames[i].points[id];
        if (age > .8 || !visible(p) || Math.hypot(p.x-next.x,p.y-next.y) > .2) break;
        ctx.globalAlpha = 1-age;
        ctx.beginPath();
        ctx.moveTo(x(next),y(next));
        ctx.lineTo(x(p),y(p));
        ctx.stroke();
        next = p;
      }
      ctx.globalAlpha = 1;
      dot(head,6,color,"white",2);
    }
  }
  if (!pose) return;
  const angle = measure(points,width/height,session.hand)[metric];
  const pin = points[center];
  if (angle == null || !visible(pin)) return;
  const {scale,left,top,pw,ph} = geometry;
  const size = Math.max(unit,(pw < 280 ? .66 : .88)/scale);
  const minX = Math.max(0,-left/scale)+32*size, maxX = Math.min(width,(pw-left)/scale)-32*size;
  const sign = x(pin) > (minX+maxX)*.5 ? -1 : 1;
  const tx = Math.max(minX,Math.min(maxX,x(pin)+sign*167*unit));
  const ty = Math.max(22*size,(48-top)/scale,Math.min((ph-top)/scale-20*size,y(pin)-65*unit));
  dot(pin,11,color+"42",color,1.4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5*unit;
  ctx.beginPath();
  ctx.moveTo(x(pin),y(pin));
  ctx.lineTo(tx-sign*45*size,ty);
  ctx.lineTo(tx,ty);
  ctx.stroke();
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(tx-29*size,ty-16*size,58*size,32*size,7*size);
  else ctx.rect(tx-29*size,ty-16*size,58*size,32*size);
  ctx.fillStyle = "rgba(17,20,20,.92)";
  ctx.fill();
  ctx.lineWidth = unit;
  ctx.stroke();
  ctx.font = "800 "+18*size+"px sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(angle+"°",tx,ty+6*size);
}
