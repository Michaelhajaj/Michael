"""Assemble the single-file site: python3 build.py -> index.html"""
import base64, io, pathlib
from PIL import Image

root = pathlib.Path(__file__).parent
ad = root.parent / "ad"

def b64(p):
    return base64.b64encode(pathlib.Path(p).read_bytes()).decode()

logo = Image.open(ad / "logo_cut.png")
logo.thumbnail((1000, 1000))
buf = io.BytesIO(); logo.save(buf, "PNG", optimize=True)

html = (root / "src/template.html").read_text(encoding="utf-8")
html = html.replace("{{FONT}}", b64(ad / "fonts/Heebo.ttf"))
html = html.replace("{{LOGO}}", base64.b64encode(buf.getvalue()).decode())
html = html.replace("{{WORKER}}", b64(ad / "worker.jpg"))
html = html.replace("{{H2I}}", (root / "src/html-to-image.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>"))
(root / "index.html").write_text(html, encoding="utf-8")
print("index.html", round(len(html) / 1024), "KB")
