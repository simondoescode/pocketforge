"""Headless end-to-end checks for Postcode Par 3D.

Usage: python3 test/run_tests.py [base_url]   (default http://localhost:5199/ — run `npx vite --port 5199` first)
Mocks api.postcodes.io and Overpass with test/fixtures (run test/make_fixtures.py to rebuild them).
Screenshots land in test/out/.
"""
import math, sys, time, base64, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import Session, SHOTS

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5199/'
fails = []


def check(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg)
    if not cond:
        fails.append(msg)


def save_course(s, name, only=-1):
    url = s.ev('i => __pp.debugCourse(i)', only)
    with open(os.path.join(SHOTS, name + '.png'), 'wb') as f:
        f.write(base64.b64decode(url.split(',')[1]))


def play_round(s, tag, shots_at=(0, 4), max_secs=900):
    """Bot plays every hole; returns the scores."""
    s.ev('() => { __pp.timeScale = 4 }')
    t0, holes_seen, penalties = time.time(), set(), 0
    while time.time() - t0 < max_secs:
        mode = s.ev('() => __pp.mode')
        if mode == 'aim':
            hi = s.ev('() => __pp.hi')
            if hi not in holes_seen:
                holes_seen.add(hi)
                if hi in shots_at:
                    s.page.wait_for_timeout(1000 * 0.6); s.shot(f'{tag}_hole{hi + 1}_tee')
            s.ev('() => __pp.smartShot()')
        elif s.ev('() => !!document.getElementById("nextBtn")') and s.ev('() => !document.getElementById("cardScreen").hidden'):
            s.ev('() => __pp.nextHole()')
        elif s.ev('() => !!document.getElementById("shareBtn")'):
            break
        s.page.wait_for_timeout(1000 * 0.15)
    toasts = [l for l in s.log if 'Penalty' in l]
    return s.ev('() => __pp.course.scores'), len(holes_seen)


def physics_checks(s):
    print('physics')
    P = lambda o: s.ev('o => __pp.physTest(o)', o)
    d = P({'x': 400, 'y': 500, 'club': 0, 'power': 1, 'ang': 0})
    check(165 <= d['carry'] <= 195, f"driver full carry ~180 m ({d['carry']:.0f} m), apex {d['apex']:.1f} m")
    w = P({'x': 400, 'y': 500, 'club': 1, 'power': 1, 'ang': 0})
    check(60 <= w['carry'] <= 75 and w['apex'] > 15, f"wedge carry ~68 m high arc ({w['carry']:.0f} m, apex {w['apex']:.1f} m)")
    sp = P({'x': 400, 'y': 500, 'club': 1, 'power': 1, 'ang': 0, 'spin': True})
    check(sp['run'] < w['run'] - 5, f"backspin stops the wedge sooner ({sp['run']:.0f} vs {w['run']:.0f} m)")
    pu = P({'x': 400, 'y': 500, 'club': 1, 'power': 1, 'ang': 0, 'punch': True})
    check(pu['apex'] < 4, f"punch stays low (apex {pu['apex']:.1f} m)")
    pt = P({'x': 400, 'y': 500, 'club': 2, 'power': 0.5, 'ang': 0})
    check(pt['apex'] < 0.5 and 5 < pt['run'] < 30, f"putter rolls ({pt['run']:.0f} m)")
    rd = P({'x': 20, 'y': 250, 'club': 2, 'power': 0.5, 'ang': 0})
    check(rd['run'] > pt['run'], f"roads roll faster than fairway ({rd['run']:.0f} vs {pt['run']:.0f} m)")
    bl = s.ev('() => __pp.buildings')
    gable = [b for b in bl if b['roof'] in ('gable', 'hip')][:6]
    ok = 0
    for b in gable:
        r = P({'x': b['cx'] + 0.3, 'y': b['cy'] + 0.2, 'h': b['eave'] + b['roofH'] + 8, 'vx': 1, 'vy': 0.5, 'vz': 0})
        ok += (r['out'] is None and r['above'] < 0.5 and 'roof' in r['evs'])
    check(ok == len(gable), f'ball rolls off sloped roofs onto the ground ({ok}/{len(gable)})')
    flat = [b for b in bl if b['roof'] == 'flat' and b['area'] > 300]
    r = P({'x': flat[0]['cx'], 'y': flat[0]['cy'], 'h': flat[0]['eave'] + 8, 'vx': 2, 'vy': 0, 'vz': 0})
    check(r['out'] == 'flatroof' and r['drop'] is not None, 'landing on a flat roof = stuck, with a drop point')
    r = P({'x': 520, 'y': 480, 'club': 1, 'power': 0.95, 'ang': -math.pi / 2})
    check(r['out'] == 'water', 'wedge into the pond = water')
    r = P({'x': gable[0]['cx'], 'y': gable[0]['cy'] + gable[0]['hw'] + 12, 'club': 2, 'power': 0.6, 'ang': -math.pi / 2})
    check('wall' in r['evs'], 'putt into a house bounces off the wall')
    hits = sum('tree' in P({'x': 600, 'y': y, 'club': 0, 'power': 0.8, 'ang': 0})['evs'] for y in range(600, 820, 20))
    check(hits >= 3, f'drives into the wood clip the trees ({hits}/11)')
    hw = sum('tree' in P({'x': 720, 'y': y, 'club': 1, 'power': 0.8, 'ang': 0})['evs'] for y in range(600, 820, 20))
    hp = sum('tree' in P({'x': 720, 'y': y, 'club': 1, 'punch': True, 'power': 0.8, 'ang': 0})['evs'] for y in range(600, 820, 20))
    check(hp < hw, f'punch shots go under the canopy ({hp} tree hits vs {hw} for a normal wedge)')


def weather_checks(s):
    print('weather')
    P = lambda o: s.ev('o => __pp.physTest(o)', o)
    calm = P({'x': 400, 'y': 500, 'club': 0, 'power': 1, 'ang': 0})
    s.ev('() => __pp.setWeather({wind_speed_10m: 8, wind_direction_10m: 0, wind_gusts_10m: 12, rain: 1.0, cloud_cover: 90, weather_code: 63, is_day: 1})')
    wx = P({'x': 400, 'y': 500, 'club': 0, 'power': 1, 'ang': 0})
    drift = wx['end'][1] - calm['end'][1]
    check(8 < drift < 35, f'a northerly wind blows the drive south ({drift:.1f} m)')
    check(wx['run'] - wx['carry'] < calm['run'] - calm['carry'], 'wet ground: less roll after landing')
    check(not s.ev('() => document.getElementById("windChip").hidden'), 'wind chip shows')
    s.page.wait_for_timeout(1500); s.shot('weather_rain')
    s.ev('() => __pp.setWeather(null)')
    back = P({'x': 400, 'y': 500, 'club': 0, 'power': 1, 'ang': 0})
    check(abs(back['end'][0] - calm['end'][0]) < 0.5 and abs(back['end'][1] - calm['end'][1]) < 0.5, 'weather off: back to calm physics')


