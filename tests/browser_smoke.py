"""Visit a project-path build in Chromium with no network dependencies."""
import os
import shutil
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import Error, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, path):
    """Retry only the transient compositor failure seen on headless Chromium."""
    for attempt in range(3):
        try:
            page.screenshot(path=str(path), full_page=attempt < 2, animations="disabled")
            return
        except Error as error:
            if "Page.captureScreenshot" not in str(error) or "Unable to capture screenshot" not in str(error) or attempt == 2:
                raise
            page.wait_for_timeout(250 * (attempt + 1))


def main():
    checks = ROOT/'browser-checks'
    checks.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as root:
        shutil.copytree(ROOT/'dist', Path(root)/'decadebox')
        handler = partial(Quiet, directory=root)
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as http:
            threading.Thread(target=http.serve_forever, daemon=True).start()
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
                url = f'http://127.0.0.1:{http.server_port}/decadebox/'
                for w in (1280, 768, 390, 320):
                    p = browser.new_page(viewport={'width':w,'height':900})
                    p.set_default_timeout(8000)
                    p.route('**/assets/tool-metrics.js', lambda r:r.fulfill(body='',content_type='text/javascript'))
                    errors = []
                    p.on('pageerror',lambda e: errors.append(str(e)))
                    p.goto(url)
                    p.locator('#desk').wait_for()
                    assert p.inner_text('#artist') == 'Bryan Adams'
                    assert p.inner_text('#high') == '24.6 °C'
                    assert p.inner_text('#total') == '$5.59'
                    assert p.inner_text('#timer') == '6 min 40 s'
                    assert p.locator('#date').bounding_box()['y'] < 540
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    capture(p, checks / f'desk-{w}.png')
                    p.select_option('#station','8202250')
                    assert p.inner_text('#high') == '16.0 °C'
                    assert p.inner_text('#precip') == '2.8 mm'
                    p.click('#next')
                    assert p.inner_text('#song') == 'Leave Virginia Alone'
                    assert p.inner_text('#high') == '25.3 °C'
                    assert p.get_attribute('#chartlink','href').endswith('#date=1995-07-08')
                    assert '8202250.1995.7.8' in p.get_attribute('#original','href')
                    p.click('#week button:first-child')
                    assert p.input_value('#date') == '1995-07-05'
                    p.click('#empty')
                    assert p.inner_text('#total') == '$0.00'
                    assert not p.locator('#basketlink').is_visible()
                    p.click('#refill')
                    p.select_option('#product','v735165')
                    p.click('#add')
                    assert 'Over $10' in p.inner_text('#change')
                    assert 'v735165.1' in p.get_attribute('#basketlink','href')
                    p.locator('#receipt button').last.click()
                    assert p.inner_text('#total') == '$5.59'
                    p.select_option('#rate','14400')
                    assert p.inner_text('#timer') == '13 min 20 s'
                    p.fill('#size','0')
                    assert p.is_disabled('#copy')
                    p.fill('#size','90')
                    assert p.inner_text('#timer') == '50 s'
                    p.click('#bookmark')
                    p.reload()
                    p.locator('#desk').wait_for()
                    assert p.input_value('#station') == '8202250'
                    assert p.input_value('#date') == '1995-07-05'
                    assert p.inner_text('#timer') == '50 s'
                    p.click('#reset')
                    p.click('#peak')
                    assert p.input_value('#date') == '1995-06-29'
                    p.fill('#date','1995-01-01')
                    assert p.is_disabled('#prev')
                    assert p.inner_text('#artist') == 'Bon Jovi'
                    assert p.inner_text('#total') == '$5.54'
                    p.fill('#date','1995-12-31')
                    assert p.is_disabled('#next')
                    assert p.inner_text('#artist') == 'Alanis Morissette'
                    p.goto(url+'#date=1995-12-01&station=1108447')
                    p.wait_for_function("document.querySelector('#high').textContent === '—'")
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    p.goto(url+'#date=1996-01-01&station=constructor')
                    p.locator('#warning').wait_for()
                    p.emulate_media(media='print')
                    assert p.locator('#receipt').is_visible() and not p.locator('#controls').is_visible()
                    p.emulate_media(media='screen')
                    p.goto(url+'date-the-tape/')
                    p.locator('#studio').wait_for()
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    p.click('#more')
                    assert p.locator('#matches article').count()==18
                    p.locator('#tabs button').last.click()
                    p.select_option('#month','2')
                    assert p.locator('#matrix .yes').count()==28
                    p.locator('#tabs button').first.click()
                    for j,count in enumerate((6,2,2,1)):
                        p.locator('.clue').nth(j).click()
                        assert p.locator('#matrix .yes,#matrix .last').count()==count
                    with p.expect_download() as csv:
                        p.click('#export')
                    assert '1995-07-23' in csv.value.path().read_text()
                    p.click('#solution a')
                    p.locator('#studio').wait_for()
                    assert p.input_value('#digits')=='072395'
                    assert p.input_value('#station')=='6158350'
                    p.click('#call')
                    p.wait_for_function('document.getElementById("voice").duration > 5')
                    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    with p.expect_download() as wav:
                        p.click('#save')
                    assert wav.value.path().read_bytes()[:4]==b'RIFF'
                    p.fill('#digits','022995')
                    p.click('#call')
                    assert 'real 1995 date' in p.inner_text('#line')
                    p.click('#clear')
                    for d in '070195':
                        p.locator('#wheel button').filter(has_text=d).click()
                    assert p.input_value('#date')=='1995-07-01'
                    p.wait_for_function('document.getElementById("voice").duration > 5')
                    p.click('#hang')
                    assert not p.is_visible('#voice')
                    assert not errors,errors
                    p.close()
                    print('Browser verified at width',w)
                browser.close()
            http.shutdown()


if __name__ == '__main__':
    main()
