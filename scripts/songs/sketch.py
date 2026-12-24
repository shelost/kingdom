"""Instrumental sketches for /songs: the tune on an instrument, over a band. No voice, real or synthetic.
Writes <song>-<option>.mid, <song>-<option>_tune.mid (the tune alone, for check.py) and mp3s.
Needs: fluidsynth, the FluidR3 GM soundfont (MIT), ffmpeg, pip install mido."""
import math
import os
import random
import subprocess
import sys

import mido

from tunes import BAR, INTRO, NEW, chord, events, singer_at

SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
TPB = 480
GM = dict(gayageum=107, daegeum=77, haegeum=110, cello=42, nabal=60, sax=65, trumpet=59, bassoon=70, piano=0, ep=4, strings=48, slow=49, nylon=24,
          guitar=27, finger=33, slap=36, upright=32, fretless=35, accordion=21, pizz=45, harp=46, brass=61, pad=89)
NOTATED = {'finger', 'slap', 'upright', 'fretless'}
K, S, RIM, HC, HO, CR, RD, T1, T2, T3, CLAP, SHK, TAMB, COW, WB = 36, 38, 37, 42, 46, 49, 51, 48, 45, 41, 39, 70, 54, 56, 76
VEL = {'X': 108, 'x': 84, '-': 52, ',': 36}