def hill_checks(s):
    print('hills')
    t = [s.ev(f'() => __pp.terrainAt({x}, {y})') for x, y in [(0, 900), (450, 450), (760, 140)]]
    check(t[2] > t[1] > t[0] >= 0, f'terrain follows the elevation data (SW {t[0]:.1f} m, centre {t[1]:.1f} m, NE hill {t[2]:.1f} m)')
    P = lambda o: s.ev('o => __pp.physTest(o)', o)
    up = P({'x': 560, 'y': 160, 'club': 2, 'power': 0.6, 'ang': 0})
    dn = P({'x': 760, 'y': 160, 'club': 2, 'power': 0.6, 'ang': math.pi})
    check(dn['run'] > up['run'] + 0.3, f'putts roll further downhill than uphill ({dn["run"]:.1f} vs {up["run"]:.1f} m)')
    bl = s.ev('() => __pp.buildings')
    hb = s.ev('b => b.map(x => [__pp.world.hb[Math.floor(x.cy) * 900 + Math.floor(x.cx)], __pp.terrainAt(x.cx, x.cy)])', [b for b in bl if 600 < b['cx'] < 900 and b['cy'] < 300][:10])
    check(all(h > g + 2 for h, g in hb), 'houses on the hill stand on the ground (roof above the local terrain)')


def polish_checks(s):
    print('greens, worker, debug')
    check(s.ev('() => __pp.buildMode') == 'worker', 'course is built in a background worker')
    sl = s.ev('''() => __pp.course.holes.map(h => { const t = (x, y) => __pp.terrainAt(x, y); const c = h.cup;
        return Math.hypot(t(c.x + 3, c.y) - t(c.x - 3, c.y), t(c.x, c.y + 3) - t(c.x, c.y - 3)) / 6 })''')
    check(max(sl) < 0.04, f'greens are levelled (max slope {max(sl) * 100:.1f}%)')
    h = s.ev('() => __pp.hole')
    s.ev('c => __pp.placeBall(c.x + 6, c.y + 2)', h['cup'])
    s.page.wait_for_timeout(300)
    txt = s.ev('() => document.getElementById("hDist").textContent')
    check(('%' in txt) or ('flat' in txt), f'near the green the HUD reads the slope ("{txt}")')
    # the pin marker: a tag over the flag when it's in view, an edge badge with an arrow when it isn't
    s.ev('() => document.getElementById("pinBtn").click()'); s.page.wait_for_timeout(1500)
    pm = s.ev('() => { const m = document.getElementById("pinMark"); return [m.hidden, m.className, document.getElementById("pinDist").textContent] }')
    check(not pm[0] and pm[1] == 'over' and pm[2].isdigit(), f'pin tag shows over the flag when it is on screen ({pm})')
    s.ev('() => { __pp.cam.yaw += Math.PI; __pp.cam.yawT = __pp.cam.yaw }'); s.page.wait_for_timeout(1500)
    pm = s.ev('''() => { const m = document.getElementById("pinMark"), r = m.querySelector(".pm").getBoundingClientRect();
        return [m.hidden, m.className, r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight] }''')
    check(not pm[0] and pm[1] == 'edge' and pm[2], f'with the pin behind, the edge badge points the way and stays on screen ({pm})')
    s.ev('() => document.getElementById("pinMark").click()'); s.page.wait_for_timeout(1500)
    check(s.ev('() => document.getElementById("pinMark").className') == 'over', 'tapping the edge badge turns to face the pin')


def obstacle_checks(s):
    print('hedges, walls, fences, railway')
    P = lambda o: s.ev('o => __pp.physTest(o)', o)
    counts = s.ev('() => { const k = __pp.world.bk, c = [0, 0, 0, 0]; for (const v of k) c[v]++; return c }')
    check(all(counts[1:]), f'hedge, wall and fence cells are mapped ({counts[1:]})')
    r = P({'x': 500, 'y': 285, 'club': 2, 'power': 1, 'ang': -math.pi / 2})
    check('hedge' in r['evs'] and r['end'][1] > 264, f'a putt into the park hedge stops at it (y {r["end"][1]:.1f})')
    r = P({'x': 500, 'y': 290, 'club': 1, 'power': 0.56, 'ang': -math.pi / 2})
    check('hedge' not in r['evs'] and r['end'][1] < 262, 'a wedge flies over the hedge')
    r = P({'x': 148, 'y': 458, 'club': 2, 'power': 0.9, 'ang': -math.pi / 2})
    check('wall' in r['evs'] and r['end'][1] > 446, 'the churchyard wall bounces a putt back')
    r = P({'x': 150, 'y': 873, 'club': 2, 'power': 0.6, 'ang': math.pi / 2})
    check('wall' in r['evs'] and r['end'][1] < 881.5, 'the railway is fenced off')


def tutorial_checks(base):
    print('first-hole tips')
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test&tips')
        s.wait_mode(['flyover'], 120000); s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        s.page.wait_for_function('() => __pp.tut === "pull"', timeout=20000)
        s.page.wait_for_timeout(1200); s.shot('tips_1_pull')
        bx, by = s.ev('() => __pp.ballScreen()')
        m = s.page.mouse
        m.move(bx, by); m.down()
        for k in range(1, 15): m.move(bx + k * 0.5, by + k * 11)
        s.page.wait_for_timeout(500)
        a = s.ev('() => __pp.tut'); s.shot('tips_2_aim')
        m.up(); s.page.wait_for_timeout(200)
        f = s.ev('() => __pp.tut')
        s.ev('() => { __pp.timeScale = 4 }')
        s.page.wait_for_function('() => __pp.tut === "look"', timeout=60000)
        s.ev('() => document.getElementById("coachOk").click()')
        done = s.ev('() => [__pp.tut, localStorage.getItem("pp-tut")]')
        check(a == 'aim' and f == 'fly' and done == [None, '1'], f'tips walk through pull, aim, backspin and the fairway, then stay done ({a}, {f}, {done})')


