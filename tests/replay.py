"""Exercise real video decoding and landmark playback after a second upload.

Run against the local /sportPA/ server with Chromium, Playwright and ffmpeg.
"""
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

URL = os.environ.get('SPORTPA_URL', 'http://127.0.0.1:3000/sportPA/')
SAMPLE = next((Path(__file__).resolve().parents[1] / 'assets').glob('swing-*.mp4'))

# Observe the actual inference result without replacing the analysis worker.
PROBE = """
const NativeWorker = window.Worker;
window.Worker = class extends NativeWorker {
  constructor(...args) {
    super(...args);
    this.addEventListener('message', ({data}) => {
      if (data.clip) window.clip = data.clip;
    });
  }
};
window.sampleOverlay = () => {
  const video = document.querySelector('.player video');
  const overlays = [...document.querySelectorAll('.player canvas.overlay')];
  const canvas = overlays[0];
  const index = Number(canvas.dataset.frame);
  const frame = clip.frames[index];
  const ctx = canvas.getContext('2d');
  const sample = id => {
    const pt = frame.points[id];
    if (!pt || pt.v < .55 || pt.x <= 0 || pt.x >= 1 || pt.y <= 0 || pt.y >= 1) return null;
    const x = Math.floor(pt.x * canvas.width), y = Math.floor(pt.y * canvas.height);
    return [x,y,ctx.getImageData(x,y,1,1).data[3]];
  };
  return {index, time:video.currentTime,stamp:frame.t,
    shoulder:sample(12), wrist:sample(16),
    both:overlays.every(c=>Number(c.dataset.frame)===index)};
};
"""


def upload(page, path):
    page.get_by_role('button', name='上传分析', exact=True).click()
    page.locator('input[type=file]').first.set_input_files(path)
    page.get_by_text('开始分析', exact=True).click()
    expect(page.locator('.progress')).to_be_hidden(timeout=90000)
    page.wait_for_function("""() => {
      const v = document.querySelector('.player video');
      return v && v.readyState >= 2 && !v.seeking && v.videoWidth === clip.width;
    }""")
    # An incomplete swing still has a pose replay but no reference pane.
    compare = page.get_by_role('button', name='对比', exact=True)
    if path == SAMPLE:
        expect(compare).to_be_enabled()
    expect(page.locator('.player canvas.overlay')).to_have_count(2 if compare.is_enabled() else 1)
    page.locator('.track input').press('Home')
    page.wait_for_function("!document.querySelector('.player video').seeking && sampleOverlay().index === 0")


def check_motion(page):
    page.get_by_title("播放", exact=True).click()
    frames = []
    for _ in range(10):
        page.wait_for_timeout(230)
        frames.append(page.evaluate('sampleOverlay()'))
    page.get_by_title("暂停", exact=True).click()
    assert len({row['index'] for row in frames}) >= 8, frames
    assert all(row['both'] and abs(row['stamp']-row['time']) < .18 for row in frames), frames
    for joint in ('wrist', 'shoulder'):
        pixels = [row[joint] for row in frames if row[joint]]
        assert len({(x,y) for x,y,alpha in pixels if alpha}) >= 4, (joint,pixels)
    print('Moving joints', frames[0]['index'], frames[-1]['index'])


def check_seek(page):
    # Seeks outside the app's slider must update the overlay even when paused.
    page.eval_on_selector('.player video', 'video => video.currentTime = 1.2')
    page.wait_for_function('Math.abs(sampleOverlay().stamp - 1.2) < .05')
    current = page.evaluate('sampleOverlay().index')
    page.get_by_title('下一帧', exact=True).click()
    page.wait_for_function("n => sampleOverlay().index === n", arg=current+1)
    page.get_by_title('上一帧', exact=True).click()
    page.wait_for_function("n => sampleOverlay().index === n", arg=current)
    compare = page.get_by_role('button', name='对比',exact=True)
    if compare.is_enabled():
        compare.click()
    expect(page.locator('.player canvas.overlay')).to_have_count(1)


def check_throttled(page):
    # Simulate a mobile tab where video is playing but rendering callbacks
    # aren't delivered. Native media events should keep moving the skeleton.
    page.evaluate("""async () => {
      const v = document.querySelector('.player video');
      window.savedRAF = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 0;
      v.requestVideoFrameCallback = () => 0;
      v.cancelVideoFrameCallback = () => {};
      await v.play();
    }""")
    try:
        rows = []
        for _ in range(4):
            page.wait_for_timeout(330)
            rows.append(page.evaluate('sampleOverlay()'))
        assert len({row['index'] for row in rows}) >= 3, rows
    finally:
        page.evaluate("""() => {
          window.requestAnimationFrame = window.savedRAF;
          document.querySelector('.player video').pause();
        }""")


if __name__ == '__main__':
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        second = Path(temp)/'vertical.mp4'
        subprocess.run(['ffmpeg','-loglevel','error','-ss','2','-t','4','-i',str(SAMPLE),
                        '-vf','crop=480:740:20:8,scale=360:556,hflip,fps=24',
                        '-c:v','libx264','-pix_fmt','yuv420p',str(second)],check=True)
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
        page.set_default_timeout(10000)
        page.add_init_script(PROBE)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(URL)
        page.wait_for_function('navigator.serviceWorker.controller !== null')
        page.context.set_offline(True)
        assert page.reload().from_service_worker
        page.get_by_role('button', name='高尔夫', exact=True).click()
        for path in (SAMPLE,second):
            upload(page,path)
            print(path.name, page.evaluate('[clip.width,clip.height,clip.frames.length]'))
            check_motion(page)
            check_seek(page)
        check_throttled(page)
        assert not errors, errors
        browser.close()
