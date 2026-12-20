#!/usr/bin/env python3
"""King for All trailer builder. usage: build.py SRC_DIR OUT.mp4 [--vertical]
SRC_DIR holds NN.mp4 (Midjourney clip) or NN.png/jpg (still, gets a slow push) for shots 01..24, plus fonts/."""
import sys, os, subprocess, json
from PIL import Image, ImageDraw, ImageFont
SRC, OUT = sys.argv[1], sys.argv[2]
V = '--vertical' in sys.argv
W, H = (1080, 1920) if V else (1920, 1080)
FPS = 24
FD = os.path.join(SRC, 'fonts')
F_IT = os.path.join(FD, 'CormorantGaramond-Italic.ttf')
F_RG = os.path.join(FD, 'CormorantGaramond.ttf')
F_CAP = os.path.join(FD, 'Cinzel.ttf')
F_KO = os.path.join(FD, 'NanumMyeongjo-ExtraBold.ttf')
INK = (237, 230, 214)
TMP = os.path.join(os.path.dirname(os.path.abspath(OUT)), '_tmp_' + ('v' if V else 'h'))
os.makedirs(TMP, exist_ok=True)

# (kind, dur, payload, fade) ; kind: card | shot ; fade: dip time in/out (0 = hard cut)
T = [
 ('card', 2.6, ['Before there were kingdoms,'], .5),
 ('shot', 4.2, ('01', None), .5),
 ('card', 2.2, ['the gods came down.'], .4),
 ('shot', 3.2, ('02', None), .35),
 ('shot', 3.2, ('03', None), .35),
 ('card', 3.2, ['Their children shot down suns', 'and crossed rivers on the backs of turtles.'], .4),
 ('shot', 2.8, ('04', None), .3),
 ('shot', 3.2, ('05', None), .3),
 ('card', 2.6, ['Their heirs built three kingdoms.'], .4),
 ('shot', 4.0, ('06', ('SILLA', 'a queen no one wanted')), .35),
 ('shot', 4.0, ('07', ('BAEKJE', 'a king who rules with stories')), .35),
 ('shot', 4.0, ('08', ('GOGURYEO', 'a general who takes it by the sword')), .35),
 ('card', 2.2, ['One star in the east.'], .4),
 ('shot', 3.4, ('09', None), .35),
 ('card', 2.8, ['Only one can be', 'King for All.'], .4),
 ('shot', 2.1, ('10', None), .25),
 ('shot', 2.1, ('11', None), 0),
 ('shot', 2.3, ('12', None), .25),
 ('card', 2.4, ['Then the empire came for all three.'], .35),
 ('shot', 2.6, ('13', None), .25),
 ('shot', 2.2, ('14', None), 0),
 ('shot', 1.6, ('15', None), 0),
 ('shot', 1.6, ('16', None), 0),
 ('shot', 1.6, ('17', None), 0),
 ('shot', 1.9, ('18', None), .25),
 ('card', 2.3, ['Five thousand against fifty thousand.'], .3),
 ('shot', 1.8, ('19', None), .2),
 ('shot', 1.8, ('20', None), 0),
 ('shot', 1.8, ('21', None), 0),
 ('shot', 2.4, ('22', None), .3),
 ('shot', 4.2, ('23', ('', 'Were you a king,', 'or a storyteller?')), .5),
 ('title', 4.4, None, .6),
 ('shot', 4.4, ('24', ('', 'A country is a story.')), .6),
 ('card', 2.8, ['kingforall.com'], .6),
]

def font(p, s): return ImageFont.truetype(p, s)
def setw(f, wght):
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f

def text_png(lines, path, big=False, caps=None, center=True, small_sub=None):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    sz = int((74 if not V else 66) * (1.0))
    fi = setw(font(F_IT, sz), 500)
    blocks = []
    if caps:
        fc = setw(font(F_CAP, 44 if not V else 40), 500)
        blocks.append((caps, fc, 18))
    for l in lines: blocks.append((l, fi, 6))
    # wrap for vertical
    hs = []
    for t, f, gap in blocks:
        bb = d.textbbox((0, 0), t, font=f); hs.append((bb[2]-bb[0], bb[3]-bb[1], bb[1]))
    total = sum(h for _, h, _ in hs) + sum(g for _, _, g in blocks)
    y = (H - total) // 2 if center else int(H * (0.80 if not V else 0.70)) - total // 2
    if not center:
        g = Image.new('L', (1, 256)); [g.putpixel((0, k), int(190 * (k / 255) ** 1.6)) for k in range(256)]
        g = g.resize((W, int(H * (0.42 if not V else 0.5))));
        band = Image.new('RGBA', g.size, (0, 0, 0, 255)); band.putalpha(g)
        im.alpha_composite(band, (0, H - g.size[1])); d = ImageDraw.Draw(im)
    for (t, f, gap), (w, h, off) in zip(blocks, hs):
        x = (W - w) // 2
        if not center:  # soft shadow for overlay text
            sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
            sd.text((x+2, y-off+3), t, font=f, fill=(0, 0, 0, 255)); 
            from PIL import ImageFilter
            im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(6))); d = ImageDraw.Draw(im)
        if f is blocks[0][1] and caps:
            # letterspaced caps
            sp = 10; cw = sum(d.textlength(c, font=f) + sp for c in t) - sp; x = (W - cw) // 2
            for c in t:
                d.text((x, y - off), c, font=f, fill=INK + (255,)); x += d.textlength(c, font=f) + sp
        else:
            d.text((x, y - off), t, font=f, fill=INK + (255,))
        y += h + gap
    im.save(path)