# comp: (instrument, volume, [(offset, length)], velocity soft/full); bass: (instrument, [(offset, length, interval)]);
# drums: 16ths in 4/4 and 3/4, eighths in 12/8, for the first time through and the second
STYLES = {
    'ballad': dict(bass=('finger', [(0, 1.45, 0), (1.5, .5, 0), (2, 1.4, 0), (3.5, .5, 7)]), arp='gayageum', comp=('piano', [(0, 1), (1, 1), (2, 1), (3, 1)]), strings=1,
                   soft={RIM: '....x.......x...', HC: 'x.-.x.-.x.-.x.-.', K: 'X.......x.......'},
                   full={S: '....X.......X...', HC: 'x.-.x.-.x.-.x.-.', K: 'X.....x.X.......'}),
    'rise': dict(bass=('finger', [(0, 1.9, 0), (2, 1.9, 0)]), comp=('piano', [(k / 2, .5) for k in range(8)]), strings=2,
                 soft={HC: '-.-.-.-.-.-.-.-.'}, full={S: '....X.......X.xx', RD: 'x.-.x.-.x.-.x.-.', K: 'X.....x.X.x.....'}),
    'hymn': dict(bass=('finger', [(0, 1.9, 0), (2, 1.9, 0)]), arp='harp', comp=('piano', [(0, 2), (2, 2)]), strings=2,
                 soft={}, full={RIM: '....x.......x...', HC: '-.,.-.,.-.,.-.,.', K: 'x.......x.......'}),
    'waltz': dict(bass=('upright', [(0, .9, 0)]), comp=('nylon', [(1, .45), (2, .45)]), strings=1, arp='',
                  soft={RIM: '....-...-...'}, full={K: 'x...........', RIM: '....x...x...', SHK: '-.,.-.,.-.,.'}),
    'lullaby': dict(bass=('upright', [(0, 2.8, 0)]), arp='harp', comp=('piano', [(0, 3)]), strings=1, soft={}, full={SHK: '-...,...,...', RIM: '........-...'}),
    'macabre': dict(bass=('upright', [(0, .8, 0)]), comp=('accordion', [(1, .4), (2, .4)]), strings=0, arp='',
                    soft={RIM: '....-...-...'}, full={K: 'X...........', S: '....-...-...', TAMB: '....x...x...'}, pizz=1),
    'gutgeori': dict(bass=('upright', [(0, 1.4, 0), (3, 1.4, 0), (4.5, 1.2, 7)]), arp='gayageum', comp=('nylon', [(1.5, .5), (2.5, .5), (4.5, .5), (5.5, .5)]), strings=1,
                     soft={T3: 'x.....x.....', WB: '...-.-...-.-'}, full={T3: 'X.....x..x..', WB: '..xx.x..xx.x', SHK: '-,,-,,-,,-,,'}),
    'pulse': dict(bass=('finger', [(0, .45, 0), (.5, .45, 0), (1.5, .45, 0), (2, .45, 0), (2.5, .45, 0), (3.5, .45, 7)]), comp=('piano', [(0, .4), (1.5, .4), (3, .4)]), strings=2, arp='',
                  soft={K: 'x.....x.........', HC: '-.-.-.-.-.-.-.-.'}, full={K: 'X.....x.X.x.....', S: '....X.......X...', HC: 'x,-,x,-,x,-,x,-,'}),
    'patter': dict(bass=('finger', [(0, .7, 0), (.75, .5, 0), (2.5, .5, 0), (3, .5, 0)]), comp=('pizz', [(.5, .25), (1, .25), (2, .25), (3.25, .25), (3.5, .25)]), strings=1, arp='',
                   soft={K: 'x..x......x.....', RIM: '....x.......x...'}, full={K: 'X..x......x.x...', S: '....X.......X..,', HC: 'x,x-x,x-x,x-x,xx', CLAP: '....x.......x...'}),
    'slow68': dict(bass=('finger', [(0, 2.4, 0), (3, 2.4, 0)]), arp='piano', comp=('ep', [(0, 3), (3, 3)]), strings=2,
                   soft={HC: '-,,-,,-,,-,,'}, full={K: 'X....xX.....', S: '...X.....X..', HC: 'x--x--x--x--'}),
    'march68': dict(bass=('finger', [(0, 1, 0), (1.5, 1, 0), (3, 1, 0), (4.5, 1, 0)]), comp=('brass', [(0, .5), (1, .4), (1.5, .5), (3, .5), (4, .4), (4.5, .5)]), strings=2, arp='',
                    soft={T3: 'X.xX..X.xX..'}, full={T3: 'X.xX.xX.xX.x', K: 'X..x..X..x..', S: '..x..x..x.xx', T2: '...x.....x..'}),
    'funk': dict(bass=('slap', [(0, .4, 0), (.75, .2, 0), (1.5, .4, 7), (2, .3, 0), (2.75, .2, 10), (3.5, .4, 12)]), comp=('guitar', [(.5, .2), (.75, .15), (1.5, .2), (2.5, .2), (2.75, .15), (3.25, .15), (3.5, .2)]), strings=0, arp='',
                 soft={K: 'x.....x.x.......', HC: 'x.x.x.x.x.x.x.x.', RIM: '....x.......x...'}, full={K: 'X..x..x.X....x..', S: '....X..,.,..X...', HC: 'x-x-x-x-x-x-x-o.', CLAP: '....x.......x...'}, brass=1),
    'slowjam': dict(bass=('fretless', [(0, 1.8, 0), (2.5, .5, 7), (3, 2.4, 0)]), arp='', comp=('ep', [(0, 2.4), (2.5, .5), (3, 3)]), strings=1,
                    soft={RIM: '...x.....x..', HC: '-,,-,,-,,-,,'}, full={K: 'X....xX.....', RIM: '...X.....X..', HC: 'x--x--x--x--', CLAP: '...-.....-..'}),
    'disco': dict(bass=('finger', [(0, .4, 0), (.5, .4, 12), (1, .4, 0), (1.5, .4, 12), (2, .4, 0), (2.5, .4, 12), (3, .4, 0), (3.5, .4, 12)]), comp=('guitar', [(.5, .2), (1.5, .2), (2.5, .2), (3.5, .2)]), strings=1, arp='',
                  soft={K: 'X...X...X...X...', HC: '..x...x...x...x.'}, full={K: 'X...X...X...X...', S: '....X.......X...', HO: '..x...x...x...x.', TAMB: '-.-.-.-.-.-.-.-.'}, brass=1),
    'strut': dict(bass=('upright', [(0, .9, 0), (1, .9, 7), (2, .9, 0), (3, .9, 10)]), comp=('guitar', [(1, .2), (3, .2)]), strings=0, arp='',
                  soft={CLAP: '....x.......x...', HC: '..-...-...-...-.'}, full={K: 'X.....x.X.......', S: '....X.......X...', HC: 'x..-x..-x..-x..-', COW: '........-.......'}, brass=1),
    'dirge': dict(bass=('upright', [(0, 2.9, 0), (3, 2.9, 0)]), arp='', comp=('pad', [(0, 6)]), strings=1,
                  soft={T3: 'x.....-.....', WB: '...........-'}, full={T3: 'X....-x..-..', WB: '...x.....x..', K: 'x.....x.....'}),
}
HOLD = {'daegeum', 'haegeum', 'cello', 'nabal', 'sax', 'trumpet', 'bassoon'}


