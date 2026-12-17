"""Shared Playwright setup: phone viewport, WebGL via SwiftShader, mocked postcodes.io + Overpass."""
import json, os, re
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.path.join(HERE, 'fixtures')
SHOTS = os.environ.get('PP_SHOTS', os.path.join(HERE, 'out'))
os.makedirs(SHOTS, exist_ok=True)

# what the mocked Open-Meteo returns (tests can swap it)
CALM = {'wind_speed_10m': 0, 'wind_direction_10m': 0, 'wind_gusts_10m': 0, 'rain': 0, 'showers': 0, 'snowfall': 0, 'cloud_cover': 10, 'weather_code': 0, 'is_day': 1}
WEATHER = {'now': CALM}
ELEV = {'hill': 14.0, 'tilt': 5.0}

TOWNS = {'TE11ST': 'testbury', 'TE22ND': 'terraces'}


def load(name, kind):
    with open(os.path.join(FIX, f'{name}.{kind}.json')) as f:
        return f.read()


def install_routes(page, log):
    def postcodes(route):
        url = route.request.url
        m = re.search(r'/postcodes/([A-Z0-9]+)', url)
        if m and m.group(1) in TOWNS:
            log.append('postcode ' + m.group(1))
            return route.fulfill(status=200, content_type='application/json', body=load(TOWNS[m.group(1)], 'postcode'), headers={'access-control-allow-origin': '*'})
        return route.fulfill(status=404, content_type='application/json', body='{"status":404}', headers={'access-control-allow-origin': '*'})

    def overpass(route):
        url = route.request.url
        name = 'testbury' if '52.19' in url or '52.20' in url else 'terraces'
        log.append('overpass ' + name)
        return route.fulfill(status=200, content_type='application/json', body=load(name, 'overpass'), headers={'access-control-allow-origin': '*'})

    def weather(route):
        log.append('weather')
        body = json.dumps({'current': WEATHER['now']})
        return route.fulfill(status=200, content_type='application/json', body=body, headers={'access-control-allow-origin': '*'})

    page.route(re.compile(r'https://api\.postcodes\.io/.*'), postcodes)
    def elevation(route):
        # a synthetic landscape: a hill in the north-east, a gentle tilt down to the south-west
        from urllib.parse import urlparse, parse_qs
        import math
        q = parse_qs(urlparse(route.request.url).query)
        lats = [float(v) for v in q['latitude'][0].split(',')]; lons = [float(v) for v in q['longitude'][0].split(',')]
        kx = 111320 * math.cos(lats[0] * math.pi / 180)
        out = []
        for la, lo in zip(lats, lons):
            x, y = (lo - lons[0]) * kx, (lats[0] - la) * 110540
            out.append(round(40 + ELEV['hill'] * math.exp(-((x - 760) ** 2 + (y - 140) ** 2) / 190 ** 2) + ELEV['tilt'] * (x - y) / 1800, 1))
        log.append('elevation')
        return route.fulfill(status=200, content_type='application/json', body=json.dumps({'elevation': out}), headers={'access-control-allow-origin': '*'})

    page.route(re.compile(r'https://api\.open-meteo\.com/v1/elevation.*'), elevation)
    page.route(re.compile(r'https://api\.open-meteo\.com/v1/forecast.*'), weather)
    page.route(re.compile(r'.*/api/interpreter.*'), overpass)


class Session:
    def __init__(self, base):
        self.base = base

    def __enter__(self):
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(executable_path=os.environ.get('PP_CHROME') or None, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'])
        self.ctx = self.browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=float(os.environ.get('PP_DPR', '1')), has_touch=True, is_mobile=True,
                                            user_agent='Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
                                            service_workers='block')
        self.page = self.ctx.new_page()
        self.log, self.errors = [], []
        self.page.on('console', lambda m: self.log.append(f'[{m.type}] {m.text}'))
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        install_routes(self.page, self.log)
        return self

    def __exit__(self, *a):
        self.browser.close(); self.pw.stop()

    def ev(self, js, arg=None):
        return self.page.evaluate(js, arg) if arg is not None else self.page.evaluate(js)

    def wait_mode(self, modes, timeout=120000):
        if isinstance(modes, str):
            modes = [modes]
        self.page.wait_for_function('m => window.__pp && m.includes(window.__pp.mode)', arg=modes, timeout=timeout)

    def shot(self, name):
        p = os.path.join(SHOTS, name + '.png')
        self.page.screenshot(path=p)
        return p