def wrap_for_vertical(lines):
    if not V: return lines
    out = []
    f = setw(font(F_IT, 66), 500); d = ImageDraw.Draw(Image.new('RGB', (1, 1)))
    for l in lines:
        if d.textlength(l, font=f) < W * 0.86: out.append(l); continue
        words = l.split(); cur = ''
        for w_ in words:
            t = (cur + ' ' + w_).strip()
            if d.textlength(t, font=f) < W * 0.86: cur = t
            else: out.append(cur); cur = w_
        out.append(cur)
    return out

def title_png(path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 255)); d = ImageDraw.Draw(im)
    fc = setw(font(F_CAP, 118 if not V else 96), 600)
    fk = font(F_KO, 60 if not V else 54)
    t = 'KING FOR ALL'; sp = 22
    cw = sum(d.textlength(c, font=fc) + sp for c in t) - sp
    x = (W - cw) / 2; y = H / 2 - 110
    for c in t: d.text((x, y), c, font=fc, fill=INK); x += d.textlength(c, font=fc) + sp
    k = '삼한왕검'; kw = d.textlength(k, font=fk); d.text(((W - kw) / 2, H / 2 + 75), k, font=fk, fill=(190, 158, 98))
    im.convert('RGB').save(path)

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(' '.join(cmd)); print(r.stderr[-3000:]); sys.exit(1)

def find_src(n):
    for ext in ('mp4', 'mov', 'webm', 'png', 'jpg', 'jpeg', 'webp'):
        p = os.path.join(SRC, f'{n}.{ext}')
        if os.path.exists(p): return p
    raise SystemExit(f'missing source for shot {n}')

cover = f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}"
segs = []
for i, (kind, dur, pl, fade) in enumerate(T):
    seg = os.path.join(TMP, f'seg{i:02d}.mp4'); nfr = int(round(dur * FPS))
    fades = ''
    if fade: fades = f",fade=t=in:st=0:d={fade},fade=t=out:st={dur-fade:.3f}:d={fade}"
    if kind in ('card', 'title'):
        png = os.path.join(TMP, f'card{i:02d}.png')
        if kind == 'title': title_png(png)
        else:
            bg = Image.new('RGB', (W, H), (0, 0, 0)); tp = png + '.t.png'
            text_png(wrap_for_vertical(pl), tp); bg.paste(Image.open(tp), (0, 0), Image.open(tp)); bg.save(png)
        run(['ffmpeg', '-y', '-loop', '1', '-framerate', str(FPS), '-i', png, '-t', f'{dur}',
             '-vf', f"format=yuv420p{fades}", '-r', str(FPS), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', seg])
    else:
        n, ov = pl; src = find_src(n)
        if src.endswith(('png', 'jpg', 'jpeg', 'webp')):
            # slow push-in on a still (animatic mode)
            z = f"zoompan=z='1+0.05*on/{nfr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={nfr}:s={W}x{H}:fps={FPS}"
            vf = f"scale={W*2}:{H*2}:force_original_aspect_ratio=increase:flags=lanczos,crop={W*2}:{H*2},{z},format=yuv420p{fades}"
            inp = ['-loop', '1', '-framerate', str(FPS), '-i', src]
        else:
            # Midjourney clip: skip the first 0.25 s (it often holds the still), slow it to 85% for weight
            vf = f"setpts=PTS/0.85,{cover},fps={FPS},format=yuv420p{fades}"
            inp = ['-ss', '0.25', '-i', src]
        extra = []
        if ov:
            caps = ov[0] or None; lines = [l for l in ov[1:]]
            if len(lines) == 2 and not caps:  # two-beat text (Kangrim): first line, then second
                a = os.path.join(TMP, f'ov{i:02d}a.png'); b = os.path.join(TMP, f'ov{i:02d}b.png')
                text_png(wrap_for_vertical([lines[0]]), a, center=False); text_png(wrap_for_vertical([lines[1]]), b, center=False)
                half = dur / 2
                fc = (f"[0:v]{vf}[bg];[1:v]format=rgba,fade=t=in:st=0.3:d=0.4:alpha=1,fade=t=out:st={half-0.3:.2f}:d=0.3:alpha=1[ta];"
                      f"[2:v]format=rgba,fade=t=in:st={half:.2f}:d=0.4:alpha=1,fade=t=out:st={dur-0.6:.2f}:d=0.4:alpha=1[tb];"
                      f"[bg][ta]overlay=shortest=1[m];[m][tb]overlay=shortest=1,format=yuv420p")
                extra = ['-loop', '1', '-framerate', str(FPS), '-i', a, '-loop', '1', '-framerate', str(FPS), '-i', b]
            else:
                a = os.path.join(TMP, f'ov{i:02d}.png'); text_png(wrap_for_vertical(lines), a, caps=caps, center=False)
                fc = (f"[0:v]{vf}[bg];[1:v]format=rgba,fade=t=in:st=0.35:d=0.5:alpha=1,fade=t=out:st={dur-0.7:.2f}:d=0.45:alpha=1[ta];"
                      f"[bg][ta]overlay=shortest=1,format=yuv420p")
                extra = ['-loop', '1', '-framerate', str(FPS), '-i', a]
            run(['ffmpeg', '-y'] + inp + extra + ['-filter_complex', fc, '-t', f'{dur}', '-r', str(FPS), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', seg])
        else:
            run(['ffmpeg', '-y'] + inp + ['-vf', vf, '-t', f'{dur}', '-r', str(FPS), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', seg])
    segs.append(seg)

lst = os.path.join(TMP, 'list.txt')
open(lst, 'w').write(''.join(f"file '{s}'\n" for s in segs))
run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT])
print('done', OUT, sum(t[1] for t in T), 's')
