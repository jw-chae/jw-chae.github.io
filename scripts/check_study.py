"""Check a served Study static export. Run with uv run --with playwright python scripts/check_study.py.

Set STUDY_URL for another origin and STUDY_CHROME for a Chromium executable.
Otherwise install Chromium with playwright install chromium.
"""
import asyncio
import json
import os
import re
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = os.environ.get("STUDY_URL", "http://127.0.0.1:4733").rstrip("/")
OLD = re.compile(r"고양|수염|홍채|쿠키|샴고|파란 눈|개복 수술|cat-head|cat-pixel|\bkitten\b", re.I)
# The Transformer chapter keeps the owner's own translation example ("I love cats" → "나는 고양이를 사랑한다"),
# so the old-scene check does not apply to it.
OLD_EXEMPT = {"transformer"}

CANVAS_PROBE = """
window.studyOldLabels = new Set();
const oldText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function(text,...args) {
  if (/고양|홍채|수염|샴고|파란 눈|쿠키|개복 수술|kitten/i.test(text))
    window.studyOldLabels.add((this.canvas.closest('section')?.id || '')+' '+text);
  return oldText.call(this,text,...args);
};
"""

async def test():
    files = sorted((ROOT / "components/study/gukbap").glob("*.json"))
    assert len(files) == 33
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get("STUDY_CHROME") or None)
        ctx = await browser.new_context(viewport={"width": 375, "height": 820}, reduced_motion="reduce")
        await ctx.add_init_script(CANVAS_PROBE)
        slots = asyncio.Semaphore(3)

        async def chapter(file):
            async with slots:
                lesson = json.loads(file.read_text(encoding="utf-8"))
                page = await ctx.new_page()
                errors, images = [], []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("request", lambda r: images.append(r.url) if r.resource_type == "image" else None)
                response = await page.goto(f"{URL}/study/{file.stem}/", wait_until="load")
                assert response and response.ok, file.stem
                # Wait for hydration through an observable state change.
                pair = page.locator(".meal-cases").first
                await pair.locator("button").nth(1).click()
                await pair.locator("button[aria-pressed=true]").nth(0).wait_for()
                await page.wait_for_function("document.querySelector('.meal-cases button:nth-child(2)').ariaPressed === 'true'")
                await pair.locator("button").first.click()
                for sid, section in lesson["sections"].items():
                    block = page.locator(f"section#{sid} .meal-cases")
                    for i, case in enumerate(section["comparison"]["cases"]):
                        await block.locator("button").nth(i).evaluate("b=>b.click()")
                        await page.wait_for_function(
                            "([id,expected])=>document.getElementById(id).querySelector('.meal-equation').textContent === expected",
                            arg=[sid, case["calculation"]])
                for canvas in await page.locator(".st-essay-fig canvas").all():
                    await canvas.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
                    await page.wait_for_timeout(90)
                stale = await page.evaluate("Array.from(window.studyOldLabels)")
                text = await page.locator("main").inner_text()
                if file.stem not in OLD_EXEMPT:
                    assert not (OLD.search(text) or stale or any(OLD.search(i) for i in images)), (file.stem, OLD.findall(text), stale, [i for i in images if OLD.search(i)])
                assert not errors, (file.stem, errors)
                assert not await page.locator(".katex-error, .st-essay-fig:empty").count(), file.stem
                assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), file.stem
                assert await page.evaluate("Array.from(document.querySelectorAll('.st-toc a')).every(a=>document.getElementById(a.hash.slice(1)))"), file.stem
                assert await page.evaluate("document.querySelectorAll('[id]').length === new Set(Array.from(document.querySelectorAll('[id]'),e=>e.id)).size"), file.stem
                await page.close()
                return len(lesson["sections"])

        counts = await asyncio.gather(*(chapter(f) for f in files))
        desk = await browser.new_page(viewport={"width": 1280, "height": 880}, reduced_motion="reduce")
        async def go(slug, anchor):
            await desk.goto(f"{URL}/study/{slug}/#{anchor}", wait_until="load")
            return desk.locator(f"section#{anchor}")

        kv = await go("tokens", "kv")
        cache = kv.locator(".order-cache")
        assert "2.762" in await cache.locator("output").inner_text()
        await cache.get_by_role("button", name="‘주세요’ 붙이기").click()
        assert "0.19" in await cache.locator("output").inner_text()
        assert await cache.locator(".meal-ticket.kept").count() == 2
        assert "−2" in (await cache.locator("tbody tr").nth(1).inner_text()).replace("-", "−")
        await cache.get_by_role("checkbox").uncheck()
        assert "0.19" in await cache.locator("output").inner_text()
        assert await cache.locator(".meal-ticket.kept").count() == 0

        expected = await desk.evaluate("""async () => {
          const i=new Image();i.src='/study/gukbap-table.webp';await i.decode();
          const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');
          ctx.drawImage(i,0,0);const read=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
          return [read(180,68),read(79,194),read(80,194),read(79,195)];
        }""")
        rgb = (await go("linalg","table")).locator(".meal-photo")
        await rgb.locator(".meal-read strong").wait_for()
        assert (await rgb.locator("meter").evaluate_all("ms=>ms.map(m=>m.value)")) == expected[0]
        await rgb.locator(".meal-board").press("ArrowRight")
        assert "(181, 68)" in await rgb.locator(".meal-small").inner_text()
        edge = (await go("cnn","cell")).locator(".meal-photo")
        await edge.locator(".meal-read strong").wait_for()
        def gray(pixel):
            return int(sum(a*b for a,b in zip(pixel,[.299,.587,.114]))+.5)
        for label,neighbor in [("가로",2),("세로",3)]:
            await edge.get_by_role("button",name=label,exact=True).click()
            assert (await edge.locator(".meal-read strong").inner_text()).endswith("= "+str(gray(expected[neighbor])-gray(expected[1])))
        patch = (await go("vit","patch")).locator(".meal-photo")
        for size in [8,16,32,64]:
            await patch.get_by_role("button",name=f"{size}px").click()
            n=256//size
            assert f"{n} × {n} = {n*n}" in await patch.locator(".meal-read strong").inner_text()
        # The adjustment is now taught by the restored DoFig canvas; check the section states both adjusted rates.
        do = await (await go("causal","do")).inner_text()
        assert "45" in do and "55" in do
        prob = (await go("probability","bayes")).locator(".st-lab")
        assert "30.8%" in await prob.locator("output").inner_text()
        await prob.locator("input").press("Home")
        assert "100.0%" in await prob.locator("output").inner_text()
        # Verify that all eight research links have actual destination anchors.
        src=await go("anomaly","tokens")
        hrefs=await desk.locator("section.st-essay a[href^='/anomaly/#']").evaluate_all("xs=>xs.map(x=>x.hash.slice(1))")
        assert len(hrefs)==8 and await src.count()
        await desk.goto(URL+"/anomaly/")
        for target in hrefs:
            assert await desk.locator(f'[id="{target}"]').count()==1, target
        await browser.close()
        print(f"{len(counts)} chapters, {sum(counts)} two-condition examples. KV, RGB, CNN, ViT, Bayes, causal adjustment and research links passed.")

if __name__ == "__main__":
    asyncio.run(test())
