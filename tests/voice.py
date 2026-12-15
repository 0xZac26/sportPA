"""Replay at the camera boundary, exercising the real cached MP3 decoder and audio graph."""
import os
import shutil
from playwright.sync_api import expect, sync_playwright
from live_coach import MOCK_MEDIA, pose, squat, replay

URL = os.environ.get('SPORTPA_URL', 'http://127.0.0.1:3000/sportPA/')
CAMERA = MOCK_MEDIA[MOCK_MEDIA.index('window.Worker'):]
PROBE = """
let tap = false;
document.addEventListener('click', () => {
  tap = true;
  setTimeout(() => tap = false);
}, true);
window.utterances = [];
window.output = [];
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...args) {
  window.outputContext = this.context;
  const meter = this.context.createAnalyser();
  this.connect(meter);
  const entry = {peak:0,duration:this.buffer.duration,done:false};
  output.push(entry);
  const data = new Float32Array(meter.fftSize);
  const probe = setInterval(() => {
    meter.getFloatTimeDomainData(data);
    for (const sample of data) entry.peak = Math.max(entry.peak, Math.abs(sample));
  }, 15);
  this.addEventListener('ended', () => {clearInterval(probe); entry.done=true});
  return start.apply(this, args);
};
speechSynthesis.speak = utterance => {
  utterances.push({text:utterance.text, tap});
  if (window.failure === 'throw') throw Error("No speech engine");
  if (window.failure === 'error' || window.failure === 'retry') utterance.dispatchEvent(new Event("error"));
  if (window.failure === 'success') setTimeout(()=>utterance.dispatchEvent(new Event('end')),50);
  // With 'stall', the API neither starts nor returns an error.
};
"""


def check_voice(browser, failure, full=False):
    page = browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script(CAMERA + PROBE + f'window.failure="{failure}";')
    if failure == 'retry':
        page.add_init_script("""
        const decode = AudioContext.prototype.decodeAudioData;
        let first = true;
        AudioContext.prototype.decodeAudioData = function(...args) {
          if(first){first=false;throw new Error("Audio unavailable");}
          return decode.apply(this,args);
        };
        """)
    page.goto(URL)
    if full:
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        page.context.set_offline(True)
        assert page.reload().from_service_worker
    page.get_by_text('实时指导', exact=True).click()
    page.wait_for_function('!!window.sendPose')
    assert page.evaluate("utterances[0].tap")
    if failure == 'retry':
        page.get_by_text('语音播放失败，点此重试').click()
    if failure == 'success':
        page.get_by_text('听不到？试试内置语音').click()
    page.wait_for_function('output[0]?.peak > .02')
    expect(page.locator('.voice-help')).to_have_attribute('data-mode','built-in')
    if full:
        page.wait_for_function('output[0].done')
        replay(page, [pose()] * 20)
        page.wait_for_function('output.length === 5 && output[4].done')
        replay(page, [pose()] * 8 + squat(.49)[:11] + [pose(.49)]*5)
        expect(page.locator('.live-note')).to_contain_text('往后下方坐')
        page.wait_for_function('output[5]?.peak > .02')
        assert page.evaluate('output.every(clip => clip.peak > .02)')
        page.get_by_label('语音指导').click()
        page.wait_for_function('output[5].done')
        replay(page, [pose(1)] * 5)
        page.wait_for_timeout(250)
        assert page.evaluate('output.length') == 6
        page.get_by_label('语音指导').click()
        page.wait_for_function('output[6]?.peak > .02')
        page.get_by_label('切换语音语言').click()
        page.wait_for_function('output[7]?.peak > .02')
        assert page.evaluate('utterances.length') == 1
    page.get_by_label('返回',exact=True).click()
    page.wait_for_function("outputContext.state === 'closed'")
    assert not errors, errors
    print(failure, 'audio peaks', page.evaluate('output.map(c=>c.peak.toFixed(2))'))
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        for failure in ['error','stall','throw','success','retry']:
            check_voice(browser,failure,full=failure=='error')
        browser.close()
