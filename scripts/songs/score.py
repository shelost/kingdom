"""Sheet music for /songs: MusicXML, plus an SVG for wide pages and one for phones, engraved by Verovio.
Usage: score.py WORKDIR [path to src/lib/data/songs.json]. Needs: pip install music21 verovio."""
import json
import os
import re
import sys

import verovio
from music21 import bar, clef, expressions, harmony, key, meter, note, spanner, stream, tie

from tunes import BAR, INTRO, SONGS, events

LABEL = dict(sunduk=('덕만', 'Dukman'), yushin=('유신', 'Yushin'), haemosu=('해모수', 'Haemosu'), yuhwa=('유화', 'Yuhwa'))
WIDTHS = dict(wide=2000, narrow=940)


def pieces(t, l, ts):
    """Cut a length into lengths a reader expects, tied together: at the big beats in 12/8, at the beat elsewhere."""
    out = []
    while l > 1e-6:
        if ts == '12/8':
            on = abs(t / 1.5 - round(t / 1.5)) < 1e-6
            if on and (l in (3, 6) and abs(t / l - round(t / l)) < 1e-6):
                x = l
            else:
                x = min(l, 1.5 - (t % 1.5) if not on else 1.5)
        elif abs(t - round(t)) < 1e-6:
            x = next(v for v in (4, 3, 2, 1.5, 1, .75, .5, .25) if v <= l + 1e-6)
            if l not in (1.5, .75) and l < 2 and l > 1:
                x = 1
        elif l == 1 and t % 1 == .5 and t % 2 != 1.5:
            x = 1
        else:
            x = min(l, 1 - t % 1)
        out.append((t, x))
        t, l = t + x, l - x
    return out