def holing_checks(base):
    print('putting and holing out')
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000); s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        c = s.ev('() => __pp.hole.cup')
        s.ev('c => __pp.placeBall(c.x - 7, c.y - 2)', c); s.wait_mode(['aim'])
        s.ev('() => __pp.setClub(2)'); s.page.wait_for_timeout(1500)
        cz, bz = s.ev('() => [__pp.camZ, __pp.ball.z]')
        check(cz - bz < 3.5, f'the putting camera sits low behind the ball ({cz - bz:.1f} m up)')
        bx, by = s.ev('() => __pp.ballScreen()')
        s.ev('a => __pp.simulateDrag(a[0], a[1], a[0], a[1] + 60)', [bx, by]); s.page.wait_for_timeout(600)
        pr = s.ev('() => [__pp.village.marker.visible, !document.getElementById("landLabel").hidden]')
        check(pr == [False, True], f'a putt preview has no landing ring, just the line and label ({pr})')
        s.ev('() => __pp.cancelDrag()')
        p = min(1, math.sqrt(2 * 3.6 * math.hypot(7, 2)) / 18 * 1.08)
        s.ev('() => { __pp.timeScale = 0.5 }')
        s.ev('a => __pp.shootAt(a[0], a[1])', [p, math.atan2(2, 7)])
        s.page.wait_for_function('() => __pp.flagLift > 0.5 || __pp.mode === "done"', timeout=30000)
        lifted = s.ev('() => [__pp.mode, __pp.flagLift]')
        s.wait_mode(['done'], 30000)
        cup = s.ev('() => [__pp.cupCam, __pp.flagLift]')
        s.page.wait_for_timeout(100); s.shot('holed_cup_cam')
        check(lifted[1] > 0.5 and cup[0], f'the flag lifts out as the putt rolls up ({lifted}), then the camera cuts to the cup ({cup})')
        s.page.wait_for_function('() => !document.getElementById("cardScreen").hidden', timeout=10000)
        sunk = s.ev('() => [__pp.terrainAt(__pp.hole.cup.x, __pp.hole.cup.y) - __pp.ball.z, Math.hypot(__pp.ball.x - __pp.hole.cup.x, __pp.ball.y - __pp.hole.cup.y), __pp.village.confettiData.length, __pp.village.flags[0].well.visible]')
        check(sunk[0] > 0.6 and sunk[1] < 0.3 and sunk[2] >= 40 and sunk[3], f'the ball drops to the bottom of a real cup ({sunk[0]:.2f} m down, {sunk[1]:.2f} m off centre) with confetti for the ace ({sunk[2]} pieces)')
        card = s.ev('''() => [document.querySelector('#card .stars .on')?.textContent, !!document.getElementById('retryBtn'), localStorage.getItem('pp-stars')]''')
        s.shot('holed_card_stars')
        check(card[0] == '★★★' and card[1] and '[3]' in (card[2] or ''), f'a hole in one earns three stars, saved for the postcode, with a retry button ({card})')
        s.ev('() => document.getElementById("retryBtn").click()'); s.wait_mode(['aim'])
        again = s.ev('() => [__pp.hi, __pp.strokes, __pp.course.scores[0] == null]')
        check(again == [0, 0, True], f'retry replays the hole from the tee ({again})')
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test&intro')
        s.wait_mode(['flyover'], 120000); s.ev('() => __pp.skipIntro()')
        m0 = s.ev('() => __pp.mode'); s.page.wait_for_timeout(1500); s.shot('hole_intro_orbit')
        m1 = s.ev('() => __pp.mode')
        s.page.mouse.click(195, 400); s.page.wait_for_timeout(200)
        m2 = s.ev('() => __pp.mode')
        check([m0, m1, m2] == ['intro', 'intro', 'aim'], f'each hole opens with a short orbit that a tap skips ({m0}, {m1}, {m2})')


def secret_checks(base):
    print('the secret hole')
    for pc in ('TE11ST', 'TE22ND'):
        with Session(base) as s:
            s.page.goto(base + f'?pc={pc}&test')
            s.wait_mode(['flyover'], 120000)
            sec = s.ev('() => __pp.secret'); info = s.ev('() => document.getElementById("introInfo").textContent')
            holes = s.ev('() => __pp.course.holes.map(h => ({cup: h.cup, tee: h.tee}))')
            if not sec:
                lms = s.ev('() => __pp.looks.landmarks.length')
                check(lms == 0 and 'hidden cup' not in info, f'{pc}: no landmarks on the map ({lms}), so no secret cup and no hint'); continue
            clear = all(math.hypot(h['cup']['x'] - sec['x'], h['cup']['y'] - sec['y']) > 25 for h in holes)
            check(clear and sec['name'] in info, f"{pc}: a secret cup is hidden by {sec['name']} ({sec['k']}, near hole {sec['hole'] + 1}), hinted in the fly-over")
            if pc != 'TE11ST':
                continue
            s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
            # putt into it from a few metres away, from whichever side is open
            ok = False
            # a putt that would stop dead on the cup (rolling resistance depends on the grass there)
            for a, dec in [(i * math.pi / 4, dec) for dec in (6.5, 3.2) for i in range(8)]:
                x, y = sec['x'] - math.cos(a) * 4, sec['y'] - math.sin(a) * 4
                s.ev('p => __pp.placeBall(p[0], p[1])', [x, y]); s.wait_mode(['aim'])
                s.ev('() => { __pp.setClub(2); __pp.timeScale = 2 }')
                s.ev('a => __pp.shootAt(a[0], a[1])', [min(1, math.sqrt(2 * dec * 4) / 18), a])
                s.page.wait_for_function('() => __pp.mode !== "moving"', timeout=30000); s.page.wait_for_timeout(100)
                if s.ev('() => localStorage.getItem("pp-secret-TE11ST")') == '1':
                    ok = True; break
                s.wait_mode(['aim'], 30000)
            s.wait_mode(['aim'], 30000)
            check(ok and s.ev('() => __pp.strokes') == 0, f'sinking the secret cup unlocks the bonus hole, and the shot doesn\'t count (strokes {s.ev("() => __pp.strokes")})')
            s.ev('() => __pp.playSecretHole()'); s.wait_mode(['aim'])
            h = s.ev('() => [__pp.hi, __pp.hole.par, __pp.hole.cup, __pp.course.holes.length]')
            check(h[0] == 9 and 3 <= h[1] <= 5 and abs(h[2]['x'] - sec['x']) < 0.01 and h[3] == 10, f'the bonus hole plays to the secret cup ({h})')
            s.ev('() => { __pp.timeScale = 4 }')
            for _ in range(40):
                m = s.ev('() => __pp.mode')
                if m == 'aim': s.ev('() => __pp.smartShot()')
                if not s.ev('() => document.getElementById("cardScreen").hidden'): break
                s.page.wait_for_timeout(300)
            s.shot('secret_hole_card')
            card = s.ev('() => [document.getElementById("card").textContent, !!document.getElementById("againBtn")]')
            check('secret' in card[0] and card[1], f'the bonus hole ends on its own card ({card[0][:60]!r})')