class Song:
    def __init__(s, bpm):
        s.bpm, s.ev, s.prog, s.band = bpm, [], {}, 1

    def ch(s, name, vol, pan):
        for c, v in s.prog.items():
            if v[0] == name:
                return c
        c = [x for x in range(16) if x != 9 and x not in s.prog][0]
        s.prog[c] = (name, round(vol * s.band), pan)
        return c

    def add(s, c, b, d, m, v, bend=None):
        a = round(b * TPB)
        e = max(a + 20, round((b + d) * TPB))
        s.ev += [(a, 2, c, 'on', m, v), (e, 0, c, 'off', m, 0)]
        for o, x in bend or []:
            s.ev.append((round((b + o) * TPB), 1, c, 'pw', max(-8191, min(8191, int(x / 2 * 8191))), 0))

    def write(s, fn, only=None):
        mf = mido.MidiFile(ticks_per_beat=TPB)
        t = mido.MidiTrack()
        mf.tracks.append(t)
        t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for c, (n, vol, pan) in {**s.prog, 9: ('', round(104 * s.band), 64)}.items():
            if n:
                t.append(mido.Message('program_change', channel=c, program=GM[n]))
            for cc, v in ((7, vol), (10, pan), (91, 18 if c == 9 or n in NOTATED else 60)):
                t.append(mido.Message('control_change', channel=c, control=cc, value=v))
        last = 0
        for a, o, c, k, x, v in sorted(e for e in s.ev if only is None or e[2] in only):
            dt, last = a - last, a
            t.append(mido.Message('note_on', channel=c, note=x, velocity=v, time=dt) if k == 'on' else mido.Message('note_off', channel=c, note=x, time=dt) if k == 'off' else mido.Message('pitchwheel', channel=c, pitch=x, time=dt))
        mf.save(fn)


def voicing(pcs, lo, hi):
    return [m for m in range(lo, hi + 1) if m % 12 in pcs]


def near(pc, c):
    return min((c + k for k in range(-6, 7) if (c + k) % 12 == pc), key=lambda x: abs(x - c))


def sing(s, c, inst, b, d, m, v, prev):
    """A plucked string slides into leaps and shakes on long notes, as a gayageum's left hand does; a bowed or blown one swells."""
    bend = [(0, 0)]
    if inst == 'gayageum' and prev is not None and m - prev >= 4:
        bend = [(0, -1.6), (.06, -1.0), (.12, -.4), (.18, 0)]
    if d >= 1:
        k = .45
        depth = .32 if inst == 'gayageum' else .16
        while k < d - .1:
            bend.append((k, depth * math.sin((k - .45) * 2 * math.pi * 2.6) * min(1, (k - .4) / .5)))
            k += .05
        bend.append((max(d - .05, .5), 0))
    s.add(c, b, d * (.96 if inst in HOLD else 1), m, v, bend)



