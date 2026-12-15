"""Run with python3 tests/live_coach.py against the local /sportPA/ server."""
from pathlib import Path
import json
import os
import shutil

from playwright.sync_api import sync_playwright, expect


# Replay landmarks at the worker boundary. Keep the real classifier, coaching
# rules, countdown, speech scheduling and React UI running in Chromium.
MOCK_MEDIA = """
window.calls = [];
window.interrupted = [];
const synth = window.speechSynthesis;
let speaking;
synth.speak = utterance => {
  window.calls.push(utterance.text);
  speaking = utterance;
  setTimeout(() => {
    if (speaking !== utterance) return;
    speaking = null;
    utterance.dispatchEvent(new Event('end'));
  }, 150);
};
synth.cancel = () => {
  if (speaking) window.interrupted.push(speaking.text);
  speaking = null;
};
window.Worker = class {
  postMessage({init, bitmap}) {
    bitmap?.close();
    if (init) {
      window.sendPose = points => {
        this.at += 100;
        this.onmessage({data: {points, at: this.at}});
      };
      this.at = performance.now();
      this.onmessage({data: {ready: true}});
    }
  }
  terminate() {}
};
window.replay = async frames => {
  for (const frame of frames) {
    sendPose(frame);
    await new Promise(resolve => setTimeout(resolve, 12));
  }
};
"""


def pose(depth=0, reach=0):
    # Side view in a 16:9 camera. At full depth the knee angle is about 90°.
    points = [{'v': 0}] * 33
    for side in (0, 1):
        x = .5 + side * .02
        for index, dx, y in [
            (11, 0, .22 + depth * .17),
            (13, .01, .34 + depth * .17),
            (15, .01 + reach, .47 + depth * .17),
            (23, 0, .48 + depth * .17),
            (25, .085 * depth, .68 + depth * .07),
            (27, 0, .9),
        ]:
            points[index + side] = dict(x=x+dx, y=y, z=0, v=.99)
    return points


def squat(depth):
    return [pose(depth * (1 - abs(i) / 10)) for i in range(-10, 11)]


def front_raise(height=1):
    frames = []
    for i in range(-10, 11):
        arm = (1 - abs(i) / 10) * height
        points = pose()
        points[14] = dict(x=.52 + arm * .07, y=.34 - arm * .12, z=0, v=.99)
        points[16] = dict(x=.52 + arm * .14, y=.47 - arm * .25, z=0, v=.99)
        frames.append(points)
    return frames


def shot():
    # Dip, lift to the set point, extend, then hold the follow-through.
    frames = [pose(.45)] * 6
    for i in range(9):
        points = pose(.4 * (1 - i / 8))
        points[14] = dict(x=.59, y=.29 - .17 * i / 8, z=0, v=.99)
        points[16] = dict(x=.58, y=.18 - .16 * i / 8, z=0, v=.99)
        frames.append(points)
    points = pose()
    points[14] = dict(x=.54, y=.11, z=0, v=.99)
    points[16] = dict(x=.56, y=.001, z=0, v=.99)
    return frames + [points] * 17


def kick():
    back = pose()
    back[26] = dict(x=.55, y=.68, z=0, v=.99)
    back[28] = dict(x=.40, y=.7, z=0, v=.99)
    strike = pose()
    strike[26] = dict(x=.61, y=.6, z=0, v=.99)
    strike[28] = dict(x=.71, y=.71, z=0, v=.99)
    return [back] * 5 + [pose()] * 3 + [strike] * 5 + [pose()] * 14


def forehand():
    frames = []
    for i in range(21):
        points = pose()
        points[16] = dict(x=.32 + .019 * i, y=.48 - .018 * i, z=0, v=.99)
        frames.append(points)
    return frames + [frames[-1]] * 15


def replay(page, frames):
    page.evaluate('frames => replay(frames)', frames)


def start(page):
    page.goto(os.environ.get('SPORTPA_URL', 'http://127.0.0.1:3000/sportPA/'))
    page.get_by_text('实时指导', exact=True).click()
    page.wait_for_function('!!window.sendPose')
    replay(page, [pose()] * 20)
    page.wait_for_function("calls.includes('开始')")
    page.wait_for_timeout(850)


