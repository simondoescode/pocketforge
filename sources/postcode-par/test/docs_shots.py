"""Screenshots for the PR / docs at phone size (390x844 @2x), full detail with the miniature blur on.

Usage: python3 test/docs_shots.py [base_url] [out_dir]
"""
import os, sys, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('PP_DPR', '2')
from harness import Session

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5199/'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
os.makedirs(OUT, exist_ok=True)


def shot(s, name):
    s.page.screenshot(path=os.path.join(OUT, name + '.jpg'), type='jpeg', quality=82)
    print('saved', name)


def wait(s, sec):
    s.page.wait_for_timeout(int(sec * 1000))


with Session(BASE) as s:
    s.page.add_init_script("localStorage.setItem('pp-quality','high'); localStorage.setItem('pp-tilt','1');")
    s.page.goto(BASE)
    wait(s, 1.5)
    shot(s, '01-menu')
    s.page.goto(BASE + '?pc=TE11ST')
    s.wait_mode(['flyover'], 180000)
    s.ev('() => { __pp.village.renderer.shadowMap.needsUpdate = true }')
    wait(s, 1.4)
    shot(s, '02-flyover')
    s.ev('() => __pp.skipIntro()')
    s.wait_mode(['aim'])
    wait(s, 5)
    shot(s, '03-tee')
    s.ev('() => __pp.simulateDrag(195, 600, 200, 800)')
    wait(s, 2)
    shot(s, '04-aim-preview')
    s.ev('() => __pp.simulateDrag(195, 600, 140, 790)')
    wait(s, 2)
    shot(s, '05-aim-out-of-bounds')
    s.ev('() => __pp.simulateDrag(195, 600, 200, 800)')
    wait(s, 0.5)
    s.ev('() => __pp.releaseDrag()')
    s.page.wait_for_function('() => __pp.ball.z > 12', timeout=60000)
    shot(s, '06-in-flight')
    s.ev('() => { __pp.timeScale = 4 }')
    s.wait_mode(['aim', 'done'], 120000)
    s.ev('() => { __pp.timeScale = 1 }')
    wait(s, 3)
    s.ev('() => document.getElementById("viewBtn").click()')
    wait(s, 3)
    shot(s, '07-hole-overview')
    url = s.ev('() => __pp.debugCourse()')
    open(os.path.join(OUT, '08-course-map.png'), 'wb').write(base64.b64decode(url.split(',')[1]))
    print('saved 08-course-map')
    # play the hole out, then catch the glide to hole 2
    s.ev('() => document.getElementById("viewBtn").click()')
    s.ev('() => { __pp.timeScale = 4 }')
    for _ in range(400):
        m = s.ev('() => __pp.mode')
        if m == 'aim':
            s.ev('() => __pp.smartShot()')
        elif s.ev('() => !!document.getElementById("nextBtn")') and not s.ev('() => document.getElementById("cardScreen").hidden'):
            shot(s, '09-hole-done')
            s.ev('() => __pp.nextHole()')
            break
        wait(s, 0.2)
    s.ev('() => { __pp.timeScale = 1 }')
    s.page.wait_for_function('() => __pp.mode === "glide"', timeout=60000)
    wait(s, 0.8)
    shot(s, '10-glide-to-next-tee')
    s.wait_mode(['aim'], 120000)
    wait(s, 4)
    shot(s, '11-hole2-tee')

with Session(BASE) as s:
    s.page.add_init_script("localStorage.setItem('pp-quality','high'); localStorage.setItem('pp-tilt','1');")
    s.page.goto(BASE + '?pc=TE22ND')
    s.wait_mode(['flyover'], 180000)
    wait(s, 1.4)
    shot(s, '12-terraces-flyover')
    s.ev('() => __pp.skipIntro()')
    s.wait_mode(['aim'])
    wait(s, 5)
    shot(s, '13-terraces-tee')
    s.ev('() => document.getElementById("viewBtn").click()')
    wait(s, 3)
    shot(s, '14-terraces-hole-overview')
    s.ev('() => document.getElementById("viewBtn").click()')
    s.ev('() => __pp.setClub(1)')
    s.ev('() => { __pp.punch = true }')
    s.ev('() => document.getElementById("punchBtn").click()')  # toggles off
    s.ev('() => document.getElementById("punchBtn").click()')  # and on again, with its toast
    s.ev('() => __pp.simulateDrag(195, 600, 195, 760)')
    wait(s, 2)
    shot(s, '15-wedge-punch-preview')
