"""Hero figure for /articles/natural-looking-filler/ (TH + EN), 1600x900 jpg + webp.

python3 tools/make_natural_filler_fig.py
"""
import io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
F = ROOT / "assets/fonts"
import re
LOGO = re.sub(r'fill="(?!none)[^"]*"', 'fill="#1E3470"', (ROOT / "assets/vinfinity-logo-h.svg").read_text())
T = {
 "th": dict(eb="NATURAL-LOOKING FILLER", title="ฟิลเลอร์<br>งานละมุน<br><span>ต่างกันตรงไหน</span>",
   sub="หน้าดูสดชื่นขึ้น แต่คนรอบตัวดูไม่ออกว่าเติมตรงไหน", a="ดูเหมือนทำมา", b="งานละมุน",
   A=["ไล่เติมตามร่องทีละจุด", "เติมซ้ำโดยไม่ดูเจลเดิม", "วางตื้นหรือผิดชั้น", "ดูหน้าตอนนิ่งอย่างเดียว"],
   B=["รองรับโครงหน้าก่อน", "ประเมินของเดิมทุกครั้ง", "วางให้ถูกชั้น ใช้เท่าที่จำเป็น", "ดูตอนยิ้ม พูด และนัดดูผล"],
   ref="อ้างอิง: Peng 2025 (CCID) · Kapoor 2025 · Rohrich 2026 (PRS GO) · Master 2024 (PRS GO)", by="นพ.เดโชวัต พรมดา", out="natural-looking-filler-principles"),
 "en": dict(eb="NATURAL-LOOKING FILLER", title="Natural-looking<br>filler<br><span>what is different</span>",
   sub="You look fresher, but nobody can tell where filler went", a="Looks “done”", b="Looks natural",
   A=["Chasing each line", "Topping up without checking old gel", "Too shallow or wrong layer", "Judged only at rest"],
   B=["Support the framework first", "Assess existing filler every time", "Right layer, only what is needed", "Check smiling, talking; review"],
   ref="References: Peng 2025 (CCID) · Kapoor 2025 · Rohrich 2026 (PRS GO) · Master 2024 (PRS GO)", by="Dechowat Promda, M.D.", out="en/natural-looking-filler-principles"),
}
def html(t):
    fonts = "".join(f"@font-face{{font-family:K;font-weight:{w};src:url(file://{F}/kanit-thai-{w}-normal.woff2)}}" for w in (300, 400, 500, 600))
    fonts += "".join(f"@font-face{{font-family:M;font-weight:{w};src:url(file://{F}/montserrat-latin-{w}-normal.woff2)}}" for w in (400, 500, 600))
    col = lambda head, items, good: f'''<div class="col {'good' if good else ''}"><div class="hd">{'✓' if good else '✕'} {head}</div>''' + "".join(f'<div class="it"><i>{"✓" if good else "✕"}</i>{x}</div>' for x in items) + "</div>"
    return f'''<!doctype html><meta charset=utf-8><style>{fonts}*{{margin:0;padding:0;box-sizing:border-box}}
#s{{width:1600px;height:900px;background:#EEF2F8;position:relative;font-family:K,M;color:#1E3470}}
.eb{{position:absolute;left:84px;top:84px;font:600 21px M,K;letter-spacing:7px;color:#2B4A8F}}
h1{{position:absolute;left:84px;top:130px;width:600px;font:600 72px/1.12 K,M;color:#1E3470}}h1 span{{color:#3A5496;font-size:58px}}
.sub{{position:absolute;left:84px;top:450px;width:560px;font:400 26px/1.5 K,M;color:#4A5571}}
.cols{{position:absolute;left:720px;top:60px;right:70px;bottom:118px;display:flex;gap:26px}}
.col{{flex:1;background:#fff;border-radius:26px;padding:34px 30px 22px;display:flex;flex-direction:column}}.col.good{{background:#1E3470;color:#fff}}
.hd{{font:600 32px K,M;margin-bottom:14px}}.col:not(.good) .hd{{color:#8a4b3a}}
.it{{display:flex;gap:14px;align-items:flex-start;font:400 24px/1.35 K,M;padding:0;flex:1;align-items:center;border-top:1px solid rgba(30,52,112,.12)}}.good .it{{border-color:rgba(255,255,255,.18)}}
.it i{{font-style:normal;flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font:600 18px M;background:#F4E3DE;color:#8a4b3a}}.good .it i{{background:#AFC4F2;color:#1E3470}}
.ref{{position:absolute;left:84px;bottom:110px;width:560px;font:400 17px/1.5 K,M;color:#4A5571}}
.foot{{position:absolute;left:0;right:0;bottom:0;height:78px;border-top:1px solid #d5dbe7;display:flex;align-items:center;justify-content:space-between;padding:0 84px}}
.foot .lg{{height:34px}}.foot .lg svg{{height:100%;width:auto}}.foot span{{font:400 20px M,K;color:#4A5571}}.foot b{{font:600 20px K,M;color:#1E3470}}
</style><section id=s><div class=eb>{t["eb"]}</div><h1>{t["title"]}</h1><div class=sub>{t["sub"]}</div>
<div class=cols>{col(t["a"], t["A"], False)}{col(t["b"], t["B"], True)}</div><div class=ref>{t["ref"]}</div>
<div class=foot><div class=lg>{LOGO}</div><span>vinfinityclinic.com · <b>{t["by"]}</b></span></div></section>'''
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1600, "height": 900})
    for t in T.values():
        tmp = ROOT / 'tools' / '_fig.html'; tmp.write_text(html(t)); pg.goto(tmp.as_uri()); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
        im = Image.open(io.BytesIO(pg.locator("#s").screenshot())).convert("RGB")
        out = ROOT / "assets/img/articles" / t["out"]
        im.save(f"{out}.jpg", quality=86); im.save(f"{out}.webp", quality=82)
    b.close()
    (ROOT / 'tools' / '_fig.html').unlink()
