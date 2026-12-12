"""Exercise Sky Geometry at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
from urllib.parse import urlsplit,parse_qs
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                page.wait_for_function("document.querySelector('#result1').textContent !== '—'")
                page.locator("#zone").fill("UTC")
                page.locator("#zone").press("Tab")
                page.locator("#date").fill("1987-04-10T19:21")
                page.locator("#latitude").fill("38.921389")
                page.locator("#longitude").fill("-77.065556")
                page.locator("#epoch").select_option("ofdate")
                page.locator("#coord1").fill("23:09:16.641")
                page.locator("#coord2").fill("-06:43:11.61")
                page.locator("#calculate-form button[type=submit]").click()
                assert abs(float(page.locator("#result1").inner_text().rstrip("°")) - 15.1249) < 0.01
                assert abs(float(page.locator("#result2").inner_text().rstrip("°")) - 248.0337) < 0.01
                assert page.locator("#chart svg").count() == 1
                assert page.locator("#curve-table tr").count() >= 24
                page.locator("#direction").select_option("reverse")
                page.locator("#calculate-form button[type=submit]").click()
                assert page.locator("#result1").inner_text().startswith("23:09:16.64")
                page.locator("#ra2").fill("23:09:16.641")
                page.locator("#dec2").fill("-06:43:11.61")
                page.locator("#separation-form button").click()
                assert "0.00000°" in page.locator("#separation-result").inner_text()
                page.locator("#csv").fill('name,ra,dec\n"<img src=x>",1,-2\nBad,no,2')
                page.locator("#csv-convert").click()
                assert "1 converted, 1 errors" in page.locator("#csv-status").inner_text()
                assert page.locator("#csv-results tr").count() == 2
                assert page.locator("img").count() == 0
                with page.expect_download() as downloaded:
                    page.locator("#csv-download").click()
                assert downloaded.value.suggested_filename == "skygeometry-targets.csv"
                page.locator("#remember").click()
                assert page.locator("#forget").is_visible()
                page.reload()
                page.wait_for_function("document.querySelector('#result1').textContent !== '—'")
                assert page.locator("#latitude").input_value() == "38.921389"
                assert page.locator("#csv").input_value() == ""
                page.locator("#forget").click()
                assert page.evaluate("localStorage.getItem('coolcode:skygeometry:location')") is None
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                base=f"http://127.0.0.1:{server.server_port}/example-tool/"
                page.set_viewport_size({"width":320,"height":820})
                page.goto(base+"#demo=orion")
                page.wait_for_selector("#demo-note")
                comparison=page.locator('nav.demos a[href="https://coolcode.ca/connections/orion/"]')
                assert comparison.is_visible() and "Langley and Halifax" in comparison.inner_text()
                assert "below the horizon" in page.inner_text("#cursor-value")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.click("#high")
                assert "35.5°" in page.inner_text("#cursor-value")
                link=page.get_attribute("#night","href")
                assert link.startswith("https://coolcode.ca/nightfinder/#")
                params=parse_qs(urlsplit(link).fragment)
                assert params["at"]==["2026-12-21T07:50:00.000Z"]
                assert params["lat"]==["49.105"]
                page.locator("#cursor").press("ArrowLeft")
                assert "00.000Z" in page.get_attribute("#night","href")
                assert "35.5" in page.get_attribute("#cursor","aria-valuetext")
                page.click("#chart",position={"x":150,"y":110})
                assert int(page.input_value("#cursor"))>60
                page.goto(base+"#"+urlsplit(link).fragment)
                page.wait_for_function("document.querySelector('#date').value.startsWith('2026-12-21T00:50')")
                assert "35.5" in page.inner_text("#result1")
                page.locator("#latitude").fill("48.5")
                assert not page.get_attribute("#night","href")
                page.locator("#latitude").press("Tab")
                assert page.get_attribute("#night","href")=="https://coolcode.ca/nightfinder/"
                page.check("#include-site")
                assert "lat=48.5" in page.get_attribute("#night","href")
                page.locator("#second").select_option("0")
                assert "arcminutes" in page.inner_text("#separation-result")
                page.goto(base+"#demo=summer")
                page.wait_for_selector("#high:disabled")
                assert "No sample reaches" in page.inner_text("#dark-summary")
                page.goto(base+"#demo=andromeda")
                page.wait_for_function("document.querySelector('#chart-title').textContent.includes('M31')")
                assert "above the level horizon" in page.inner_text("#events")
                page.locator("#place").select_option("1")
                assert "Rise" in page.inner_text("#events")
                page.goto(base+"#demo=polaris")
                page.wait_for_function("document.querySelector('#chart-title').textContent.includes('Polaris')")
                page.locator("#date").fill("2026-03-08T02:30")
                page.locator("#date").press("Tab")
                assert "does not exist" in page.inner_text("#notice")
                assert page.is_disabled("#download-curve")
                page.set_viewport_size({"width":288,"height":850})
                page.goto(base+"?embed=1#play")
                page.wait_for_selector("#sky-photo")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert page.get_attribute("#sky-photo","href").endswith("?q=M42")
                def plan():
                    return parse_qs(urlsplit(page.get_attribute("#sky-night","href")).fragment)
                assert "10:30" in page.inner_text("#sky-clock")
                assert "GMT-7" in page.inner_text("#sky-clock").replace("−","-")
                before = plan()
                page.select_option("#sky-place","1")
                assert plan()["at"] == before["at"] and plan()["lat"] != before["lat"]
                page.click("#sky-best")
                assert "40.0° up" in page.inner_text("#sky-position")
                page.select_option("#sky-target","Polaris")
                assert page.is_hidden("#sky-photo")
                page.click("#sky-now")
                assert page.input_value("#sky-time")=="72"
                now=plan()["at"]
                page.fill("#sky-time","71")
                assert plan()["at"]<now
                page.select_option("#sky-place",label="Iqaluit, NU")
                page.fill("#sky-day","2026-06-21")
                assert page.is_disabled("#sky-best")
                assert "Sun never" in page.inner_text("#sky-window")
                page.click("#sky-example")
                assert plan()==before
                assert "12:50" in page.inner_text("#sky-window")
                assert "linear-gradient" in page.locator("#sky-time").evaluate("e=>e.style.getPropertyValue('--bands')")
                page.select_option("#sky-target","Polaris")
                page.fill("#sky-time","0")
                page.click("#sky-run")
                page.wait_for_function("Number(document.querySelector('#sky-time').value)>0")
                page.click("#sky-run")
                page.goto(base+"#"+urlsplit(page.get_attribute("#sky-detail","href")).fragment)
                page.wait_for_function("document.querySelector('#chart-title').textContent.includes('Polaris')")
                page.goto(base+"?view=variables")
                page.wait_for_selector("#v-body")
                assert page.is_hidden("#play")
                assert page.locator("#v-first option").count()>0 or page.is_visible("#v-empty")
                # Exercise two known positions even when future campaign lists replace them.
                def fixture(route):
                    stars=[dict(name=n,ra=ra,dec=dec,sections=[],constellation=c,type="VAR",priority=False,
                                bright=1,brightBand="V",faint=3,faintBand="V",period=None)
                           for n,ra,dec,c in [("Pollux",116.328958,28.026183,"Gem"),("alf Ori",88.792939,7.407064,"Ori")]]
                    route.fulfill(json={"stars":stars,"count":2,"checked":"2026-12-11T00:00:00Z"})
                page.route("**/variables.json",fixture)
                page.reload()
                page.wait_for_selector("#v-body")
                page.fill("#v-day","2026-12-11")
                page.uncheck("#v-up")
                page.fill("#v-query","Pollux")
                page.fill("#v-other","Betelgeuse")
                assert page.locator(".v-card").count()==2
                assert "Betelgeuse" in page.inner_text("#v-details")
                assert "Both meet" in page.inner_text("#v-overlap")
                page.fill("#v-time","0")
                assert "Sun" in page.inner_text("#v-clock")
                page.get_by_role("button",name="Best together").click()
                assert page.input_value("#v-time")!="0"
                page.click("#v-classic")
                assert page.is_visible("#play")
                page.click("#v-planner")
                assert page.input_value("#v-query")=="Pollux"
                page.select_option("#v-place","custom")
                page.fill("#v-lat","-33.87")
                page.fill("#v-lon","151.21")
                page.fill("#v-zone","Australia/Sydney")
                page.click("#v-custom button")
                assert "Sydney" in page.inner_text("#v-overview")
                assert "#" not in page.locator(".v-night").first.get_attribute("href")
                page.check("#v-share")
                assert "#lat=-33.87" in page.locator(".v-night").first.get_attribute("href")
                page.click("#v-clear")
                page.select_option("#v-place",label="Iqaluit, NU")
                page.fill("#v-day","2026-06-21")
                assert "never gets" in page.inner_text("#v-empty")
                page.select_option("#v-place","0")
                page.fill("#v-day","2026-12-11")
                page.click("#v-random")
                for width in [320,390,768,1220]:
                    page.set_viewport_size({"width":width,"height":904})
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert not errors, errors
                browser.close()
            print("Browser checks passed: known coordinates, reverse transform, curve, CSV, opt-in storage and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