def build(o):
    L = BAR[o['ts']]
    name = lambda n: n.replace('b', '-')
    p = stream.Part()
    p.partName = p.partAbbreviation = ''
    ev = events(o)
    ps = [e[3] for e in ev]
    low = sum(ps) / len(ps) < 63.5
    M = []
    for i in range(len(o['bars'])):
        m = stream.Measure(number=i + 1)
        if i == 0:
            m.append(clef.Treble8vbClef() if low else clef.TrebleClef())
            m.append(key.KeySignature(o['key']))
            m.append(meter.TimeSignature(o['ts']))
        t = 0
        for sy, l in o['ch'][i]:
            c = harmony.ChordSymbol(re.sub(r'(?<=[A-G])b', '-', sy))
            c.writeAsChord = False
            m.insert(t, c)
            t += l
        if i + 1 in o['who'] and o['who'][i + 1] in LABEL and len(o['lead']) > 1:
            x = expressions.TextExpression(LABEL[o['who'][i + 1]][1])
            x.placement = 'above'
            m.insert(0, x)
        M.append(m)
    marks, slurs, prev, at = [], [], None, 0

    def put(t, l, e):
        nonlocal prev
        parts = []
        while l > 1e-6:
            b = int(t // L + 1e-6)
            x = min(l, (b + 1) * L - t)
            parts += [(b, a, d) for a, d in pieces(t - b * L, x, o['ts'])]
            t, l = t + x, l - x
        for k, (b, a, d) in enumerate(parts):
            if e is None:
                M[b].insert(a, note.Rest(quarterLength=d))
                continue
            n = note.Note(name(e[4]), quarterLength=d)
            if len(parts) > 1:
                n.tie = tie.Tie('start' if k == 0 else 'stop' if k == len(parts) - 1 else 'continue')
            if k == 0 and e[0]:
                n.addLyric(e[0])
            if k == 0 and not e[0]:
                if slurs and slurs[-1][-1] is prev:
                    slurs[-1].append(n)
                else:
                    slurs.append([prev, n])
            M[b].insert(a, n)
            marks.append((b * L + a, d))
            prev = n

    for e in ev:
        if e[1] > at + 1e-6:
            put(at, e[1] - at, None)
        put(e[1], e[2], e)
        at = e[1] + e[2]
    end = len(o['bars']) * L
    if at < end:
        put(at, end - at, None)
    M[-1].rightBarline = bar.Barline('final')
    for m in M:
        p.append(m)
    for s in slurs:
        p.insert(0, spanner.Slur(s[0], s[-1]))
    s = stream.Score()
    s.insert(0, p)
    return s, marks


def share(weights, lines):
    """Bar numbers that start a new line, chosen so the fullest line is as light as it can be."""
    n = len(weights)
    best = {(0, 0): (0, 0, ())}
    for k in range(1, lines + 1):
        for j in range(k, n + 1):
            opts = []
            for i in range(k - 1, j):
                if (k - 1, i) in best:
                    w = sum(weights[i:j])
                    top, sq, cut = best[k - 1, i]
                    opts.append((max(top, w), sq + w * w, cut + (i + 1,)))
            if opts:
                best[k, j] = min(opts)
    return set(best[lines, n][2]) - {1}


def engrave(xml, width, seed, lines=None):
    if lines:                                                    # share the bars out evenly, so no line holds one bar alone
        starts = share([m.count('<note') + 1 for m in re.findall(r'<measure [\s\S]*?</measure>', xml)], lines)
        xml = re.sub(r'<print[^>]*?(/>|>[\s\S]*?</print>)', '', xml)
        xml = re.sub(r'(<measure [^>]*number="(\d+)"[^>]*>)', lambda m: m[1] + ('<print new-system="yes"/>' if int(m[2]) in starts else ''), xml)
    tk = verovio.toolkit()
    tk.setOptions(dict(pageWidth=width, pageHeight=60000, scale=40, adjustPageHeight=True, header='none', footer='none', breaks='encoded' if lines else 'auto', minLastJustification=0, svgViewBox=True, xmlIdSeed=seed,
                       spacingStaff=6, spacingSystem=7, lyricSize=5.4, lyricTopMinMargin=6.5, spacingLinear=.29, spacingNonLinear=.56, mnumInterval=0, pageMarginLeft=20, pageMarginRight=20, pageMarginTop=30, pageMarginBottom=20))
    # Verovio's fonts have no Hangul, so it can't measure a syllable. Engrave a W, about as wide, and swap the syllable in after.
    words = re.findall(r'<text>([^<]*)</text>', xml)
    tk.loadData(re.sub(r'<text>[^<]*</text>', '<text>W</text>', xml))
    assert tk.getPageCount() == 1
    svg = tk.renderToSVG(1)
    if not lines:
        return engrave(xml, width, seed, len(re.findall(r'class="system"', svg)))
    svg = re.sub(r'<\?xml[^>]*\?>|<!DOCTYPE[^>]*>|<desc[\s\S]*?</desc>|<title[\s\S]*?</title>', '', svg)
    svg = re.sub(r'<style[^>]*>@font-face[\s\S]*?</style>', '', svg)
    svg = re.sub(r'<style[^>]*>@font-face[\s\S]*?</style>', '', svg)
    it = iter(words)
    svg = re.sub(r'(class="syl">[\s\S]*?)>W<', lambda m: f'{m[1]}>{next(it)}<', svg)
    assert next(it, None) is None
    for ko, en in LABEL.values():
        svg = svg.replace(f'<tspan font-size="486px">{en}<', f'<tspan font-size="410px"><tspan class="ko">{ko}</tspan><tspan class="en">{en}</tspan><')
    # Chords read Bb and F#, as on a lead sheet: many fonts draw the real signs a full square wide.
    svg = re.sub(r'<tspan font-family="Leipzig"[^>]*>\s*[\uE260\uED60\uEA64]\s*</tspan>', '<tspan font-size="486px">b</tspan>', svg)
    svg = re.sub(r'<tspan font-family="Leipzig"[^>]*>\s*[\uE262\uED62\uEA66]\s*</tspan>', '<tspan font-size="486px">#</tspan>', svg).replace('Maj7', 'maj7')
    svg = re.sub(r'(color|stroke|fill)="(black|#000000|#000)"', r'\1="currentColor"', svg)
    svg = re.sub(r'(-?\d+\.\d)\d+', r'\1', svg)
    svg = re.sub(r'<g[^>]*class="[^"]*(placeholder|pageMilestone)[^"]*"\s*(/>|>\s*(<ellipse[^>]*/>)?\s*</g>)', '', svg)
    svg = re.sub(r'#\w+ g\.[^{}]*\{[^}]*\}', '', svg)
    svg = re.sub(r'<tspan font-family="Leipzig"[^>]*>\s*\uEA65\s*</tspan>', '', svg)
    svg = re.sub(r'class="harm">[\s\S]*?</text>', lambda m: m[0].replace('486px', '430px'), svg)
    left = set(re.findall(r'[\uE000-\uF8FF]', svg))
    assert not left, [hex(ord(c)) for c in left]
    return re.sub(r'>\s+<', '><', svg).strip()


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else None
    os.makedirs(sys.argv[1], exist_ok=True)
    os.chdir(sys.argv[1])
    data = {}
    for j, song in enumerate(SONGS):
        for k, o in enumerate(song['options']):
            tag = f"{song['id']}-{o['id']}"
            s, marks = build(o)
            s.write('musicxml', tag + '.musicxml')
            x = open(tag + '.musicxml').read()
            x = re.sub(r'<(movement-title|creator)[^>]*>.*?</\1>', '', x, flags=re.S)
            open(tag + '.musicxml', 'w').write(x)
            shape = {}
            for n, (w, px) in enumerate(WIDTHS.items()):
                svg = engrave(x, px, 1000 * (j + 1) + 10 * k + n + 1)
                got = len(re.findall(r'class="note"', svg))
                assert got == len(marks), (tag, w, got, len(marks))
                open(f'{tag}-{w}.svg', 'w').write(svg)
                a, b = re.search(r'viewBox="0 0 (\S+) ([^"]+)"', svg).groups()
                shape[w] = round(float(a) / float(b), 4)
            beat, L, n = 60 / o['bpm'], BAR[o['ts']], len(o['bars'])
            data[tag] = dict(meter=o['ts'], tempo=round(o['bpm'] / 1.5) if L == 6 else o['bpm'], key=o['kq'], shape=shape, seconds=round((INTRO + 2 * n + 1) * L * beat, 2),
                             passes=[round((INTRO + p * n) * L * beat, 3) for p in (0, 1)], notes=[[round(b * beat, 3), round(d * beat, 3)] for b, d in marks])
            print(tag, len(marks), len(svg))
    if out:
        json.dump(data, open(out, 'w'), separators=(',', ':'))
