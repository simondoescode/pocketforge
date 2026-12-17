"""Builds synthetic Overpass + postcodes.io responses for headless tests.

testbury  (TE1 1ST): road grid, rows of houses, a park with a pond, a wood, a river with a bridge,
                     a dense terraced street, flats/school/church with flat or tall roofs, street trees.
terraces  (TE2 2ND): a dense grid of terraced streets with only small pocket parks.
"""
import json, math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'fixtures')
SIZE = 900


class Town:
    def __init__(self, lat0, lon0):
        self.lat0, self.lon0 = lat0, lon0
        self.kx = 111320 * math.cos(lat0 * math.pi / 180)
        self.ky = 110540
        self.els = []
        self.nid = 1

    def ll(self, x, y):
        return {'lat': round(self.lat0 - (y - SIZE / 2) / self.ky, 7), 'lon': round(self.lon0 + (x - SIZE / 2) / self.kx, 7)}

    def way(self, pts, tags, close=False):
        if close and pts[0] != pts[-1]:
            pts = pts + [pts[0]]
        self.nid += 1
        self.els.append({'type': 'way', 'id': self.nid, 'tags': tags, 'geometry': [self.ll(x, y) for x, y in pts]})

    def rect(self, x0, y0, x1, y1, tags, ang=0.0):
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        c, s = math.cos(ang), math.sin(ang)
        pts = []
        for x, y in [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]:
            dx, dy = x - cx, y - cy
            pts.append((cx + dx * c - dy * s, cy + dx * s + dy * c))
        self.way(pts, tags, close=True)

    def tree(self, x, y):
        self.nid += 1
        self.els.append({'type': 'node', 'id': self.nid, 'tags': {'natural': 'tree'}, **self.ll(x, y)})

    def node(self, x, y, tags):
        self.nid += 1
        self.els.append({'type': 'node', 'id': self.nid, 'tags': tags, **self.ll(x, y)})

    def road(self, pts, name, hw='residential', **extra):
        tags = {'highway': hw}
        if name:
            tags['name'] = name
        tags.update(extra)
        self.way(pts, tags)

    def overpass(self):
        return {'version': 0.6, 'generator': 'fixture', 'elements': self.els}


def house_row(t, x0, x1, y_front, side, rnd, depth=10, width=(7, 9), gap=(1.5, 4), kind='house', terrace=False, outriggers=0.0):
    """Houses along a street running in x, fronts at y_front, extending away by `side` (+1 south / -1 north).
    `outriggers`: share of terraced houses with a narrower back extension (an L-shaped footprint), mirrored in pairs like real terraces."""
    x, n = x0, 0
    while x < x1 - 6:
        w = rnd.uniform(*width)
        if x + w > x1:
            break
        y_a, y_b = y_front, y_front + side * depth
        tags = {'building': kind}
        if rnd.random() < 0.15 and not terrace:
            tags['building:levels'] = '1'
        if outriggers and rnd.random() < outriggers:
            ow, od = w * 0.55, rnd.uniform(3, 5.5)
            y_c = y_b + side * od
            if n % 2 == 0:   # outrigger on the left half
                pts = [(x, y_a), (x + w, y_a), (x + w, y_b), (x + ow, y_b), (x + ow, y_c), (x, y_c)]
            else:
                pts = [(x, y_a), (x + w, y_a), (x + w, y_c), (x + w - ow, y_c), (x + w - ow, y_b), (x, y_b)]
            t.way(pts, tags, close=True)
        else:
            t.rect(x, min(y_a, y_b), x + w, max(y_a, y_b), tags)
        n += 1
        x += w + (0 if terrace else rnd.uniform(*gap))


def house_col(t, y0, y1, x_front, side, rnd, depth=10, width=(7, 9), gap=(1.5, 4)):
    y = y0
    while y < y1 - 6:
        w = rnd.uniform(*width)
        if y + w > y1:
            break
        t.rect(min(x_front, x_front + side * depth), y, max(x_front, x_front + side * depth), y + w, {'building': 'house'})
        y += w + rnd.uniform(*gap)


