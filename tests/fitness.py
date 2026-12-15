"""Exercise the production coaching rules with deterministic camera and clip landmarks."""
import json
from pathlib import Path
import os
import shutil

from live_coach import MOCK_MEDIA, forehand, front_raise, replay, squat, pose
from playwright.sync_api import expect, sync_playwright

# Coordinates in a square, centered in a 16:9 frame. Each tuple is shoulder,
# elbow, wrist, hip, knee and ankle. The second side is reflected for front views.
standing = [(.48,.27),(.48,.40),(.48,.53),(.48,.53),(.48,.71),(.48,.90)]
supine = [(.25,.76),(.32,.78),(.42,.79),(.53,.76),(.64,.56),(.76,.80)]
front = [(.40,.30),(.39,.45),(.38,.6),(.44,.57),(.445,.73),(.45,.9)]
examples = {
    "侧弓步": ([*front[:4],(.35,.73),(.23,.91)],
            [(.25,.41),(.26,.54),(.27,.67),(.32,.66),(.18,.72),(.23,.91)]),
    "高抬腿": (standing,[*standing[:4],(.66,.53),(.66,.72)]),
    "站姿侧屈": (standing,[(.60,.30),(.62,.43),(.64,.56)]+standing[3:]),
    "跪姿俯卧撑": ([(.25,.46),(.25,.60),(.25,.74),(.48,.61),(.68,.74),(.82,.64)],
            [(.24,.59),(.33,.67),(.25,.74),(.48,.68),(.68,.74),(.82,.64)]),
    "仰卧举腿": (supine[:4]+[(.72,.77),(.90,.79)],supine[:4]+[(.53,.57),(.53,.39)]),
    "俯身反向飞鸟": ([(.35,.4),(.38,.54),(.46,.67),(.46,.59),(.42,.76),(.40,.94)],
            [(.35,.4),(.21,.44),(.07,.46),(.46,.59),(.42,.76),(.40,.94)]),
    "过顶臂屈伸": ([standing[0],(.48,.15),(.48,.025)]+standing[3:],
            [standing[0],(.45,.15),(.335,.18)]+standing[3:]),
    "弓步蹲": (standing[:4]+[(.56,.71),(.64,.9)],
            [(.46,.39),(.46,.52),(.46,.65),(.46,.65),(.64,.69),(.64,.9)]),
    "髋铰链": (standing,[(.69,.45),(.69,.58),(.69,.71),(.44,.54),(.51,.71),(.48,.9)]),
    "臀桥": (supine, supine[:3]+[(.49,.64),(.68,.53),(.76,.80)]),
    "侧平举": (front,[front[0],(.24,.31),(.10,.32)]+front[3:]),
    "站姿弯举": (standing,[standing[0],(.49,.41),(.57,.30)]+standing[3:]),
    "肩上推举": ([front[0],(.27,.37),(.28,.22)]+front[3:],
            [front[0],(.38,.17),(.36,.03)]+front[3:]),
    "俯卧撑": ([(.25,.46),(.25,.60),(.25,.74),(.51,.56),(.7,.64),(.85,.73)],
            [(.24,.59),(.33,.67),(.25,.74),(.51,.65),(.7,.69),(.85,.73)]),
    "俯身划船": ([(.68,.38),(.68,.52),(.68,.66),(.46,.54),(.51,.72),(.48,.9)],
            [(.68,.38),(.52,.36),(.55,.49),(.46,.54),(.51,.72),(.48,.9)]),
    "卷腹": (supine,[(.31,.61),(.38,.64),(.49,.68)]+supine[3:]),
    "开合跳": (front,[(.4,.30),(.31,.19),(.38,.06),(.44,.57),(.36,.72),(.25,.88)]),
}


def movement(title):
    if title == "深蹲":
        return squat(1)
    if title == "前平举":
        return front_raise()
    if title == '深蹲推举':
        press = movement('肩上推举')
        dip = []
        for i, frame in enumerate(squat(1)):
            depth = 1-abs(i-10)/10
            for idx in range(11,17):
                joint = press[0][idx]
                frame[idx] = dict(joint, y=joint['y']+.17*depth)
            for idx in [23,24,25,26]:
                frame[idx]['y'] += .09
            dip.append(frame)
        return dip + press
    start, end = examples[title]
    frames = []
    for step in range(-10, 11):
        p = [{'v': 0}] * 33
        for idx, (a, b) in zip([11, 13, 15, 23, 25, 27], zip(start, end)):
            x, y = [v+(w-v)*(1-abs(step)/10) for v, w in zip(a, b)]
            for side in [0, 1]:
                other = 1-x if title in ['侧平举', '肩上推举', '开合跳', '侧弓步', '俯身反向飞鸟'] else x+.012
                if title == '弓步蹲' and idx == 27:
                    other = .29
                p[idx+side] = dict(x=.5+((x if side else other)-.5)*9/16, y=y, z=0,
                                   v=.99 if side else .89)
        frames.append(p)
    return frames


