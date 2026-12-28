"""Exercise Sky Geometry at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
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
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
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
                # Previously shared planner links must open the regular local tool.
                requests = []
                page.on("request", lambda request: requests.append(request.url))
                page.goto(base)
                page.wait_for_selector("#sky-place")
                assert page.locator("#sky-place").bounding_box()["y"] < 410
                assert page.locator("#sky-position").bounding_box()["y"] < 620
                page.goto(base + "?view=variables")
                page.wait_for_selector("#sky-place")
                assert page.locator("#v-planner, #variable-stars").count() == 0
                assert not any("variables." in u or "aavso.org" in u for u in requests)
                page.goto(base+"#demo=orion")
                page.wait_for_selector("#demo-note")
                assert page.locator("#cursor-value").bounding_box()["y"] < 400
                comparison=page.locator('nav.demos a[href="https://coolcode.ca/connections/orion/"]')
                assert comparison.is_visible() and "Langley and Halifax" in comparison.inner_text()
                assert "below the level horizon" in page.inner_text("#cursor-value")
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
                for width in (1280,360):
                    page.set_viewport_size({"width":width,"height":920})
                    page.goto(base+"#lightyears")
                    page.wait_for_selector("#ly-map")
                    page.fill("#ly-year","1985")
                    page.wait_for_function("document.querySelector('#ly-summary').textContent.includes('1985')")
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.locator("#lightyears").screenshot(path=screenshots / f"light{width}.png")
                    page.fill("#ly-search","Proxima Centauri")
                    page.click("#ly-found button")
                    assert "4.23" in page.locator("#ly-pick option:checked").text_content()
                    assert "below the horizon" in page.inner_text("#ly-observe")
                    page.fill("#ly-sent","2000-01-01")
                    assert "2008" in page.inner_text("#ly-back")
                    page.click("#ly-now")
                    assert page.input_value("#ly-sent") != "2000-01-01"
                    page.click("#ly-event")
                    assert page.input_value("#ly-sent") == page.input_value("#ly-year")+"-01-01"
                    page.fill("#ly-search","Vega")
                    page.click("#ly-found button")
                    assert "7.6787 pc" in page.inner_text("#ly-radio-note")
                    assert "7.75 pc" in page.inner_text("#ly-radio-note")
                    current_year = page.evaluate("new Date().getUTCFullYear()")
                    page.fill("#ly-sent",f"{current_year-50}-01-01")
                    page.click("#ly-play")
                    page.wait_for_selector('#yes')
                    assert page.url == base + "starlisten/#radio=50&target=HIP91262&view=play", page.url
                    assert page.locator('body').get_attribute('data-tool-id') == 'starlisten'
                    page.click("#no")
                    assert "50.6 years round trip" in page.inner_text("#duration")
                    page.click("#skyStar")
                    page.wait_for_selector("#ly-map")
                    assert "Vega" in page.locator("#ly-pick option:checked").text_content()
                    assert page.input_value("#ly-sent")==f"{current_year-50}-01-01"
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.click("#ly-follow")
                    page.wait_for_function("document.querySelector('#sky-target').value.startsWith('Vega')")
                    assert "Vega" in page.text_content("#sky-position")
                    assert "HYG" in page.get_attribute("#sky-detail","href")
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.click("#light-view")
                    page.wait_for_selector("#ly-map")
                    page.select_option("#ly-filter","radio")
                    assert page.get_attribute("#ly-log","href").startswith("./starlisten/#record=")
                    page.fill("#ly-search","Sirius")
                    page.click("#ly-found button")
                    assert "no distance" in page.inner_text("#ly-radio-note")
                    assert page.get_attribute("#ly-log","href") == "./starlisten/#record=HIP32349"
                    page.click("#ly-log")
                    page.wait_for_selector("#observatory")
                    assert page.url.startswith(base+"starlisten/#record=HIP32349")
                    page.goto(base+"#lightyears")
                    page.wait_for_selector("#ly-map")
                    page.click("#normal-view")
                    page.wait_for_selector("#sky-disc")
                assert not any("variables." in u or "aavso.org" in u for u in requests)
                # A local file can only affect its own observer.
                page.goto(base+"#demo=orion")
                page.wait_for_selector("#demo-note")
                assert page.locator("#cursor-value").bounding_box()["y"] < 400
                data=dict(format="sunledger-skyline-v1", model="PVGIS", latitude=51.1784,
                    longitude=-115.5708, timeZone="America/Edmonton",
                    bearings="degrees-clockwise-from-true-north", heights="degrees-above-horizontal",
                    samples=[[i*7.5,10+i%6] for i in range(48)])
                def upload(profile):
                    page.set_input_files("#skyline-file", {"name":"skyline.json",
                        "mimeType":"application/json","buffer":json.dumps(profile).encode()})
                upload(data)
                page.wait_for_selector("#use-site")
                assert page.locator("#ridge-line").count()==0
                page.click("#use-site")
                page.wait_for_selector("#ridge-line")
                assert "PVGIS" in page.inner_text("#terrain-info")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.fill("#longitude","-115.57081")
                assert page.locator("#ridge-line").count()==0
                page.press("#longitude","Tab")
                assert page.is_visible("#use-site")
                upload(dict(data,bearings="magnetic"))
                page.wait_for_function("document.querySelector('#terrain-info').textContent.includes('true north')")
                assert page.is_hidden("#use-site")
                assert not errors, errors
                browser.close()
            print("Browser checks passed: known coordinates, reverse transform, curve, CSV, opt-in storage and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