def testbury():
    rnd = random.Random(7)
    t = Town(52.20, -1.50)
    H = [100, 250, 400, 550, 700, 850]
    V = [80, 230, 380, 530, 680, 830]
    hn = ['Albert Road', 'Victoria Street', 'Station Road', 'Mill Road', 'Church Lane', 'Elm Grove']
    vn = ['Park Avenue', 'High Street', "Queen's Road", 'King Street', 'Oak Avenue', 'Grove Terrace']
    river_x = lambda y: 305 + 18 * math.sin(y / 140)
    park = (395, 262, 668, 538)
    wood = (694, 562, 892, 846)
    # horizontal roads, broken by the river (except bridges) and the park
    for i, y in enumerate(H):
        segs = [(0, SIZE)]
        if y not in (100, 550):
            rx = river_x(y)
            segs = [(0, rx - 14), (rx + 14, SIZE)]
        for a, b in segs:
            pts = [(a, y), (b, y)]
            if park[1] < y < park[3]:
                # stop at the park edges
                parts = [(a, min(b, park[0])), (max(a, park[2]), b)]
                for pa, pb in parts:
                    if pb - pa > 5:
                        t.road([(pa, y), (pb, y)], hn[i])
                continue
            if wood[1] < y < wood[3]:
                pb = min(b, wood[0])
                if pb - a > 5:
                    t.road([(a, y), (pb, y)], hn[i])
                continue
            t.road(pts, hn[i], 'secondary' if y == 550 else 'residential')
    # bridges over the river on y=100 and y=550
    for y in (100, 550):
        rx = river_x(y)
        t.road([(rx - 16, y), (rx + 16, y)], hn[H.index(y)], 'secondary' if y == 550 else 'residential', bridge='yes', layer='1')
    for i, x in enumerate(V):
        if abs(x - 305) < 30:
            continue
        pts_segments = [(0, SIZE)]
        if park[0] < x < park[2]:
            pts_segments = [(0, park[1]), (park[3], SIZE)]
        if wood[0] < x < wood[2]:
            pts_segments = [(0, wood[1]), (wood[3], SIZE)]
        for a, b in pts_segments:
            t.road([(x, a), (x, b)], vn[i], 'primary' if x == 530 else 'residential')
    # river
    t.way([(river_x(y), y) for y in range(-10, SIZE + 20, 20)], {'waterway': 'river', 'name': 'River Test'})
    # park with a pond and a sand patch, footpaths
    t.rect(*park, {'leisure': 'park', 'name': 'Victoria Park'})
    pond = [(520 + 38 * math.cos(a / 16 * 2 * math.pi), 410 + 22 * math.sin(a / 16 * 2 * math.pi)) for a in range(16)]
    t.way(pond, {'natural': 'water'}, close=True)
    t.rect(440, 300, 462, 314, {'natural': 'sand'})
    t.road([(395, 300), (520, 360), (668, 300)], None, 'footway')
    # wood
    t.way([(wood[0], wood[1]), (wood[2], wood[1] + 10), (wood[2], wood[3]), (wood[0] + 20, wood[3]), (wood[0], wood[1] + 120)], {'natural': 'wood'}, close=True)
    # houses on every street outside park/wood/river corridors
    for y in H:
        for side in (-1, 1):
            front = y + side * 9
            xs = [(0, SIZE)]
            for (a, b) in [(river_x(y) - 22, river_x(y) + 22), (park[0] - 4, park[2] + 4) if park[1] - 20 < front < park[3] + 20 else (0, 0),
                           (wood[0] - 4, wood[2] + 4) if wood[1] - 20 < front < wood[3] + 20 else (0, 0)] + [(v - 12, v + 12) for v in V]:
                nxt = []
                for (p, q) in xs:
                    if b <= p or a >= q:
                        nxt.append((p, q))
                    else:
                        if a > p: nxt.append((p, a))
                        if b < q: nxt.append((b, q))
                xs = nxt
            for (p, q) in xs:
                # the dense terraced block is handled separately
                if 80 < p < 230 and 690 < front < 860:
                    continue
                if q - p > 12:
                    house_row(t, p + 2, q - 2, front, side, rnd)
    # dense terraced street: Terrace Row inside the block x 80..230, y 700..850
    t.road([(80, 775), (230, 775)], 'Terrace Row', 'residential')
    for front, side in [(709, 1), (766, -1), (784, 1), (841, -1)]:
        house_row(t, 92, 220, front, side, rnd, depth=9, width=(4.6, 5.6), terrace=True, kind='terrace')
    # bigger buildings: school (flat), flats (flat, 4 levels), church (gabled, tall), a supermarket
    t.rect(560, 590, 620, 630, {'building': 'school', 'name': 'Testbury Primary'})
    t.rect(250 + 90, 120, 250 + 120, 160, {'building': 'apartments', 'building:levels': '4'})
    t.rect(700, 410, 760, 440, {'building': 'supermarket'})
    t.rect(140, 410, 156, 440, {'building': 'church', 'height': '14', 'roof:shape': 'gabled'})
    t.rect(600, 140, 614, 152, {'building': 'garage'})
    # obstacles: a hedge along the park's north edge, a churchyard wall, garden fences, and a railway along the south edge
    t.way([(402, 264), (660, 264)], {'barrier': 'hedge'})
    t.way([(132, 404), (164, 404), (164, 446), (132, 446), (132, 404)], {'barrier': 'wall'})
    for y in (70, 130, 220, 280, 520, 580, 670, 730):
        for x0 in (90, 240, 540, 690):
            t.way([(x0 + 4, y), (x0 + 132, y)], {'barrier': 'fence'})
    t.way([(-10, 886), (910, 886)], {'railway': 'rail', 'name': 'Testbury Branch Line'})
    # landmarks and street furniture (the points the landmark query returns)
    t.rect(236, 590, 252, 612, {'building': 'pub'})
    t.node(244, 600, {'amenity': 'pub', 'name': 'The Red Lion'})
    t.node(148, 425, {'amenity': 'place_of_worship', 'religion': 'christian', 'name': "St Mary's Church"})
    t.node(590, 610, {'amenity': 'school', 'name': 'Testbury Primary'})
    t.node(730, 425, {'shop': 'supermarket', 'name': 'Testco'})
    for i, (nm, kind) in enumerate([('Crust & Co', 'bakery'), ('Page Turners', 'books'), ('Testbury Hardware', 'hardware'), ('Bloom', 'florist')]):
        t.node(250 + i * 30, 414, {'shop': kind, 'name': nm})
    t.node(640, 414, {'amenity': 'cafe', 'name': 'The Daily Grind'})
    t.node(450, 876, {'railway': 'station', 'name': 'Testbury'})
    t.node(500, 296, {'historic': 'memorial', 'name': 'War Memorial'})
    for x, y in [(236, 330), (536, 700), (380, 256)]:
        t.node(x, y, {'amenity': 'post_box'})
    for x, y, sh in [(300, 556, 'yes'), (536, 180, 'no'), (680, 556, 'yes')]:
        t.node(x, y, {'highway': 'bus_stop', 'shelter': sh})
    t.node(230, 480, {'highway': 'crossing', 'crossing': 'uncontrolled', 'crossing_ref': 'zebra'})
    # street trees on Park Avenue and High Street
    for y in range(120, 860, 24):
        t.tree(80 + 6, y + 4)
        t.tree(230 - 6, y + 10)
    # a mix of mapped roof shapes and materials on some of the houses (tags only: the footprints don't move)
    shapes = ['pyramidal', 'skillion', 'gambrel', 'mansard', 'half-hipped', 'hipped', 'gabled']
    houses = [e for e in t.els if e['type'] == 'way' and e['tags'].get('building') == 'house']
    for i, e in enumerate(houses[::9]):
        e['tags']['roof:shape'] = shapes[i % len(shapes)]
        if i % 11 == 4:
            e['tags']['roof:material'] = 'thatch'
    return t


