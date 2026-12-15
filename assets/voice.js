// The pack contains a 4-byte little-endian JSON length, a UTF-8 table of
// [offset, length] per phrase, then independent MP3 clips. Only decode the
// requested clip, so a phone doesn't need the whole session as PCM in memory.
let pack;
async function loadPack() {
  const response = await fetch(new URL("./coach-voice.bin", import.meta.url));
  if (!response.ok) throw new Error("Voice data unavailable");
  const bytes = await response.arrayBuffer();
  const size = new DataView(bytes).getUint32(0, true);
  const phrases = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
  return {phrases, bytes, start:4+size};
}

function clipKey(text) {
  // Keep the correction itself when a summary includes a phase or progress label.
  if (text.startsWith("请再试一次。")) return "请再试一次，做完后停一秒。";
  if (text.startsWith("Try another full ")) return "Try again. Pause at the end.";
  return text.replace(/^(更接近了。|Getting closer\. )/,"").replace(/^[^，。]{1,12}时，/,"");
}

async function decode(context, text) {
  pack ??= loadPack().catch(error => { pack=null; throw error; });
  const {phrases,bytes,start} = await pack;
  const clip = phrases[text] ?? phrases[clipKey(text)];
  if (!clip) throw new Error("Missing voice prompt");
  const [offset,length] = clip;
  return new Promise((resolve,reject) =>
    context.decodeAudioData(bytes.slice(start+offset,start+offset+length), resolve, reject));
}

function systemVoice(synth, language) {
  const matches = synth.getVoices().filter(({lang}) =>
    language==="en" ? /^en/i.test(lang) : /^(zh($|[-_](cn|hans|tw))|cmn)/i.test(lang));
  const rank = voice => (voice.localService ? 16 : 0) +
    (voice.lang.replace("_","-").toLowerCase()===(language==="en"?"en-us":"zh-cn") ? 8 : 0) +
    (/premium|enhanced|natural|neural|增强|优质/i.test(voice.name) ? 4 : 0);
  return matches.sort((a,b)=>rank(b)-rank(a))[0];
}

// One speaker per live session. Its first utterance is issued directly by
// the entry button, before the camera permission and pose model promises.
export function createSpeaker(english) {
  let mode = "system", active, pending, timer, context, previousSession, notify;
  let closed = false;
  const synth = window.speechSynthesis;
  const Audio = window.AudioContext || window.webkitAudioContext;

  function setMode(value) {
    mode = value;
    notify?.(mode);
  }

  function stop() {
    const old = active;
    clearTimeout(timer);
    active = pending = null;
    if (old?.utterance) synth.cancel();
    if (old?.source) old.source.stop();
  }

  function finish(item) {
    if (active !== item) return;
    clearTimeout(timer);
    active = null;
    const next = pending;
    pending = null;
    if (next && !document.hidden) offer(next.message,next.language);
  }

  function failed(item) {
    if (item !== active) return;
    stop();
    setMode("blocked");
  }

  async function playClip(item) {
    if (!context) return failed(item);
    timer = setTimeout(()=>failed(item), 4500);
    try {
      if (context.state !== "running") await context.resume();
      const buffer = await decode(context,item.text);
      if (item !== active) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      source.onended = () => finish(item);
      item.source = source;
      source.start();
      clearTimeout(timer);
      timer = setTimeout(()=>failed(item), buffer.duration*1000+1500);
    } catch {
      failed(item);
    }
  }

  function fallback(item) {
    if (item !== active || mode !== "system") return;
    clearTimeout(timer);
    setMode("built-in");
    // Ignore late notifications from the failed or stalled system voice.
    if (item.utterance) {
      item.utterance.onstart = item.utterance.onend = item.utterance.onerror = null;
      item.utterance = null;
      synth.cancel();
    }
    playClip(item);
  }

  function offer(message,language) {
    if (closed || mode === "blocked" || document.hidden) return;
    if (active) {
      // Keep one relevant follow-up. Don't stack old corrections or counts.
      if (!pending || message.corrected || message.kind==="adjust" || pending.message.kind!=="adjust")
        pending = {message,language};
      return;
    }
    const item = active = {text: language==="en" ? english(message) : message.text};
    if (mode==="built-in") return playClip(item);
    if (!synth || !window.SpeechSynthesisUtterance) return fallback(item);
    try {
      const u = item.utterance = new SpeechSynthesisUtterance(item.text);
      u.lang = language==="en" ? "en-US" : "zh-CN";
      const voice = systemVoice(synth,language);
      if (voice) u.voice = voice;
      u.rate = language==="en" ? .98 : 1.02;
      u.pitch = 1.04;
      u.volume = 1;
      // Some mobile engines accept speak() but never issue start or error.
      // Install callbacks before calling speak(), including for sync errors.
      timer = setTimeout(()=>fallback(item), message.count ? 850 : 1800);
      u.onstart = () => {
        if (active !== item) return;
        clearTimeout(timer);
        timer = setTimeout(()=>fallback(item), Math.max(9000,item.text.length*300));
      };
      u.onend = () => finish(item);
      u.onerror = () => fallback(item);
      if (synth.paused) synth.resume();
      synth.speak(u);
    } catch {
      fallback(item);
    }
  }

  // Must run inside a tap. Reserve Web Audio while the gesture is available,
  // even if native synthesis fails only later, e.g. during the first rep.
  function enable(language, useClips = false) {
    stop();
    try {
      if (navigator.audioSession && previousSession === undefined) {
        previousSession = navigator.audioSession.type;
        navigator.audioSession.type = "playback";
      }
    } catch { /* Audio session routing is optional. */ }
    try {
      context ??= new Audio();
      if (context.state !== "running") context.resume().catch(()=>{});
    } catch { /* System speech can still work without Web Audio. */ }
    if (useClips || mode === "blocked") setMode(useClips ? "built-in" : "system");
    offer({text:"语音指导已开启",en:"Voice on."}, language);
  }

  function close() {
    closed = true;
    stop();
    context?.close().catch(()=>{});
    try {
      if (previousSession !== undefined) navigator.audioSession.type = previousSession;
    } catch { /* Some WebKit versions expose a read-only type. */ }
  }

  return {offer,enable,stop,close,subscribe(listener) {
    notify=listener;
    listener(mode);
    return () => { notify=null; };
  }};
}
