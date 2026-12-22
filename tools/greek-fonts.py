"""The two Greek fonts of the site, cut from Ysabeau (SIL Open Font License 1.1).

attic       capitals centered in cells of equal width, for inscriptions set stoichedon:
            every letter straight below the one above it, no regard for words
macedonian  the same capitals at their natural widths, with the letters that served
            only as numerals (6, 90, 900), which Ysabeau lacks, put together from its parts

    pip install fonttools brotli
    python tools/greek-fonts.py 'Ysabeau[wght].ttf' public/fonts/native

The source is https://github.com/google/fonts/tree/main/ofl/ysabeau
"""
import sys
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.subset import Subsetter, Options

CAPITALS = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'
CELL = 880


def build(source, target, name, weight, cells):
    font = instantiateVariableFont(TTFont(source), {'wght': weight})
    cmap = font.getBestCmap()
    glyphs = font.getGlyphSet()

    def bounds(glyph):
        pen = BoundsPen(glyphs)
        glyphs[glyph].draw(pen)
        return pen.bounds

    def draw(parts):
        """Assemble a glyph from (name, x scale, y scale, dx, dy), boxes (x0, y0, x1, y1), or lists of corners."""
        pen = TTGlyphPen(None)
        for part in parts:
            if isinstance(part[0], str):
                glyph, sx, sy, dx, dy = part
                record = DecomposingRecordingPen(glyphs)
                glyphs[glyph].draw(record)
                record.replay(TransformPen(pen, (sx, 0, 0, sy, dx, dy)))
            elif isinstance(part, list):
                pen.moveTo(part[0])
                for corner in part[1:]:
                    pen.lineTo(corner)
                pen.closePath()
            else:
                x0, y0, x1, y1 = part
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
        return pen.glyph()

    wanted = {ord(c): cmap[ord(c)] for c in CAPITALS}
    cap = bounds(cmap[ord('Η')])[3]
    stem = bounds(cmap[ord('Ι')])
    thick = stem[2] - stem[0]
    made = {}
    dot = cmap[ord('.')]
    dx0, dy0, dx1, dy1 = bounds(dot)
    h = dy1 - dy0
    # the three dots that part the words on early Attic stones
    made['tricolon'] = (draw([(dot, 1, 1, 0, -dy0 + y) for y in (0.10 * cap, 0.5 * cap - h / 2, 0.90 * cap - h)]), font['hmtx'][dot][0])
    wanted[0x205D] = 'tricolon'
    if not cells:
        wanted[0x03DC] = cmap[ord('F')]  # digamma, 6
        # a stroke low on the left makes thousands of the letter after it, and so it keeps close to that one
        made['thousands'] = (draw([[(96, -150), (216, 170), (284, 170), (164, -150)]]), 220)
        wanted[0x0375] = 'thousands'
        o = cmap[ord('Ο')]
        x0, y0, x1, y1 = bounds(o)
        s = 0.72
        mid = (x0 + x1) / 2 * s
        made['koppa'] = (draw([(o, s, s, 0, cap - y1 * s + 6), (mid - thick / 2, -0.02 * cap, mid + thick / 2, cap - (y1 - y0) * s + thick)]), round(font['hmtx'][o][0] * s))
        wanted[0x03D8] = 'koppa'
        t = cmap[ord('Τ')]
        x0, y0, x1, y1 = bounds(t)
        made['sampi'] = (draw([(t, 1, 1, 0, 0), (x0, 0.5 * cap, x0 + thick, cap), (x1 - thick, 0.5 * cap, x1, cap)]), font['hmtx'][t][0])
        wanted[0x03E0] = 'sampi'
        wanted[0x20] = cmap[0x20]

    order = font.getGlyphOrder()
    for glyph, (outline, advance) in made.items():
        order.append(glyph)
        font['glyf'][glyph] = outline
        font['hmtx'][glyph] = (advance, 0)
    font.setGlyphOrder(order)
    if cells:
        glyphs = font.getGlyphSet()
        for glyph in set(wanted.values()):
            x0, _, x1, _ = bounds(glyph)
            pen = TTGlyphPen(None)
            record = DecomposingRecordingPen(glyphs)
            glyphs[glyph].draw(record)
            record.replay(TransformPen(pen, (1, 0, 0, 1, (CELL - x0 - x1) / 2, 0)))
            made[glyph] = (pen.glyph(), CELL)
        for glyph, (outline, advance) in made.items():
            font['glyf'][glyph] = outline
            font['hmtx'][glyph] = (advance, 0)
    for glyph in made:
        outline = font['glyf'][glyph]
        outline.recalcBounds(font['glyf'])
        font['hmtx'][glyph] = (round(font['hmtx'][glyph][0]), outline.xMin)

    table = newTable('cmap')
    table.tableVersion = 0
    sub = CmapSubtable.newSubtable(4)
    sub.platformID, sub.platEncID, sub.language, sub.cmap = 3, 1, 0, wanted
    table.tables = [sub]
    font['cmap'] = table
    for tag in ('GPOS', 'GSUB', 'GDEF', 'STAT', 'DSIG', 'BASE', 'gasp', 'prep', 'fpgm', 'cvt ', 'meta'):
        if tag in font:
            del font[tag]
    options = Options()
    options.notdef_outline = False
    options.hinting = False
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=wanted.keys())
    subsetter.subset(font)
    # capitals stand in the middle of the line
    up, down = round((1000 + cap) / 2), round((1000 - cap) / 2)
    font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = up, -down, 0
    os2 = font['OS/2']
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = up, -down, 0
    os2.usWinAscent, os2.usWinDescent = up, down
    for record in font['name'].names:
        if record.nameID in (1, 4):
            record.string = name
        elif record.nameID == 6:
            record.string = name.replace(' ', '')
        elif record.nameID == 3:
            record.string = f'{name}; after Ysabeau'
    font.flavor = 'woff2'
    font.save(target)
    print(target, len(wanted), 'letters, capitals', cap, 'high')


if __name__ == '__main__':
    source, folder = sys.argv[1:3]
    build(source, f'{folder}/attic.woff2', 'Stoichedon', 480, True)
    build(source, f'{folder}/macedonian.woff2', 'Year of the Greeks', 540, False)
