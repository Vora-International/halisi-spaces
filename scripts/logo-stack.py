"""The name in two lines beside the mark. Letters: Schibsted Grotesk (SIL OFL) at one weight, the dots of the i are the mark's own diamond.
python3 scripts/logo-stack.py   writes public/js/logo-stack.js"""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import json
WGHT, TRACK, LEAD = 620, 1.2, 76
f = TTFont('public/fonts/schibsted.woff2'); f = instantiateVariableFont(f, {'wght': WGHT}); gs = f.getGlyphSet(); cm = f.getBestCmap(); k = 100 / f['head'].unitsPerEm
r = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
def word(t, y):
    x = 0; d = ''; first = True
    for c in t:
        g = cm[ord('ı')] if c == 'i' and ord('ı') in cm else cm[ord(c)]
        b = BoundsPen(gs); gs[g].draw(b)
        if first: x = -b.bounds[0] * k; first = False      # both lines start on the same edge
        p = SVGPathPen(gs, ntos=r); gs[g].draw(TransformPen(p, (k, 0, 0, -k, x, y))); d += p.getCommands()
        if c == 'i' and ord('ı') in cm:
            m = x + (b.bounds[0] + b.bounds[2]) / 2 * k; q = 9.6; cy = y - 66.5; d += f'M{r(m)} {r(cy-q)}L{r(m+q)} {r(cy)}L{r(m)} {r(cy+q)}L{r(m-q)} {r(cy)}Z'
        end = x + b.bounds[2] * k; x += gs[g].width * k + TRACK
    return d, end
A = 73.5; a, wa = word('halisi', A); b, wb = word('spaces', A + LEAD)
open('public/js/logo-stack.js', 'w').write('// Made by scripts/logo-stack.py. Two lines, one weight. Do not edit by hand.\nexport const S=' + json.dumps({'a': a, 'b': b, 'w': round(max(wa, wb), 1), 'base': A + LEAD}, separators=(',', ':')) + ';\n'); print(wa, wb, 'dotless' if ord('ı') in cm else 'NO dotless')