def postman_checks(base):
    print("Postman's Round")
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        s.ev('() => localStorage.removeItem("pp-postman-TE11ST")')
        saved = s.ev('() => localStorage.getItem("pp-round")')
        label = s.ev('() => document.getElementById("postmanBtn").textContent')
        check("Postman" in label and 'time trial' in label, f'the fly-over offers Postman\'s Round ({label!r})')
        s.ev('() => document.getElementById("postmanBtn").click()'); s.wait_mode(['aim'])
        check(s.ev('() => [__pp.hi, __pp.mode]') == [0, 'aim'], 'it tees off on hole 1 straight away (no hole orbit)')
        s.page.wait_for_timeout(1200)
        p = s.ev('() => __pp.postman')
        chip = s.ev('() => [document.getElementById("hTotalL").textContent, document.getElementById("hTotal").textContent]')
        check(p and p['clock'] > 0.5 and chip[0] == 'Time' and ':' in chip[1], f'the clock runs while you aim and shows in the HUD ({p and round(p["clock"], 1)} s, chip {chip})')
        s.shot('postman_hud')
        s.ev('() => { __pp.timeScale = 4 }')
        glide_still, t0 = None, time.time()
        while time.time() - t0 < 900:
            m = s.ev('() => __pp.mode')
            if m == 'aim': s.ev('() => __pp.smartShot()')
            elif m == 'glide' and glide_still is None:
                a = s.ev('() => __pp.postman.clock'); s.page.wait_for_timeout(250); b = s.ev('() => __pp.postman && __pp.postman.clock')
                if s.ev('() => __pp.mode') == 'glide': glide_still = a == b
            if s.ev('() => !!document.getElementById("postAgainBtn") && !document.getElementById("cardScreen").hidden'): break
            s.page.wait_for_timeout(150)
        check(glide_still is True, 'the clock stops during the walk to the next tee')
        s.shot('postman_card')
        card = s.ev('() => document.getElementById("card").textContent')
        best = s.ev('() => +localStorage.getItem("pp-postman-TE11ST")')
        scores, pars = s.ev('() => [__pp.course.scores, __pp.course.holes.map(h => h.par)]')
        over = sum(max(0, a - b) for a, b in zip(scores, pars))
        check(len(scores) == 9 and best > 0 and "Postman" in card and 'time to beat' in card, f'nine holes end on a time card and the time is kept ({best} s, {scores})')
        check((f'+ {over * 10} s' in card) if over else 'no shots over par' in card, f'10 s added per shot over par ({over} over)')
        check(s.ev('() => localStorage.getItem("pp-round")') == saved and s.ev('() => __pp.postman') is None, 'a time trial leaves any saved normal round alone')
        s.page.goto(base + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        label = s.ev('() => document.getElementById("postmanBtn").textContent')
        check('best' in label, f'the fly-over shows the best time next time ({label!r})')


def aim_frame_checks(base):
    print('aim camera frames the landing spot')
    for pc in ('TE11ST', 'TE22ND'):
        with Session(base) as s:
            s.page.goto(base + f'?pc={pc}&test'); s.wait_mode(['flyover'], 120000)
            s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
            bad = []
            for i in range(9):
                s.ev(f'() => __pp.goHole({i})'); s.wait_mode(['aim']); s.page.wait_for_timeout(800)
                s.ev('() => __pp.setClub(0)'); s.page.wait_for_timeout(150)
                bx, by = s.ev('() => __pp.ballScreen()')
                s.ev(f'() => __pp.simulateDrag({bx}, {by}, {bx + 3}, {by + 190})'); s.page.wait_for_timeout(2000)
                L = s.ev('() => __pp.landScreen')
                # a spot knocked far sideways off a wall can't be framed by the camera (its label clamps to the edge instead)
                if L and 0 <= L['land'][0] <= L['W'] and not (L['top'] + 40 <= L['land'][1] <= L['ball'][1] - 80):
                    bad.append((i + 1, round(L['land'][1]), round(L['top'])))
                s.ev('() => __pp.simulateDrag(195, 600, 200, 520)'); s.ev('() => __pp.releaseDrag()'); s.page.wait_for_timeout(250)
            check(not bad, f'{pc}: a full drive\'s landing spot sits clear of the top bar on every hole {bad or ""}')


def sound_checks(base):
    print('sound and vibration')
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test'); s.wait_mode(['flyover'], 120000)
        s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        # a real tap unlocks audio (browsers refuse it before one)
        s.page.mouse.click(30, 420); s.page.wait_for_timeout(400)
        st = s.ev('() => __pp.snd.ctx && __pp.snd.ctx.state')
        check(st == 'running', f'a tap starts the audio ({st})')
        s.ev('() => { window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true } }')
        s.ev('() => { __pp.timeScale = 3; __pp.smartShot() }')
        s.page.wait_for_function('() => __pp.mode !== "moving"', timeout=60000)
        vb = s.ev('() => window.__vib')
        check(len(vb) >= 2 and isinstance(vb[0], int) and vb[0] >= 12, f'the phone buzzes on the strike and the landing ({vb})')
        p = s.ev('() => __pp.snd.played')
        check(any(k.startswith('strike-') for k in p) and any(k.startswith('hit-') for k in p), f'a shot sounds the strike and the landing ({sorted(p)})')
        # every sound renders to real, unclipped audio
        r = s.page.evaluate("""async () => {
          const out = {}; const all = [['driver', x => x.strike('driver', 1)], ['putt', x => x.strike('putter', .5)], ['fairway', x => x.hit('fairway', 24)], ['road', x => x.hit('road', 20)],
            ['wall', x => x.hit('wall', 20)], ['water', x => x.hit('water', 20)], ['tree', x => x.hit('tree', 20)], ['cup', x => x.cup(true)], ['band', x => x.ui('band')]];
          for (const [n, f] of all) {
            const c = new OfflineAudioContext(1, 44100, 44100), x = new __pp.Sound(false, false); x.unlock(c);
            c.suspend(0.2).then(() => { f(x); c.resume(); });
            const d = (await c.startRendering()).getChannelData(0); let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); out[n] = pk;
          }
          const c = new OfflineAudioContext(2, 44100 * 3, 44100), x = new __pp.Sound(false, true); x.unlock(c); x.setScene(true, { day: true, wind: 4, rain: 0, snow: 0 });
          const d = (await c.startRendering()).getChannelData(0); let pk = 0; for (let i = 44100 * 2; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); out.ambience = pk;
          return out; }""")
        loud = {k: round(v, 2) for k, v in r.items() if k != 'ambience'}
        check(all(0.1 < v < 0.9 for v in loud.values()), f'each sound plays at a sensible level without clipping {loud}')
        check(0.002 < r['ambience'] < 0.06, f"the street ambience is quiet ({r['ambience']:.3f} peak)")
        # settings: street sounds and sound in the pause menu
        s.ev('() => document.getElementById("menuBtn").click()'); s.page.wait_for_timeout(200)
        rows = s.ev('() => [...document.querySelectorAll("#card .set span:first-child")].map(e => e.textContent)')
        check('Sound' in rows and 'Street sounds' in rows, f'the pause menu has Sound and Street sounds ({rows})')
        s.ev('() => document.getElementById("ambBtn").click()')
        a = s.ev('() => [localStorage.getItem("pp-amb"), __pp.snd.ambOn]')
        s.ev('() => document.getElementById("muteBtn").click()')
        m = s.ev('() => [localStorage.getItem("pp-muted"), __pp.snd.muted, document.getElementById("ambBtn").getAttribute("aria-pressed")]')
        check(a == ['0', False] and m == ['1', True, 'false'], f'street sounds and sound switch off and are remembered ({a}, {m})')
        s.ev('() => document.getElementById("ambBtn").click()')
        m2 = s.ev('() => [localStorage.getItem("pp-muted"), localStorage.getItem("pp-amb")]')
        check(m2 == ['0', '1'], f'turning street sounds back on turns sound back on too ({m2})')
        vib = s.ev('() => typeof navigator.vibrate === "function"')
        has = s.ev('() => !!document.getElementById("hapBtn")')
        if vib and has:
            s.ev('() => document.getElementById("hapBtn").click()')
            check(s.ev('() => localStorage.getItem("pp-haptics")') == '0', 'vibration can be switched off')
        else:
            check(not has, 'no vibration setting where the phone can\'t vibrate')
        s.ev('() => document.getElementById("resBtn").click()')


def turn_checks(base):
    print('turning the camera')
    # swipes are dispatched inside the page at phone timing (one move every 8 ms): headless frames are too slow to deliver real ones in time
    SWIPE = """([x0, y0, dx, dy, n, hold]) => {
        const c = document.getElementById('c'), id = 7, wait = ms => { const t = performance.now(); while (performance.now() - t < ms) {} };
        const ev = (k, x, y) => c.dispatchEvent(new PointerEvent(k, { pointerId: id, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' }));
        ev('pointerdown', x0, y0);
        for (let k = 1; k <= n; k++) { wait(8); ev('pointermove', x0 + dx * k / n, y0 + dy * k / n); }
        if (hold) wait(hold);
        ev('pointerup', x0 + dx, y0 + dy);
        return __pp.spin; }"""
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test'); s.wait_mode(['flyover'], 120000)
        s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim']); s.page.wait_for_timeout(2000)
        st = lambda: s.ev("""() => { const b = __pp.ball, c = __pp.cam; return { r: Math.hypot(c.pos.x - (b.x - 450), c.pos.z - (b.y - 450)), yaw: c.yawT, h: c.height } }""")
        # a quick sideways flick with a little downward drift, lifted while still moving
        a = st(); sp = s.ev(SWIPE, [40, 300, 240, 30, 12, 0]); b = st()
        s.page.wait_for_timeout(300); mid = st(); s.page.wait_for_timeout(2500); c = st(); s.page.wait_for_timeout(300); c2 = st()
        check(abs(a['h'] - c['h']) < 1e-6, f"a sideways swipe turns without tilting (height {a['h']:.2f} -> {c['h']:.2f})")
        check(abs(sp) > 0.6 and abs(c['yaw'] - b['yaw']) > 0.1 and abs(c2['yaw'] - c['yaw']) < 1e-3,
              f"a flick glides on after letting go, then stops ({sp:.1f} rad/s; {b['yaw']:.2f} -> {c['yaw']:.2f})")
        check(abs(mid['r'] - a['r']) < 0.6, f"the camera swings round the ball, not across it (distance {a['r']:.1f} -> {mid['r']:.1f} mid-turn)")
        # drag, hold still, then lift: no glide
        sp = s.ev(SWIPE, [40, 300, 100, 0, 8, 150])
        check(sp == 0, 'a finger that stops before lifting leaves the view where it is')
        # an up-and-down swipe tilts without turning
        y0 = st(); s.ev(SWIPE, [40, 300, 18, 120, 8, 0]); s.page.wait_for_timeout(200); y1 = st()
        check(abs(y1['yaw'] - y0['yaw']) < 1e-6 and y1['h'] > y0['h'] + 3, f"an up-and-down swipe tilts without turning (height {y0['h']:.1f} -> {y1['h']:.1f})")
        # a tap catches a glide
        s.ev(SWIPE, [40, 300, 240, 0, 12, 0]); s.page.mouse.click(30, 420); s.page.wait_for_timeout(100)
        check(s.ev('() => __pp.spin') == 0, 'a tap stops a gliding turn')

def daily_checks(base):
    print('daily postcode and friend challenges')
    CAP = """() => { window.__shared = null; navigator.share = d => { window.__shared = d; return Promise.resolve(); }; }"""
    with Session(base) as s:
        s.page.goto(base + '?test'); s.page.wait_for_selector('#daily .dh', timeout=30000)
        s.ev('() => { localStorage.removeItem("pp-daily"); }'); s.page.reload(); s.page.wait_for_selector('#daily .dh', timeout=30000)
        card = s.ev('() => document.getElementById("daily").textContent')
        today = s.ev('() => __pp.todayPc()')
        check('Daily #' in card and today in card and 'Play today' in card, f'the menu shows today\'s postcode ({today}): {card.strip()[:60]!r}')
        s.shot('daily_menu')
        s.ev('() => document.getElementById("dailyPlay").click()'); s.wait_mode(['flyover'], 120000)
        info = s.ev('() => document.getElementById("introInfo").textContent')
        check(info.startswith('Daily #'), f'the fly-over says it\'s the daily ({info[:40]!r})')
        s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        pars = s.ev('() => __pp.course.holes.map(h => h.par)')
        mine = [p + d for p, d in zip(pars, [-1, 0, 0, 1, 0, 0, 2, 0, -1])]
        s.ev(CAP); s.ev('sc => __pp.fakeRound(sc)', mine)
        txt = s.ev('() => document.getElementById("card").textContent')
        check('Daily #' in txt and '🔥 1-day streak' in txt and '🟩⬜⬜🟧⬜⬜🟥⬜🟩' in txt, 'the scorecard shows the daily grid and a 1-day streak')
        s.ev('() => { const n = document.getElementById("nameIn"); n.value = "Sam"; n.dispatchEvent(new Event("change")); }')
        s.ev('() => document.getElementById("shareBtn").click()'); s.page.wait_for_timeout(200)
        sh = s.ev('() => window.__shared')
        check(sh and 'Daily #' in sh['text'] and '🟩⬜⬜🟧' in sh['text'] and 'daily=' in sh['url'] and '&c=' in sh['url'], f"sharing sends the grid and a challenge link ({sh and sh['url'][-50:]})")
        s.shot('daily_scorecard')
        # a second round the same day doesn't replace the first
        s.ev('sc => __pp.fakeRound(sc)', pars)
        kept = s.ev('() => JSON.parse(localStorage.getItem("pp-daily"))')
        check(list(kept.values())[0]['scores'] == mine and 'first round today' in s.ev('() => document.getElementById("card").textContent'), 'only the first round of the day counts')
        s.ev('() => document.getElementById("newBtn").click()'); s.page.wait_for_selector('#daily .dr', timeout=10000)
        card = s.ev('() => document.getElementById("daily").textContent')
        check('🔥 1' in card and 'Next postcode in' in card, f'the menu then shows today\'s result and the streak: {card.strip()[:70]!r}')
        # streak: yesterday and the day before done too
        s.ev("""() => { const all = JSON.parse(localStorage.getItem('pp-daily')); const k = +Object.keys(all)[0]; all[k - 1] = { ...all[k], n: k - 1 }; all[k - 2] = { ...all[k], n: k - 2 }; all[k - 4] = { ...all[k], n: k - 4 }; localStorage.setItem('pp-daily', JSON.stringify(all)); }""")
        s.page.reload(); s.page.wait_for_selector('#daily .dr', timeout=30000)
        check('🔥 3' in s.ev('() => document.getElementById("daily").textContent'), 'the streak counts days in a row (a gap breaks it)')
        # open the challenge link as the friend
        url = sh['url'].replace('https://', 'http://')
        s.ev('() => { localStorage.removeItem("pp-daily"); localStorage.removeItem("pp-round"); }')
        s.page.goto(url + '&test'); s.wait_mode(['flyover'], 120000)
        vs = s.ev('() => document.getElementById("introVs").textContent')
        tot = sum(mine); par = sum(pars)
        check(vs.startswith('Sam challenges you') and str(tot) in vs, f'the friend sees who to beat ({vs!r})')
        s.shot('challenge_flyover')
        s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        theirs = [p + d for p, d in zip(pars, [0, 0, -1, 0, 0, 0, 0, 0, -1])]
        s.ev('sc => __pp.fakeRound(sc)', theirs)
        txt = s.ev('() => document.getElementById("card").textContent')
        check(f'You beat Sam by {tot - sum(theirs)}' in txt and 'Send it back' in txt, f'the scorecard compares the two cards ({txt[txt.find("You"):txt.find("You") + 20]!r})')
        s.shot('challenge_scorecard')
        # a Postman's Round challenge
        code = s.ev('() => { const j = JSON.stringify({ n: "Jo", t: 312.4 }); return btoa(j).replace(/=+$/, "") }')
        s.page.goto(base + f'?pc=TE11ST&c={code}&test'); s.wait_mode(['flyover'], 120000)
        pb = s.ev('() => [document.getElementById("postmanBtn").textContent, document.getElementById("postmanBtn").classList.contains("ghost"), document.getElementById("introVs").textContent]')
        check('Jo: 5:12.4' in pb[0] and not pb[1] and "Postman's Round" in pb[2], f'a time challenge puts Postman\'s Round first ({pb})')
        # a mangled link is ignored
        s.page.goto(base + '?pc=TE11ST&c=%%%broken&test'); s.wait_mode(['flyover'], 120000)
        check(s.ev('() => __pp.challenge') is None and s.ev('() => document.getElementById("introVs").hidden'), 'a broken challenge link just opens the course')


def resume_checks(base):
    print('resume a round')
    with Session(base) as s:
        s.page.goto(base + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        s.ev('() => __pp.skipIntro()'); s.wait_mode(['aim'])
        # a gentle wedge that won't hole out
        s.ev('() => { __pp.timeScale = 4; __pp.setClub(1) }')
        h = s.ev('() => __pp.hole')
        s.ev('a => __pp.shootAt(0.4, a)', math.atan2(h['cup']['y'] - h['tee']['y'], h['cup']['x'] - h['tee']['x']))
        s.page.wait_for_function('() => __pp.mode === "aim" && __pp.strokes >= 1', timeout=60000)
        before = s.ev('() => [__pp.hi, __pp.strokes, Math.round(__pp.ball.x), Math.round(__pp.ball.y)]')
        s.page.goto(base + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        label = s.ev('() => document.getElementById("skipIntro").textContent')
        s.shot('resume_intro')
        s.ev('() => document.getElementById("skipIntro").click()')
        s.wait_mode(['aim'])
        after = s.ev('() => [__pp.hi, __pp.strokes, Math.round(__pp.ball.x), Math.round(__pp.ball.y)]')
        check('Carry on' in label and before == after, f'a reloaded round carries on where it stopped ({label!r}: {before} -> {after})')
        s.page.goto(base + '?pc=TE11ST&test&debug')
        s.wait_mode(['flyover'], 120000)
        s.ev('() => document.getElementById("newRound").click()')
        s.wait_mode(['aim'])
        check(s.ev('() => [__pp.hi, __pp.strokes]') == [0, 0], '"Start a new round" starts from hole 1')
        s.page.wait_for_timeout(2500)
        check('fps' in s.ev('() => (document.getElementById("debug") || {}).textContent || ""'), '?debug shows the frame-rate readout')
        s.shot('debug_overlay')


def penalty_flow(s):
    print('penalties in play')
    h = s.ev('() => __pp.hole')
    # hit hard sideways out of the corridor (into full shade)
    s.ev('() => { __pp.timeScale = 3 }')
    tee, cup = h['tee'], h['cup']
    b0 = s.ev('() => __pp.ball')
    base = math.atan2(cup['y'] - b0['y'], cup['x'] - b0['x'])
    side = None
    for k in range(1, 12):
        for sgn in (1, -1):
            a = base + sgn * k * 0.2
            r = s.ev('o => __pp.physTest(o)', {'x': b0['x'], 'y': b0['y'], 'club': 0, 'power': 0.8, 'ang': a})
            if r['zoneEnd'] == 'out' and r['out'] is None:
                side = a; break
        if side is not None: break
    check(side is not None, 'found a shot that finishes out of bounds')
    before, pen0 = s.ev('() => __pp.strokes'), s.ev('() => __pp.penalties')
    s.ev('() => __pp.setClub(0)')
    s.ev('a => __pp.shootAt(0.8, a)', side)
    s.page.wait_for_function('p => __pp.penalties > p', arg=pen0, timeout=60000)
    s.shot('penalty_oob')
    s.wait_mode(['aim'], 60000)
    after = s.ev('() => __pp.strokes')
    b = s.ev('() => __pp.ball')
    check(after == before + 2, f'out of bounds = shot + 1 penalty stroke ({before} -> {after})')
    check(s.ev('b => __pp.zoneKindAt(b.x, b.y)', b) == 'play', 'dropped back at an in-play point')
    s.shot('penalty_dropped')


def house_drop_checks(s):
    print('free drop off houses (built-up towns)')
    s.ev('() => __pp.placeBall(__pp.hole.tee.x, __pp.hole.tee.y)')
    s.ev('() => { __pp.timeScale = 3 }')
    b0, cup = s.ev('() => __pp.ball'), s.ev('() => __pp.hole.cup')
    base = math.atan2(cup['y'] - b0['y'], cup['x'] - b0['x'])
    found = None
    for k in range(0, 32):
        for sgn in (1, -1):
            for pw in (0.5, 0.75, 1):
                a = base + sgn * k * 0.1
                r = s.ev('o => __pp.physTest(o)', {'x': b0['x'], 'y': b0['y'], 'club': 0, 'power': pw, 'ang': a})
                if (r['zoneEnd'] == 'out' and r['out'] is None or r['out'] == 'flatroof') and ('wall' in r['evs'] or 'roof' in r['evs']):
                    found = (pw, a); break
            if found: break
        if found: break
    check(found is not None, f'found a drive a house knocks out of play: {found}')
    if not found:
        return
    before, pen0 = s.ev('() => __pp.strokes'), s.ev('() => __pp.penalties')
    s.ev('() => __pp.setClub(0)')
    s.ev('f => __pp.shootAt(f[0], f[1])', list(found))
    s.page.wait_for_function('() => __pp.mode === "wait"', timeout=60000)
    s.shot('terraces_house_drop')
    s.wait_mode(['aim'], 60000)
    after, pen1 = s.ev('() => __pp.strokes'), s.ev('() => __pp.penalties')
    check(after == before + 1 and pen1 == pen0, f'a house knocking it out costs the shot only, no penalty ({before} -> {after}, penalties {pen0} -> {pen1})')
    check(s.ev('() => __pp.zoneKindAt(__pp.ball.x, __pp.ball.y)') == 'play', 'dropped back in play')


def relief_checks(s):
    print('built-up easing')
    holes = s.ev('() => __pp.course.holes.map(h => ({par: h.par, ease: h.ease}))')
    check(sum(h['ease'] for h in holes) / len(holes) > 0.5, f'terraced holes count as built-up: {[round(h["ease"], 2) for h in holes]}')
    # a fairway spot jammed against a terrace wall, with the green further on
    spot = s.ev("""() => { const w = __pp.world, h = __pp.hole, S = 900;
      for (let y = 20; y < S - 20; y++) for (let x = 20; x < S - 20; x++) {
        if (__pp.zoneKindAt(x + .5, y + .5) !== 'play' || w.hb[y * S + x] > 0) continue;
        const z = __pp.terrainAt(x + .5, y + .5);
        if (w.hb[(y + 2) * S + x] > z + 4 || w.hb[(y - 2) * S + x] > z + 4) return [x + .5, y + .5];
      } return null; }""")
    check(spot is not None, f'found a fairway spot against a terrace wall: {spot}')
    if not spot:
        return
    s.ev('p => __pp.placeBall(p[0], p[1])', spot)
    before = s.ev('() => [__pp.strokes, Math.hypot(__pp.ball.x - __pp.hole.cup.x, __pp.ball.y - __pp.hole.cup.y)]')
    check(s.ev('() => !!__pp.relief && !document.getElementById("reliefBtn").hidden'), 'a ball against a wall is offered a free drop')
    s.shot('terraces_relief_offer')
    s.ev('() => document.getElementById("reliefBtn").click()')
    after = s.ev('() => [__pp.strokes, Math.hypot(__pp.ball.x - __pp.hole.cup.x, __pp.ball.y - __pp.hole.cup.y), __pp.zoneKindAt(__pp.ball.x, __pp.ball.y)]')
    check(after[0] == before[0] and after[1] >= before[1] - 0.01 and after[2] != 'out', f'free drop: no penalty, not nearer the hole, still in play ({before} -> {after})')
    s.ev('() => __pp.placeBall(__pp.hole.tee.x, __pp.hole.tee.y)')
    check(s.ev('() => document.getElementById("reliefBtn").hidden'), 'no free drop on the tee')


def main():
    if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures', 'testbury.overpass.json')):
        import make_fixtures  # noqa: F401  (builds them on import)
    print('== Testbury (grid, park + pond, wood, river + bridge, terraces) ==')
    with Session(BASE) as s:
        t = time.time()
        s.page.goto(BASE + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        print(f'  course built in {time.time() - t:.1f}s')
        s.page.wait_for_timeout(1000 * 1.2)
        s.shot('testbury_01_flyover')
        holes = s.ev('() => __pp.course.holes.map(h => ({par: h.par, len: Math.round(h.len), name: h.name}))')
        check(len(holes) == 9, f'9 holes generated ({len(holes)})')
        check(all(3 <= h['par'] <= 5 for h in holes), 'pars between 3 and 5')
        lk = s.ev('() => __pp.looks')
        check(len(lk['streetNames']) >= 8 and lk['labelCount'] >= 15, f"street names painted along the roads ({len(lk['streetNames'])} streets, {lk['labelCount']} labels)")
        check(lk['home'] and lk['homeVisible'], '"You are here" pin shows during the fly-over')
        check(lk['redBrick'] > lk['n'] * 0.35, f"Midlands town is mostly red brick ({lk['redBrick']}/{lk['n']})")
        lms = {l['name']: l for l in lk['landmarks']}
        check(lms.get("St Mary's Church", {}).get('tower'), "the church gets a tower")
        check(lms.get('The Red Lion', {}).get('face') and lms.get('Page Turners', {}).get('face'), 'the pub and shops get a named fascia on the street side')
        check(lk['totems'] >= 2, f"station and memorial without a building get a name post ({lk['totems']})")
        check(lk['furn'].get('postbox') == 3 and lk['furn'].get('busstop') == 3 and lk['furn'].get('belisha') == 2 and lk['zebras'] == 1,
              f"post boxes, bus stops and a zebra crossing are placed ({lk['furn']}, zebras {lk['zebras']})")
        check(lk['furn'].get('lamp', 0) > 100, f"street lamps line the roads ({lk['furn'].get('lamp', 0)})")
        check("St Mary's Church" in lk['lmLabels'] and 'The Red Lion' in lk['lmLabels'], 'landmarks are labelled in the fly-over: ' + ', '.join(lk['lmLabels']))
        check(sum(1 for h in holes if h['name']) >= 7, 'holes are named after nearby streets/parks: ' + ', '.join(h['name'] or '–' for h in holes))
        save_course(s, 'testbury_course_all')
        save_course(s, 'testbury_course_hole2', 1)
        s.ev('() => __pp.skipIntro()')
        s.wait_mode(['aim'])
        s.page.wait_for_timeout(1000 * 3.5)
        s.shot('testbury_02_tee')
        physics_checks(s)
        weather_checks(s)
        hill_checks(s)
        polish_checks(s)
        obstacle_checks(s)
        s.ev('() => __pp.placeBall(__pp.hole.tee.x, __pp.hole.tee.y)')
        # same postcode, same course
        h1 = s.ev('() => __pp.course.holes.map(h => [Math.round(h.cup.x), Math.round(h.cup.y)])')
        # aim preview
        s.ev('() => __pp.simulateDrag(195, 600, 200, 800)')
        s.page.wait_for_timeout(1000 * 1.5); s.shot('testbury_03_aim_preview')
        lab = s.ev('() => document.getElementById("landLabel").textContent')
        check('yds' in lab and lab[0] in '✓⚠✕', f'landing label shows the carry with a symbol ("{lab}")')
        s.ev('() => __pp.simulateDrag(195, 600, 120, 790)')
        s.page.wait_for_timeout(1000 * 1.2); s.shot('testbury_04_aim_preview_left')
        lab2 = s.ev('() => [document.getElementById("landLabel").textContent, document.getElementById("landLabel").className]')
        print('   off-line preview:', lab2)
        # the ball sits clear of the controls, and only a drag that starts on the ball shoots
        bx, by = s.ev('() => __pp.ballScreen()')
        ui = s.ev('() => Math.min(document.getElementById("clubs").getBoundingClientRect().top, document.getElementById("hDist").getBoundingClientRect().top)')
        check(by < ui - 40, f'the ball is framed above the info bar and clubs (ball y {by:.0f}, controls from y {ui:.0f})')
        m = s.page.mouse
        m.move(60, by); m.down()
        for k in range(1, 10): m.move(60 + k * 3, by + k * 14)
        m.up(); s.page.wait_for_timeout(400)
        check(s.ev('() => __pp.strokes') == 0, 'dragging away from the ball looks around instead of shooting')
        # slide up past the start point = cancel
        s.ev('() => __pp.simulateDrag(195, 600, 200, 520)')
        s.page.wait_for_timeout(500)
        armed = s.ev('() => document.getElementById("cancelZone").classList.contains("armed")')
        s.ev('() => __pp.releaseDrag()')
        s.page.wait_for_timeout(300)
        check(armed and s.ev('() => __pp.strokes') == 0 and s.ev('() => __pp.mode') == 'aim', 'sliding up cancels the shot')
        # long shots sway: the preview landing moves over time while holding still
        s.ev('() => __pp.simulateDrag(195, 600, 200, 800)')
        lands = []
        for _ in range(4):
            s.page.wait_for_timeout(450)
            lands.append(s.ev('() => document.getElementById("landLabel").textContent'))
        s.ev('() => __pp.simulateDrag(195, 600, 197, 640)')
        s.page.wait_for_timeout(300)
        short = set()
        for _ in range(3):
            s.page.wait_for_timeout(400)
            short.add(s.ev('() => document.getElementById("landLabel").textContent'))
        check(len(set(lands)) > 1 and len(short) == 1, f'long shots sway (timing matters), short ones stay put: {lands} / {short}')
        # below the power band, holding still steadies the target; in the band it keeps looping
        s.ev('() => __pp.simulateDrag(195, 600, 197, 720)')   # ~73% of a full pull
        a0 = s.ev('() => __pp.aim'); s.page.wait_for_timeout(1000)
        a1 = s.ev('() => __pp.aim'); s.shot('testbury_04b_settled_aim')
        check(not a0['band'] and a0['power'] > 0.8 and a1['wob'] < a0['wob'] * 0.25,
              f"holding still tightens the target ring ({a0['wob']:.1f} m -> {a1['wob']:.1f} m)")
        s.ev('() => __pp.simulateDrag(195, 600, 197, 760)')   # past the band
        b0 = s.ev('() => __pp.aim'); s.page.wait_for_timeout(1000)
        b1 = s.ev('() => __pp.aim'); s.shot('testbury_04c_power_band')
        lab3 = s.ev('() => document.getElementById("landLabel").textContent')
        check(b0['band'] and b0['carry'] > a0['carry'] * 1.08 and lab3[0] in '✓⚠✕' and '⚡' in lab3,
              f"a full pull enters the power band: more carry ({a0['carry']:.0f} -> {b0['carry']:.0f} m), label {lab3!r}")
        s.page.wait_for_timeout(1400); b2 = s.ev('() => __pp.aim')
        check(b1['wob'] < b0['wob'] * 0.9 and b2['wob'] <= b0['wob'] * 0.2 and b2['band'],
              f"held still, the power band homes in over about two seconds ({b0['wob']:.1f} -> {b1['wob']:.1f} -> {b2['wob']:.1f} m)")
        s.ev('() => __pp.simulateDrag(195, 600, 197, 610)')
        s.page.wait_for_timeout(1000 * 0.6)
        s.ev('() => __pp.releaseDrag()')
        s.page.wait_for_timeout(1000 * 0.5)
        check(s.ev('() => __pp.strokes') == 0 and s.ev('() => __pp.mode') == 'aim', 'dragging back onto the ball cancels')
        s.ev('() => __pp.simulateDrag(195, 600, 200, 800)')
        s.page.wait_for_timeout(1000 * 0.5)
        s.ev('() => __pp.releaseDrag()')
        s.page.wait_for_timeout(1000 * 1.0); s.shot('testbury_05_in_flight')
        s.wait_mode(['aim', 'done', 'wait'], 60000)
        s.page.wait_for_timeout(1000 * 2.5); s.shot('testbury_06_after_drive')
        penalty_flow(s)
        scores, n = play_round(s, 'testbury', shots_at=(2, 5))
        s.shot('testbury_09_scorecard')
        check(n == 9 and len(scores) == 9 and all(isinstance(x, int) for x in scores), f'full round completed: {scores}')
        check(s.ev('() => !!document.getElementById("shareBtn")'), 'scorecard is showing')
        rec = s.ev('() => JSON.parse(localStorage.getItem("pp-recent"))')
        check(rec and rec[0]['pc'] == 'TE1 1ST' and rec[0].get('best') is not None, f'best score saved in pp-recent: {rec[:1]}')
        check(not s.errors, f'no page errors {s.errors[:3]}')
        # reload from cache: network should not be needed
        s.log.clear()
        s.page.goto(BASE + '?pc=TE11ST&test')
        s.wait_mode(['flyover'], 120000)
        h2 = s.ev('() => __pp.course.holes.map(h => [Math.round(h.cup.x), Math.round(h.cup.y)])')
        check(h1 == h2, 'same postcode gives the same course')
        check(not any(l.startswith('overpass') for l in s.log), 'repeat visit loads from the course cache (no Overpass call)')
        check('weather' in s.log, 'live weather is looked up for the course')
        check('elevation' not in s.log, 'elevation comes from the course cache on a repeat visit')
        # the menu toggle turns it off and remembers it
        s.ev('() => document.getElementById("menuBtn").click()')
        s.ev('() => document.getElementById("wxBtn").click()')
        check(s.ev('() => localStorage.getItem("pp-weather")') == '0' and s.ev('() => document.getElementById("windChip").hidden'), 'weather toggle turns it off and is remembered')

    resume_checks(BASE)
    holing_checks(BASE)
    secret_checks(BASE)
    postman_checks(BASE)
    aim_frame_checks(BASE)
    sound_checks(BASE)
    turn_checks(BASE)
    daily_checks(BASE)
    tutorial_checks(BASE)

    print('== Terraces (dense terraced streets) ==')
    with Session(BASE) as s:
        s.page.goto(BASE + '?pc=TE22ND&test')
        s.wait_mode(['flyover'], 120000)
        s.page.wait_for_timeout(1000 * 1)
        s.shot('terraces_01_flyover')
        save_course(s, 'terraces_course_all')
        s.ev('() => __pp.skipIntro()')
        s.wait_mode(['aim']); s.page.wait_for_timeout(1000 * 3.5)
        s.shot('terraces_02_tee')
        s.ev('() => document.getElementById("viewBtn").click()')
        s.page.wait_for_timeout(1000 * 2.5); s.shot('terraces_03_holeview')
        s.ev('() => document.getElementById("viewBtn").click()')
        relief_checks(s)
        house_drop_checks(s)
        scores, n = play_round(s, 'terraces', shots_at=(3,))
        s.shot('terraces_09_scorecard')
        check(n == 9 and len(scores) == 9, f'full round completed: {scores}')
        check(not s.errors, f'no page errors {s.errors[:3]}')

    print('== Menu ==')
    with Session(BASE) as s:
        s.page.goto(BASE)
        s.page.wait_for_timeout(1000 * 1.5)
        s.shot('menu')
        s.page.fill('#pcIn', 'te1 1st'); s.page.click('#pcForm button')
        s.wait_mode(['flyover'], 120000)
        check(True, 'typing a postcode starts a course')
        s.page.goto(BASE + '?pc=ZZ99ZZ&test')
        s.page.wait_for_function('() => document.getElementById("err").textContent.length > 0', timeout=30000)
        err = s.ev('() => document.getElementById("err").textContent')
        check('find' in err.lower() or 'postcode' in err.lower(), f'unknown postcode shows an error ("{err}")')

    print('\nFAILED:' if fails else '\nAll checks passed.')
    for f in fails:
        print(' -', f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
