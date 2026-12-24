"""Does the sheet match the sketch? Reads the finished files back: every note's syllable, start, pitch and length in the
MusicXML against the MIDI, and the strongest pitch actually sounding in the rendered tune. Usage: check.py WORKDIR."""
import glob
import os
import sys
import wave

import mido
import numpy as np
from music21 import converter, note

from sketch import TPB
from tunes import BAR, INTRO, NEW


def sheet(fn, L):
    out = []
    for m in converter.parse(fn).parts[0].getElementsByClass('Measure'):
        for x in m.notesAndRests:
            if isinstance(x, note.Note):
                if x.tie and x.tie.type != 'start':
                    out[-1][3] += x.quarterLength
                else:
                    out.append([x.lyric, float((m.number - 1) * L + x.offset), x.pitch.midi, x.quarterLength])
    return out


def played(fn):
    t, on, out = 0, {}, []
    for msg in mido.MidiFile(fn).tracks[0]:
        t += msg.time
        if msg.type == 'note_on' and msg.velocity:
            on[msg.channel, msg.note] = t
        elif msg.type == 'note_off':
            a = on.pop((msg.channel, msg.note))
            out.append((a / TPB, msg.note, (t - a) / TPB))
    return sorted(out)


if __name__ == '__main__':
    os.chdir(sys.argv[1])
    wrong = 0
    for song in NEW:
        for o in song['options']:
            tag, L, n = f"{song['id']}-{o['id']}", BAR[o['ts']], len(o['bars'])
            if not glob.glob(tag + '_tune.wav'):
                continue
            sc, md = sheet(tag + '.musicxml', L), played(tag + '_tune.mid')
            ok = 0
            for p in (0, 1):
                for a, b in zip(sc, md[p * len(sc):]):
                    ok += abs(a[1] + (INTRO + p * n) * L - b[0]) < .01 and a[2] == b[1] and abs(a[3] - b[2]) < .3
            w = wave.open(tag + '_tune.wav')
            x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2).mean(1)
            sp, good, bad = 60 / o['bpm'], 0, []
            fr = np.fft.rfftfreq(1 << 16, 1 / 44100)
            for i, (b, m, d) in enumerate(md):
                a = int((b * sp + min(.16, d * sp * .4)) * 44100)
                e = min(int((b + d) * sp * 44100), a + 14000)
                F = np.abs(np.fft.rfft(x[a:e] * np.hanning(e - a), 1 << 16))

                def loud(k):
                    f = 440 * 2 ** ((k - 69) / 12)
                    return sum(F[(fr > f * h * .985) & (fr < f * h * 1.015)].max() / h ** .3 for h in (1, 2, 3, 4))
                best = max(range(m - 6, m + 7), key=loud)
                good += best == m
                if best != m:
                    bad.append((i % len(sc), m, best))
            words = ''.join(a[0] or '' for a in sc)
            exp = ''.join(t[0] for b in o['bars'] for t in b if t[0] not in '-~=')
            fine = ok == len(md) == 2 * len(sc) and good == len(md) and words == exp
            wrong += not fine
            print(tag, 'ok ' if fine else 'LOOK', f'sheet=sketch {ok}/{len(md)}', f'heard {good}/{len(md)}', '' if words == exp else 'WORDS', bad[:5])
    print('to look at:', wrong)
