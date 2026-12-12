"""Stage 2: candidate photos per place from Wikimedia Commons.
Reads stage1.json (wiki_fetch.py) and writes candidates.json: for each id, the files of its Commons category (and of
subcategories named replica / reconstruction / model / ruins / restored / excavation), each with licence, author,
description, date, thumbnail URL and how many wiki pages use it (a fair measure of 'the photo people picked').
Only free licences are kept (CC0, CC BY, CC BY-SA, public domain, GFDL with a CC option). Public API, batched."""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
UA = 'KingForAllWiki/1.0 (a Korean-history wiki; place research)'
API = 'https://commons.wikimedia.org/w/api.php'
EXTRAS = json.load(open('scripts/research/place-extra-categories.json'))
KEEP_SUB = re.compile(r'replica|reconstruct|model|ruin|restor|remains|excavat|site|theme park|cultural land|village|exhibit|museum', re.I)
FREE = re.compile(r'^(CC0|CC BY|CC-BY|CC BY-SA|CC-BY-SA|Public domain|PD|GFDL|Attribution)', re.I)
BAD = re.compile(r'NC|ND\b|fair use|non-?commercial|no derivat', re.I)
LAST = [0.0]
def get(params, tries=5):
    u = API + '?' + urllib.parse.urlencode({**params, 'format': 'json'})
    for i in range(tries):
        wait = 1.0 - (time.time() - LAST[0])
        if wait > 0: time.sleep(wait)          # one request a second at most
        LAST[0] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            time.sleep(15 * (i + 1) if e.code == 429 else 3 + 3 * i)
        except Exception:
            time.sleep(3 + 3 * i)
    raise RuntimeError(u)
def members(cat, kind, limit=80):
    d = get({'action': 'query', 'list': 'categorymembers', 'cmtitle': 'Category:' + cat, 'cmtype': kind, 'cmlimit': limit})
    return [m['title'] for m in d['query']['categorymembers']]
def info(titles):
    out = {}
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        try:
            d = get({'action': 'query', 'titles': '|'.join(chunk), 'prop': 'imageinfo|globalusage', 'iiprop': 'url|extmetadata|size|mime', 'iiurlwidth': 800, 'gulimit': 'max'}, tries=3)
        except RuntimeError:
            continue
        for p in d.get('query', {}).get('pages', {}).values():
            ii = (p.get('imageinfo') or [None])[0]
            if not ii or not ii.get('mime', '').startswith('image/') or ii['mime'] == 'image/svg+xml':
                continue
            m = ii.get('extmetadata', {})
            def g(k):
                return re.sub(r'<[^>]+>', '', m.get(k, {}).get('value', '')).strip()
            out[p['title']] = {'title': p['title'], 'page': ii['descriptionurl'], 'thumb': ii.get('thumburl'), 'w': ii['width'], 'h': ii['height'],
                               'license': g('LicenseShortName'), 'artist': g('Artist'), 'credit': g('Credit'), 'desc': g('ImageDescription'), 'date': g('DateTimeOriginal'),
                               'uses': len(p.get('globalusage', []))}
    return out
# places the wiki tells with a modern city or island article: a photo of the city today would not show the Samhan site
LOOSE = {'pyongyang', 'yodong', 'sinseong', 'bisa', 'changan', 'laizhou', 'dengzhou', 'tsukushi', 'mannogun', 'michuhol', 'surabol', 'usan', 'amur', 'liao', 'okjeo', 'dongye', 'nakrang', 'asadal', 'jolbon', 'seongsan', 'sogaya', 'ara', 'daegaya', 'geumgwan', 'yuseong', 'tsushima', 'deokmul', 'ungjin', 'sabi', 'iksan', 'asuka'}
import os
if __name__ == '__main__':
    s1 = json.load(open(sys.argv[1]))
    res = json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
    for id_, r in s1.items():
        if id_ in res:
            continue
        cats, files = [], []
        for k in ('en', 'ko'):
            w = (r.get(k) or {}).get('wd') or {}
            for c in w.get('category', []):
                if c not in cats: cats.append(c)
            for im in w.get('image', []):
                files.append('File:' + im)
        cats += [c for c in EXTRAS.get(id_, []) if c not in cats]
        if id_ in LOOSE:
            # keep only the categories named for the real site, never the city's
            cats = [c for c in EXTRAS.get(id_, [])]
            files = []
        for c in cats:
            try:
                files += members(c, 'file')
                for sc in members(c, 'subcat', 40):
                    name = sc.replace('Category:', '')
                    if KEEP_SUB.search(name):
                        files += members(name, 'file', 25)
            except Exception as e:
                print('cat fail', id_, c, e)
        files = list(dict.fromkeys(files))[:90]
        cand = info(files) if files else {}
        keep = [c for c in cand.values() if FREE.search(c['license']) and not BAD.search(c['license'])]
        main = {'File:' + x for k in ('en', 'ko') for x in (((r.get(k) or {}).get('wd') or {}).get('image', []))}
        for c in keep:
            c['main'] = c['title'] in main
        keep.sort(key=lambda c: (-c['main'], -c['uses']))
        res[id_] = {'cats': cats, 'n': len(files), 'candidates': keep[:14]}
        print(id_, len(files), '->', len(keep), cats[:2], flush=True)
        json.dump(res, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
