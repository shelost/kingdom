"""Stage 3: choose the photos and write the data the wiki reads.
  python3 scripts/research/build_ground.py select stage1.json stage2.json picks.json thumbsdir
      picks up to 3 photos per place (the Wikidata main image first, then the most used on wiki pages, varied in kind)
      and saves small thumbnails to thumbsdir so they can be looked at before they are kept.
  python3 scripts/research/build_ground.py build stage1.json picks.json rejects.json
      downloads the kept photos at 800 px as webp into static/places/ and writes worlds/king-for-all/map/baked/place-ground.json.
      rejects.json is {"reject": ["id-n", ...], "kind": {"id-n": "reconstruction"}} from looking at the thumbnails (n = the photo's number in picks.json).
Every kept photo keeps its author, licence and Commons page. Nothing is kept that is not freely licensed."""
import json, os, re, sys, time, urllib.request
from io import BytesIO
from PIL import Image
UA = 'KingForAllWiki/1.0 (a Korean-history wiki; place research)'
KIND_RULES = [
    ('replica', re.compile(r'replica|theme park|cultural land|folk village|model of|miniature|reproduc', re.I)),
    ('reconstruction', re.compile(r'reconstruct|restored|restoration|rebuilt', re.I)),
    ('aerial', re.compile(r'aerial|drone|bird.?s.eye|from above|panorama of', re.I)),
    ('ruin', re.compile(r'ruin|remains|excavat|foundation|archaeolog|site of|\bsite\b|ancient wall|fortress wall|stones? wall', re.I)),
]
TEXTS = json.load(open('scripts/research/place-texts.json')) if os.path.exists('scripts/research/place-texts.json') else {}
def kind_of(c):
    blob = c['title'] + ' ' + c['desc']
    for k, rx in KIND_RULES:
        if rx.search(blob): return k
    return 'today'
def clean_title(t):
    t = re.sub(r'^File:', '', t); t = re.sub(r'\.\w+$', '', t)
    return re.sub(r'[_]+', ' ', t).strip()
GENERIC = {'today': '{n} today.', 'ruin': 'The remains of {n}.', 'reconstruction': '{n}: a modern reconstruction.', 'replica': 'A replica of {n}.', 'aerial': '{n} from above.'}
def caption(c, name, kind, override=None):
    """A caption we write ourselves (Commons descriptions are filenames and notes in half a dozen languages);
    review.json's "caption" gives the exact line for a photo where the general one would mislead."""
    return override or GENERIC[kind].format(n=name)
def credit(a):
    a = re.sub(r'\[dead link\]|\(talk\)|\bUser:', '', a or '')
    a = re.sub(r'The original uploader was (.+?) at .*', r'\1', a)
    a = re.sub(r'(Unknown author)+', 'Unknown author', a)
    a = re.sub(r'\s+', ' ', a).strip(' ,;')
    return (a or 'Wikimedia Commons contributor')[:60]
def pick(cands, n=3):
    out, kinds = [], set()
    ranked = sorted(cands, key=lambda c: (-c['main'], -c['uses']))
    for c in ranked:
        if c['w'] < 700: continue
        k = kind_of(c)
        c['_kind'] = k
        # a main image first; then prefer a kind we do not have yet
        if out and k in kinds and len(out) < 2 and any(kind_of(x) not in kinds and x['w'] >= 700 for x in ranked[ranked.index(c) + 1:]):
            continue
        out.append(c); kinds.add(k)
        if len(out) == n: break
    return out
