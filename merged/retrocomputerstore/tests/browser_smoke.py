"""Exercise the published interface at phone and desktop sizes."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
def cold_start(page, url):
    """An immediate guess before the app arrives must still count."""
    page.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})")
    requested, delayed = [], []
    page.on('request', lambda request: requested.append(request.url))
    page.route("**/app.mjs*", lambda route: delayed.append(route))
    page.goto(url+'#dilemma=1983&view=play',wait_until='commit')
    page.locator('#dilemma-picks button').first.click()
    assert not page.locator('#work').is_visible()
    assert page.locator('#dilemma').get_attribute("data-pick") == "0"
    assert delayed
    for route in delayed:
        route.continue_()
    page.locator('#work').wait_for()
    assert 'Correct' in page.inner_text('#dilemma-guess')
    assert '$1 more' in page.inner_text('#dilemma-result')
    assert not [u for u in requested if u.startswith(url+'data/') and u.endswith('.json')]

def exercise(page,url):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true})")
    play = '#dilemma=1983&view=play'
    answer = '#dilemma=1983&view=answer'
    page.goto(url+play,wait_until='domcontentloaded',timeout=90000)
    picks = page.locator('#dilemma-picks button')
    picks.first.wait_for()
    def fits(selector):
        box = page.locator(selector).bounding_box()
        assert 0 <= box['y'] and box['y'] + box['height'] <= page.viewport_size['height'], box
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    fits('#dilemma-picks')
    assert picks.count() == 3
    for i in [1, 2, 0]:
        picks.nth(i).click()
        assert page.url.endswith(answer)
        assert '$1 more' in page.inner_text('#dilemma-result')
        assert page.inner_text('#drive-total') == '$2,999 total'
        assert page.inner_text('#colour-total') == '$2,998 total'
        assert page.inner_text('#dilemma-guess').startswith('Correct' if i == 0 else 'You picked')
        fits('.ad')
        assert page.locator('#scan').get_attribute('href').endswith('Pilot19830518.pdf#page=41')
        if i:
            page.click('#dilemma-retry')
            assert page.url.endswith(play)
    page.select_option('#colour-choice','coco32')
    assert 'computer cost $149 more' in page.inner_text('#dilemma-result')
    assert page.url.endswith(answer+'&with=coco32')
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.locator('#colour-total').wait_for()
    assert '$3,148' in page.inner_text('#colour-total')
    page.click('#see-colour')
    assert '32K Extended' in page.inner_text('#feature')
    page.click('#proof summary')
    page.locator('#models button').first.click()
    assert 'one drive' in page.inner_text('#feature')
    page.goto(url,wait_until='domcontentloaded',timeout=90000)
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.locator('#dilemma-picks').wait_for()
    page.locator('#work').wait_for(timeout=45000)
    assert page.title() and page.locator('link[rel=canonical]').count()==1
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert 'Commodore 64' in page.inner_text('#feature')
    page.fill('#find','5150')
    assert page.locator('#feature a[href*="pcpressibm5150.pdf"]').count()==1
    assert 'Internet Archive' in page.inner_text('#feature')
    page.fill('#find','C64')
    assert page.inner_text('#count') == '1 machine'
    assert 'Commodore 64' in page.inner_text('#feature')
    page.fill('#find','Commodore 64')
    page.click('#feature button')
    assert '1,985.04' in page.inner_text('#bill')
    page.fill('#budget','100')
    assert 'over budget' in page.inner_text('#bill')
    page.select_option('#market','CAD')
    page.click('#canada')
    assert '149' in page.inner_text('#feature')
    page.click('#compare')
    assert page.locator('#shelf button').count()==2
    assert '1,099' in page.inner_text('#feature')
    page.locator('#shelf button').last.click()
    assert '399' in page.inner_text('#feature')
    page.fill('#find','mini')
    assert '629' in page.inner_text('#feature')
    page.click('#feature button')
    assert 'CAD' in page.inner_text('#bill')
    page.fill('#find','nonexistent product')
    assert 'No matching' in page.inner_text('#feature')
    page.fill('#find','mini')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    before=page.inner_text("#feature")
    page.click('#share')
    assert '#' in page.url
    page.reload(wait_until='domcontentloaded',timeout=90000)
    page.locator('#work').wait_for(timeout=45000)
    assert page.inner_text("#feature")==before
    assert page.locator('#dilemma').is_hidden()
    page.click('#launch-dilemma')
    assert page.url.endswith(play)
    page.click('#see-drive')
    assert '$1 more' in page.inner_text('#dilemma-result')
    page.click('#see-drive')
    assert 'two drives' in page.inner_text('#feature')
    assert not errors,errors
if __name__=='__main__':
    live=os.environ.get('LIVE_URL')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/'dist')))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        proxy={'server':os.environ['HTTPS_PROXY']} if live and 'HTTPS_PROXY' in os.environ else None
        browser=p.chromium.launch(proxy=proxy,executable_path=os.getenv('CHROMIUM_PATH'))
        if not live:
            page=browser.new_page(viewport=dict(width=320,height=568))
            cold_start(page, f'http://127.0.0.1:{server.server_port}/')
            page.close()
        for width,height in [(1280,880),(320,568),(390,844)]:
            page=browser.new_page(viewport=dict(width=width,height=height),ignore_https_errors=bool(live and proxy))
            exercise(page,live or f'http://127.0.0.1:{server.server_port}/')
            print('Passed',width,flush=True)
            page.close()
        browser.close()
    server.shutdown()