def check(page):
    start(page)
    idle = [pose()] * 12
    unknown = [pose(reach=.16)] * 6 + idle
    replay(page, idle + unknown + unknown)
    print("Unmatched", page.evaluate('calls'))
    assert sum('再试' in text for text in page.evaluate('calls')) == 1
    replay(page, squat(1))
    expect(page.locator('.cam-top label')).to_contain_text('自动 · 健身深蹲', timeout=1500)
    print("Detected", page.evaluate('calls'))
    assert sum('识别到' in text for text in page.evaluate('calls')) == 1

    # Shallow rep would fail the automatic classifier. The locked sport
    # should still give a depth correction before the user stands up.
    replay(page, squat(.49)[:11] + [pose(.49)] * 5)
    expect(page.locator('.live-note')).to_contain_text('往后下方坐', timeout=1000)
    replay(page, [pose(1)] * 5)
    expect(page.locator('.live-note')).to_contain_text('深度合适', timeout=1000)
    replay(page, squat(1)[11:] + idle + unknown)
    expect(page.locator('.cam-top label')).to_contain_text('自动 · 健身深蹲')
    print("Coached", page.evaluate('calls'))
    assert sum('往后下方坐' in text for text in page.evaluate('calls')) == 1
    assert sum('识别到' in text for text in page.evaluate('calls')) == 1
    assert not page.evaluate('interrupted')
    page.get_by_label("实时运动项目").select_option("")
    expect(page.locator('.cam-top label')).not_to_contain_text('自动 · 健身深蹲')

    # Category filtering must happen before locking onto a movement.
    page.get_by_role('button', name='球类', exact=True).click()
    replay(page, idle + squat(1) + idle + front_raise() + idle)
    assert page.get_by_label('实时运动项目').input_value() == 'group-ball'
    replay(page, idle + shot())
    print('Ball', page.evaluate('calls.slice(-2)'))
    expect(page.locator('.cam-top label')).to_contain_text('自动 · 篮球投篮', timeout=1500)
    for movement, title in [(kick, "足球踢球"), (forehand, "网球正手")]:
        page.get_by_label("实时运动项目").select_option("group-ball")
        replay(page, idle + movement())
        print("Ball", page.locator('.live-note').inner_text())
        expect(page.locator('.cam-top label')).to_contain_text('自动 · ' + title, timeout=1500)
    page.get_by_label("实时运动项目").select_option("")
    page.get_by_role('button', name='健身', exact=True).click()
    replay(page, idle + front_raise() + idle)
    expect(page.locator('.live-note')).to_contain_text('识别到前平举', timeout=1500)
    replay(page, front_raise(.7)[:11] + [front_raise(.7)[10]] * 5)
    expect(page.locator('.live-note')).to_contain_text('再抬一点', timeout=1500)
    print('Fitness', page.evaluate('calls.slice(-3)'))

    # Exercise the real golf fixture with less frequent frames, like a live feed.
    picker = page.get_by_label("实时运动项目")
    picker.select_option('group-golf')
    fixture = next((Path(__file__).resolve().parents[1] / 'assets').glob('swing-*.json'))
    frames = json.loads(fixture.read_text())['frames']
    replay(page, [f['points'] for f in frames[::3]])
    expect(page.locator('.cam-top label')).to_contain_text('自动 · 高尔夫挥杆', timeout=1500)
    print('Golf', page.evaluate('calls.slice(-3)'))

    # Manual mode should work without automatic detection. Muting stops
    # speech while leaving onscreen corrections active.
    picker.select_option('squat')
    page.get_by_label("语音指导").click()
    before = page.evaluate("calls.length")
    replay(page, idle + squat(.5)[:11] + [pose(.5)] * 5)
    expect(page.locator('.live-note')).to_contain_text('往后下方坐', timeout=1500)
    assert page.evaluate('calls.length') == before


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        tab = browser.new_page(viewport={'width': 390, 'height': 844})
        errors = []
        tab.on('pageerror', lambda error: errors.append(str(error)))
        tab.add_init_script(MOCK_MEDIA)
        tab.set_default_timeout(10000)
        check(tab)
        assert not errors, errors
        browser.close()