def terraces():
    rnd = random.Random(11)
    t = Town(53.48, -2.24)
    names = ['Coronation Street', 'Rosamund Street', 'Mawdsley Street', 'Viaduct Street', 'Gas Street', 'Dale Street', 'Mill Lane', 'Back Lane']
    ys = list(range(60, 860, 50))
    for i, y in enumerate(ys):
        t.road([(0, y), (SIZE, y)], names[i % len(names)] if i % 2 == 0 else None, 'residential' if i % 2 == 0 else 'service')
    for x in range(120, 900, 180):
        t.road([(x, 0), (x, SIZE)], 'Cross Street' if x < 400 else 'Long Lane', 'tertiary')
    for i, y in enumerate(ys[:-1]):
        if i % 2:
            continue
        for x0 in range(120, 900, 180):
            for front, side in [(y + 6, 1), (y + 44, -1)]:
                house_row(t, x0 - 170 + 8, x0 - 8, front, side, rnd, depth=9, width=(4.5, 5.5), terrace=True, kind='terrace', outriggers=0.7)
    # two pocket parks and a recreation ground
    t.rect(310, 360, 400, 440, {'leisure': 'park'})
    t.rect(600, 610, 700, 700, {'leisure': 'pitch'})
    t.rect(130, 160, 230, 210, {'landuse': 'grass'})
    return t


def postcode(pc, lat, lon, ward):
    return {'status': 200, 'result': {'postcode': pc, 'latitude': lat, 'longitude': lon, 'admin_ward': ward, 'admin_district': ward}}


def build():
    os.makedirs(OUT, exist_ok=True)
    for name, town, pc, ward in [('testbury', testbury(), 'TE1 1ST', 'Testbury'), ('terraces', terraces(), 'TE2 2ND', 'Weatherfield')]:
        with open(os.path.join(OUT, name + '.overpass.json'), 'w') as f:
            json.dump(town.overpass(), f)
        with open(os.path.join(OUT, name + '.postcode.json'), 'w') as f:
            json.dump(postcode(pc, town.lat0, town.lon0, ward), f)
        print(name, len(town.els), 'elements')


# runs on import too, so test/run_tests.py can build missing fixtures
build()
