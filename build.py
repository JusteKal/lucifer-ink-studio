"""Assemble src/ + assets/ en un seul fichier HTML autonome (fonctionne en double-clic)."""
import base64, io, json, re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).parent


def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(Path(path).read_bytes()).decode()


def jpeg_uri(path, max_w=1200):
    im = Image.open(path).convert("RGB")
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=86, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


logo = data_uri(ROOT / "assets/logo.png", "image/png")
bgs = [jpeg_uri(p) for p in sorted((ROOT / "assets/bg").glob("*.jpg"))]
fonts = re.sub(r"url\((fonts/[^)]+)\)",
               lambda m: f"url({data_uri(ROOT / 'assets' / m.group(1), 'font/woff2')})",
               (ROOT / "assets/fonts.css").read_text())

html = (ROOT / "src/index.html").read_text(encoding="utf8")
html = html.replace("{{LOGO}}", logo)
html = html.replace("/*FONTS*/", fonts)
html = html.replace("/*STYLE*/", (ROOT / "src/style.css").read_text(encoding="utf8"))
html = html.replace("/*ASSETS*/", json.dumps({"logo": logo, "bgs": bgs}))
html = html.replace("/*APP*/", (ROOT / "src/app.js").read_text(encoding="utf8"))
out = ROOT / "Lucifer-Studio.html"
out.write_text(html, encoding="utf8")
print(out.name, round(out.stat().st_size / 1e6, 1), "Mo")