def check(page):
    page.goto(os.environ.get('SPORTPA_URL', 'http://127.0.0.1:3000/sportPA/'))
    for tab in ['篮球', '足球']:
        page.get_by_role('button', name=tab, exact=True).click()
        expect(page.get_by_text('Coming Soon')).to_be_visible()
        expect(page.locator('.go, .fitness-choice')).to_have_count(0)
    for tab, name in [('网球', '反手挥拍'), ('高尔夫', '推杆')]:
        page.get_by_role('button', name=tab, exact=True).click()
        page.locator('.fitness-choice').click()
        expect(page.locator('.exercise-menu .exercise-icon')).to_have_count(4)
        page.get_by_role('button', name=name, exact=True).click()
        page.get_by_role('button', name='选择'+name).click()
        expect(page.locator('.fitness-choice')).to_contain_text(name)
    page.get_by_role('button', name='健身', exact=True).click()
    page.locator('.fitness-choice').click()
    expect(page.locator('.exercise-menu .exercise-icon')).to_have_count(20)
    page.get_by_role('button', name='臀桥', exact=True).click()
    page.get_by_role('button', name='选择臀桥').click()
    page.get_by_role('button', name='上传分析').click()
    assert page.get_by_label("分析动作").input_value() == 'bridge'
    page.get_by_role("button", name="看图选动作").click()
    page.get_by_role("button", name="俯卧撑", exact=True).click()
    page.get_by_role("button", name="选择俯卧撑").click()
    assert page.get_by_label("分析动作").input_value() == 'pushup'
    page.keyboard.press('Escape')
    page.get_by_role('button', name='实时指导').click()
    picker = page.get_by_label('实时运动项目')
    expect(picker).to_have_value('bridge')
    page.get_by_role("button", name="看图选动作").click()
    page.get_by_role("button", name="选择臀桥").click()
    page.wait_for_function('!!window.sendPose')
    replay(page, [movement('臀桥')[0]] * 20)
    page.wait_for_function("calls.some(text => text.endsWith('，开始'))")
    assert page.evaluate("calls.includes('臀桥，开始')")
    page.wait_for_timeout(850)
    failures = []
    for title, frames in all_actions().items():
        picker.select_option(label=title)
        before = page.evaluate('calls.length')
        replay(page, [frames[0]]*10 + frames + [frames[-1]]*17)
        note = page.locator('.live-note').inner_text()
        print(title, note)
        if not note or '再试' in note or '入镜' in note or '镜头' in note or page.evaluate('calls.length') <= before:
            failures.append(title)
    assert not failures, failures


def all_actions():
    actions = {name: movement(name) for name in [*examples,'深蹲推举','前平举']}
    actions['健身深蹲'] = squat(1)
    actions['网球正手'] = forehand()
    actions['网球反手'] = forehand()[::-1]
    fixture = next((Path(__file__).resolve().parents[1] / 'assets').glob('swing-*.json'))
    actions['高尔夫挥杆'] = [f['points'] for f in json.loads(fixture.read_text())['frames'][::3]]
    for title, path in {
        '网球截击': [(.2,-.35),(.7,-.25),(.2,-.35)],
        '网球发球': [(.2,-.4),(.15,.78),(-.25,-.5)],
        '高尔夫半挥杆': [(0,-.9),(.75,-.05),(-.5,-.75)],
        '高尔夫切杆': [(0,-.9),(.36,-.84),(-.36,-.85)],
        '高尔夫推杆': [(0,-.9),(.18,-.9),(-.18,-.9)],
    }.items():
        frames = []
        for a,b in zip(path,path[1:]):
            for step in range(11):
                x,y = [v+(w-v)*step/10 for v,w in zip(a,b)]
                p = pose()
                p[16].update(x=.52+x*.26*9/16, y=.22-y*.26)
                p[14].update(x=.53+x*.12*9/16, y=.22-y*.12)
                frames.append(p)
        actions[title] = frames
    return actions


def check_upload(page):
    # Reuse the same local video and inject just the extracted pose sequence.
    page.add_init_script("""
        window.Worker = class {
            postMessage() {
                setTimeout(() => this.onmessage({data:{clip:window.testClip}}), 0);
            }
            terminate() {}
        };
    """)
    page.goto(os.environ.get('SPORTPA_URL', 'http://127.0.0.1:3000/sportPA/'))
    file = next((Path(__file__).resolve().parents[1] / 'assets').glob('swing-*.mp4'))

    def upload(title, frames):
        page.get_by_role('button', name='上传分析', exact=True).click()
        page.get_by_label('分析动作').select_option(label=title)
        clip = dict(frames=[dict(t=i/10, points=ps) for i,ps in enumerate(frames)],
                    width=16, height=9, duration=(len(frames)-1)/10)
        page.evaluate('clip => {window.testClip = clip}', clip)
        page.locator('input[type=file]').first.set_input_files(file)
        page.get_by_role('button', name='开始分析').click()
        expect(page.locator('.result-bar')).to_contain_text(title)

    for title, frames in all_actions().items():
        upload(title, frames)
        expect(page.locator('.cue')).to_have_count(3)
    # A press with no squat, and a static pose, must not earn a report.
    for title, frames in [('深蹲推举', movement('肩上推举')), ('高尔夫推杆', [pose()] * 20)]:
        upload(title, frames)
        expect(page.get_by_text('未识别到完整的'+title, exact=False)).to_be_visible()
        expect(page.locator('.cue')).to_have_count(0)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=[
            '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
        page = browser.new_page(viewport={'width':390,'height':844})
        errors = []
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.add_init_script(MOCK_MEDIA)
        page.set_default_timeout(10000)
        check(page)
        page.close()
        review = browser.new_page(viewport={'width':390,'height':844})
        review.on('pageerror', lambda err: errors.append(str(err)))
        review.set_default_timeout(10000)
        check_upload(review)
        assert not errors, errors
        browser.close()