def build(song, o):
    st = STYLES[o['style']]
    s = Song(o['bpm'])
    L, n = BAR[o['ts']], len(o['bars'])
    rng = random.Random(7)
    h = lambda v, k=4: max(1, min(127, v + rng.randint(-k, k)))
    pans = [64, 54, 74]
    leads = {who: s.ch(i, 127 if i in ('gayageum', 'daegeum') else 116, pans[k]) for k, (who, i) in enumerate(o['lead'].items())}
    inst = dict(o['lead'])
    if not set(inst.values()) <= HOLD - {'cello', 'trumpet'}:    # a plucked string dies away, so the band sits further back
        s.band = .84
    ev = events(o)
    step = .5 if o['ts'] == '12/8' else .25

    def at(i, off):
        t = 0
        for sy, l in o['ch'][i % n]:
            if off < t + l - 1e-6:
                return chord(sy)
            t += l
        return chord(o['ch'][i % n][-1][0])

    def band(x, i, lvl):
        """lvl 0 intro, 1 first time, 2 second time."""
        bi, bp = st['bass']
        b = s.ch(bi, 104, 64)
        hits = bp if lvl == 2 else [q for q in bp if q[0] in (0, L / 2)] or bp[:1]
        if lvl == 1 and i < n // 2 and st['strings'] == 2:
            hits = hits[:1]
        if lvl:
            for off, d, iv in hits:
                r, pcs, bs = at(i, off)
                up = iv if iv in (0, 12) or (bs + iv) % 12 in pcs else 0
                s.add(b, x + off, d, near(bs, 41) + up, h(92 if lvl == 2 else 80))
        if st.get('arp'):
            c = s.ch(st['arp'] if st['arp'] != 'gayageum' or 'gayageum' not in inst.values() else 'harp', 78, 42)
            pat = [0, 2, 3, 4, 3, 2] if L != 4 else [0, 2, 3, 4, 5, 4, 3, 2]
            for k in range(int(L * 2)):
                r, pcs, bs = at(i, k / 2)
                vs = voicing(pcs, 55, 79)
                s.add(c, x + k / 2, 1.1, vs[min(pat[k % len(pat)], len(vs) - 1)], h((58 if lvl == 0 else 48 if lvl == 1 else 52) - (10 if k % 2 else 0)))
        ci, cp = st['comp']
        c = s.ch(ci, 82, 84)
        for k, (off, d) in enumerate(cp if lvl == 2 or len(cp) < 5 else cp[::2]):
            r, pcs, bs = at(i, off)
            for q, m in enumerate(voicing(pcs, 56, 73)[:4]):
                s.add(c, x + off + (.02 * q if d > 1 else 0), d, m, h((74 if lvl == 2 else 54) - (0 if k % 2 == 0 else 8)))
        if st['strings'] and lvl and (lvl == 2 or i >= n // 2):
            c = s.ch('strings', 70 if st['strings'] == 1 else 80, 52)
            t = 0
            for sy, l in o['ch'][i % n]:
                for m in voicing(chord(sy)[1], 60 if lvl == 2 else 55, 76 if lvl == 2 else 67)[:4]:
                    s.add(c, x + t, l * 1.01, m, h(72 if lvl == 2 else 46))
                t += l
        if st.get('brass') and lvl == 2 and i % 4 == 3:
            c = s.ch('brass', 76, 92)
            for off in (L - 1.5, L - 1):
                for m in voicing(at(i, off)[1], 60, 72)[:3]:
                    s.add(c, x + off, .3, m, h(82))
        if st.get('pizz') and lvl:
            c = s.ch('pizz', 84, 34)
            for off in (0, 1.5, 2.5):
                vs = voicing(at(i, off)[1], 67, 84)
                s.add(c, x + off, .3, vs[(i + int(off)) % len(vs)], h(66))
        if lvl:
            last = i == n - 1 and lvl == 1
            for dr, pat in st['full' if lvl == 2 else 'soft'].items():
                for k, chh in enumerate(pat):
                    if chh == '.' or (last and k * step >= L - 1):
                        continue
                    s.add(9, x + k * step, .1, HO if chh == 'o' else dr, h(VEL.get(chh, 80)))
            if last and st['full']:
                for k, d in enumerate((S, T1, T2, T3) if L != 6 else (T1, T2)):
                    s.add(9, x + L - 1 + k * (.25 if L != 6 else .5), .1, d, h(74 + 8 * k))
            if lvl == 2 and i in (0, n // 2) and st['full']:
                s.add(9, x, .1, CR, h(86))

    for j in range(INTRO):
        band(j * L, j + n - INTRO, 0)
    for p in (0, 1):
        base = (INTRO + p * n) * L
        prev = None
        for syl, b, d, m, name, bi in ev:
            who = singer_at(o, bi) or list(leads)[0]
            if song['id'] == 'kangrim' and 'crowd' in leads and ((bi in (1, 3) and b - bi * L >= 3) or bi == n - 1):
                who = 'crowd'
            sing(s, leads[who], inst[who], base + b, d, m, h(112 if p else 104, 3), prev)
            prev = m
        for i in range(n):
            band(base + i * L, i, 1 + p)
    end = (INTRO + 2 * n) * L
    r, pcs, bs = chord(o['ch'][-1][-1][0])
    c = s.ch(st['comp'][0], 82, 84)
    for q, m in enumerate([near(bs, 41)] + voicing(pcs, 60, 74)[:4]):
        s.add(c, end + .04 * q, L, m, 62)
    s.add(9, end, .1, K, 70)
    return s, set(leads.values()), end + L


def render(mid, out, seconds=None):
    wav = out.replace('.mp3', '.wav')
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', '44100', '-F', wav, SF, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if out.endswith('.mp3'):
        fade = f',atrim=0:{seconds:.2f},afade=t=out:st={seconds - 1.2:.2f}:d=1.2' if seconds else ''
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', f'loudnorm=I=-16:TP=-1.5:LRA=11{fade}', '-ar', '44100', '-b:a', '96k', out], check=True)
        os.remove(wav)


if __name__ == '__main__':
    work = sys.argv[1]
    os.makedirs(work, exist_ok=True)
    os.chdir(work)
    only = sys.argv[2:]
    for song in NEW:
        for o in song['options']:
            tag = f"{song['id']}-{o['id']}"
            if only and tag not in only:
                continue
            s, lead, beats = build(song, o)
            s.write(tag + '.mid')
            s.write(tag + '_tune.mid', only=lead)
            render(tag + '.mid', tag + '.mp3', beats * 60 / o['bpm'] + 1.5)
            render(tag + '_tune.mid', tag + '_tune.wav')
            print(tag, f"{beats * 60 / o['bpm']:.0f}s", ', '.join(v[0] for v in s.prog.values()))
