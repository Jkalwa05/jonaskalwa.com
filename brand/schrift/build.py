# Kalwa Display: eigene Linienschrift. Jeder Buchstabe ist eine Mittellinie, die mit fester Strichstärke ausgezogen wird.
import sys, pathlib, pathops
from fontTools.fontBuilder import FontBuilder
from fontTools.svgLib.path import parse_path
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from glyphs import G, KERN, STROKE
def outline(strokes):
    out = pathops.Path()
    for d in strokes:
        p = pathops.Path(); parse_path(d, p.getPen(glyphSet=None))
        p.stroke(STROKE, pathops.LineCap.BUTT_CAP, pathops.LineJoin.MITER_JOIN, 4)
        p.convertConicsToQuads(); p.simplify(fix_winding=True, keep_starting_points=False)
        out.addPath(p) if hasattr(out, 'addPath') else p.draw(out.getPen(glyphSet=None))
    out.simplify(fix_winding=True, keep_starting_points=False); return out
BEAR = {'s': 64, 'r': 36, 'd': 10, 'o': 26}  # gerade, rund, schräg, offen: Abstand Kante zu Rand
names, cmap, glyphs, metrics = ['.notdef', 'space'], {32: 'space', 160: 'space'}, {}, {}
empty = TTGlyphPen(None).glyph(); glyphs['.notdef'] = glyphs['space'] = empty; metrics['.notdef'] = (500, 0); metrics['space'] = (230, 0)
for ch, (bear, *strokes) in G.items():
    n = f'uni{ord(ch):04X}'; names.append(n); cmap[ord(ch)] = n
    o = outline(strokes); x0, y0, x1, y1 = o.bounds; l, r = BEAR[bear[0]], BEAR[bear[1]]
    pen = TTGlyphPen(None); o.draw(TransformPen(Cu2QuPen(pen, 0.4, reverse_direction=True), (1, 0, 0, 1, l - x0, 0)))
    glyphs[n] = pen.glyph(); metrics[n] = (round(x1 - x0 + l + r), l)
fb = FontBuilder(1000, isTTF=True); fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (w, fb.font['glyf'][n].xMin if hasattr(fb.font['glyf'][n], 'xMin') else 0) for n, (w, _) in metrics.items()})
fb.setupHorizontalHeader(ascent=940, descent=-260)
fb.setupNameTable({'familyName': 'Kalwa Display', 'styleName': 'Regular', 'copyright': 'Kalwa Software, Jonas Kalwa, 2026'})
fb.setupOS2(sTypoAscender=940, sTypoDescender=-260, sTypoLineGap=0, usWinAscent=1000, usWinDescent=300, sxHeight=520, sCapHeight=720, usWeightClass=500)
fb.setupPost()
u = lambda c: f'uni{ord(c):04X}'
rules = '\n'.join(f'  pos [{" ".join(u(c) for c in a)}] [{" ".join(u(c) for c in b)}] {v};' for a, b, v in KERN)
fb.addOpenTypeFeatures('languagesystem DFLT dflt; languagesystem latn dflt;\nfeature kern {\n' + rules + '\n} kern;')
out = pathlib.Path(sys.argv[1]); fb.save(out); fb.font.flavor = 'woff2'; fb.font.save(out.with_suffix('.woff2')); print(len(names), 'Zeichen', out.with_suffix('.woff2').stat().st_size, 'Byte')
