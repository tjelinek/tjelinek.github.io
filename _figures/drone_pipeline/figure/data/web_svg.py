"""Web copy of the figure SVG for inline use on the page (live, copiable text): every embedded image is downscaled
to at most PX_PER_PT pixels per point of its drawn size (about 2x the page's pixel density) and re-encoded as WebP
(alpha kept); the root gets width 100%. Writes _includes/figures/drone_pipeline.svg."""
import base64, io, re
from pathlib import Path
from PIL import Image
PX_PER_PT = 4
F = Path(__file__).resolve().parents[1]
OUT = F.parents[2] / '_includes/figures/drone_pipeline.svg'
svg = (F / 'out/drone_pipeline.svg').read_text()

def shrink(m):
    tag = m.group(0)
    w, h = (float(re.search(rf'\s{k}="([\d.]+)"', tag).group(1)) for k in ('width', 'height'))
    src = re.search(r'href="data:image/\w+;base64,([^"]+)"', tag)
    im = Image.open(io.BytesIO(base64.b64decode(src.group(1))))
    s = min(1.0, PX_PER_PT * w / im.width, PX_PER_PT * h / im.height)
    if s < 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=85, method=6)
    return tag[:src.start()] + 'href="data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode() + '"' + tag[src.end():]

svg = re.sub(r'<image\b[^>]*>', shrink, svg)
svg = re.sub(r'^<\?xml[^>]*>\s*', '', svg)
assert 'width="183mm" height="114.5mm"' in svg
svg = svg.replace('width="183mm" height="114.5mm"', 'style="width:100%;height:auto;display:block" role="img" aria-label="Pipeline of the drone tracker"', 1)
assert '\n\n' not in svg
OUT.parent.mkdir(exist_ok=True); OUT.write_text(svg)
print(OUT, len(svg) // 1024, 'kB')
