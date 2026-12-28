import csv
import os
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory='dist', **kw)
    def log_message(self,*args):
        pass

server = ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
Path('browser-checks').mkdir(exist_ok=True)
with sync_playwright() as pl:
    browser=pl.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (1280,390,320):
        page=browser.new_page(viewport={'width':width,'height':850},accept_downloads=True,
                              reduced_motion='reduce' if width<600 else 'no-preference',
                              permissions=['clipboard-write','clipboard-read'])
        page.set_default_timeout(18000)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto('http://127.0.0.1:%s/'%server.server_port)
        page.wait_for_selector('#ready',state='attached')
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
        fits()
        page.screenshot(path=f'browser-checks/{width}.png',full_page=True)
        assert page.locator('#destination option').count()==1284
        assert 'Vega' in page.inner_text('#prompt')
        assert page.inner_text('#returned')=='95'
        assert page.inner_text('#reached')=='375'
        page.locator('#no').press('Enter')
        expect(page.locator('#feedback')).to_contain_text('Correct!')
        assert page.inner_text('#duration')=='50.6 years round trip'
        if width>=600:
            page.click('#replay')
        else:
            assert page.locator('#replay').is_hidden()
        expect(page.locator('#returned')).to_have_text('95')
        assert page.locator('#source').get_attribute('href').endswith('.pdf#page=35')
        assert '#radio=50&target=HIP91262&view=answer' in page.url
        page.click('#tripLinks button')
        expect(page.locator('#tripLinks [role=status]')).to_have_text('Link copied')
        assert page.evaluate('navigator.clipboard.readText()')==page.url
        page.locator('#age').press('ArrowRight')
        expect(page.locator('#feedback')).to_have_text('Reply received')
        assert page.inner_text('#returned')=='99'
        fits()
        page.reload()
        page.wait_for_selector('#ready',state='attached')
        assert '51' in page.inner_text('#ageLabel')
        page.click('#timings summary')
        expect(page.locator('#listCount')).to_contain_text('1–10 of 99')
        page.click('#later')
        expect(page.locator('#listCount')).to_contain_text('11–20 of 99')
        page.click('#earlier')
        page.click('#sorted button:first-child')
        assert page.inner_text('#duration')=='8.5 years round trip'
        page.click('#presets button:first-child')
        assert page.inner_text('#returned')=='0'
        assert page.locator('#sorted button').count()==0
        page.select_option('#stage','send')
        assert '1,284' in page.inner_text('#listCount')
        page.click('#retry')
        page.select_option('#destination','HIP91262')
        page.click('#presets button:nth-child(4)')
        page.click('#yes')
        expect(page.locator('#feedback')).to_contain_text('Missed')
        page.click('#nextStar')
        assert 'Proxima Centauri' in page.inner_text('#prompt')
        page.click('#another')
        assert page.locator('#destination').input_value()!='ProxCen'
        page.select_option('#destination','HIP91262')
        page.click('#logs')
        expect(page.locator('#detail h2')).to_have_text('Vega')
        page.click('.journey a')
        expect(page.locator('#prompt')).to_contain_text('Vega')
        page.evaluate("location.hash='record=ProxCen&band=3'")
        expect(page.locator('#detail h2')).to_have_text('Proxima Centauri')
        assert '24' in page.inner_text('#detail')
        page.evaluate('window.scrollTo(0,0)')
        assert page.locator('#q').bounding_box()['y'] < 360
        assert page.locator('#detail h2').bounding_box()['y'] < 610
        page.click('#reset')
        page.fill('#q','HIP 3092')
        assert '9 groups' in page.inner_text('#detail')
        page.fill('#q','Proxima')
        page.select_option('#filter','1')
        assert 'No matches' in page.inner_text('#detail')
        page.click('#reset')
        page.locator('[data-id="GJ699"]').click()
        assert '3 groups' in page.inner_text('#detail')
        page.locator('.journey input[type=range]').press('ArrowRight')
        assert '2027' in page.inner_text('.journey')
        fits()
        page.reload()
        page.wait_for_selector('#ready',state='attached')
        assert '2027' in page.inner_text('.journey')
        page.locator('[data-id="HIP105932"]').click()
        page.locator('.spectrum button:enabled').first.click()
        assert 'MHz' in page.locator('.readout').first.inner_text()
        page.locator('.allgroups:visible').first.click()
        page.click('#sky')
        assert 'record=' in page.url
        fits()
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