def fetch(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read()
        except Exception:
            time.sleep(3 + 4 * i)
    return None
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'select':
        s2 = json.load(open(sys.argv[3])); out = {}
        os.makedirs(sys.argv[5], exist_ok=True)
        for id_, r in s2.items():
            ps = pick(r['candidates'])
            out[id_] = [{k: c[k] for k in ('title', 'page', 'thumb', 'w', 'h', 'license', 'artist', 'desc', 'date', 'uses', 'main')} | {'kind': c['_kind']} for c in ps]
            for i, c in enumerate(ps):
                p = os.path.join(sys.argv[5], f'{id_}-{i}.jpg')
                if not os.path.exists(p):
                    b = fetch(c['thumb'])
                    if b: Image.open(BytesIO(b)).convert('RGB').resize((400, int(400 * c['h'] / c['w']))).save(p, quality=70)
                    time.sleep(0.4)
        json.dump(out, open(sys.argv[4], 'w'), ensure_ascii=False, indent=1)
        print(sum(len(v) for v in out.values()), 'photos for', sum(1 for v in out.values() if v), 'places')
    else:
        s1 = json.load(open(sys.argv[2])); picks = json.load(open(sys.argv[3])); rev = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}
        rej = set(rev.get('reject', [])); kinds = rev.get('kind', {}); caps = rev.get('caption', {})
        names = {i: (json.load(open('scripts/research/place-names.json')).get(i, i)) for i in s1}
        import shutil; shutil.rmtree('static/places', ignore_errors=True); os.makedirs('static/places', exist_ok=True)
        data = {}
        for id_, r in s1.items():
            links = []
            seen = set()
            def add(kind, label, url=None):
                if (url or label) not in seen:
                    seen.add(url or label); links.append({'kind': kind, 'label': label} | ({'url': url} if url else {}))
            for k in ('en', 'ko'):
                x = r.get(k)
                if not x: continue
                for o in ((x.get('wd') or {}).get('official') or [])[:2]:
                    add('official', re.sub(r'^https?://(www\.)?', '', o).rstrip('/'), o)
            for k, lab, kind in (('en', 'Wikipedia (English)', 'wikipedia'), ('ko', 'Wikipedia (한국어)', 'wikipedia-ko')):
                x = r.get(k)
                if x: add(kind, f"{lab}: {x['title']}", x['url'])
            for k in ('en', 'ko'):
                x = r.get(k); w = (x or {}).get('wd') or {}
                for u in w.get('unesco', [])[:1]: add('unesco', 'UNESCO World Heritage List', f'https://whc.unesco.org/en/list/{u}')
                for c in w.get('category', [])[:1]: add('commons', f'Wikimedia Commons: {c}', 'https://commons.wikimedia.org/wiki/Category:' + c.replace(' ', '_'))
                if x and x.get('qid'): add('wikidata', f"Wikidata {x['qid']}", 'https://www.wikidata.org/wiki/' + x['qid'])
            for t in TEXTS.get(id_, []): add('text', t)
            photos = []
            for i, c in enumerate(picks.get(id_, [])):
                if f'{id_}-{i}' in rej: continue
                c = c | {'kind': kinds.get(f'{id_}-{i}', c['kind'])}
                dst = f'static/places/{id_}-{len(photos) + 1}.webp'
                if not os.path.exists(dst):
                    b = fetch(c['thumb']); time.sleep(0.4)
                    if not b: continue
                    im = Image.open(BytesIO(b)).convert('RGB')
                    if im.size[0] > 800: im = im.resize((800, round(800 * im.size[1] / im.size[0])), Image.LANCZOS)
                    im.save(dst, 'WEBP', quality=72, method=6)
                im = Image.open(dst)
                nm = names[id_]
                photos.append({'src': '/' + dst[len('static/'):], 'w': im.size[0], 'h': im.size[1], 'kind': c['kind'], 'caption': caption(c, nm, c['kind'], caps.get(f'{id_}-{i}')), 'credit': credit(c['artist']), 'license': c['license'], 'url': c['page']})
            if photos or links: data[id_] = {'photos': photos, 'links': links}
        json.dump(data, open('worlds/king-for-all/map/baked/place-ground.json', 'w'), ensure_ascii=False, indent='\t')
        print('places with data', len(data), 'photos', sum(len(v['photos']) for v in data.values()))
