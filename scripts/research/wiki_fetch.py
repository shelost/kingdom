"""Stage 1 of the place research: for each id in place-titles.json, resolve the English and Korean Wikipedia
articles in batches, then read Wikidata for the official website (P856), main image (P18), Commons category (P373),
UNESCO id (P757), coordinates (P625). Writes the raw findings to the file named by argv[1].
Public MediaWiki / Wikidata APIs only, batched (50 titles a request), with a descriptive User-Agent."""
import json, sys, time, urllib.parse, urllib.request
UA = 'KingForAllWiki/1.0 (a Korean-history wiki; place research)'
def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            time.sleep(2 + 3 * i)
    raise RuntimeError(url)
def wp(lang, titles):
    out = {}
    for i in range(0, len(titles), 40):
        chunk = titles[i:i + 40]
        u = f'https://{lang}.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'titles': '|'.join(chunk), 'redirects': 1, 'prop': 'pageprops|info|extracts', 'ppprop': 'wikibase_item', 'inprop': 'url', 'exintro': 1, 'explaintext': 1, 'exsentences': 2, 'exlimit': 'max', 'format': 'json'})
        d = get(u)['query']
        redir = {r['from']: r['to'] for r in d.get('redirects', [])}
        norm = {r['from']: r['to'] for r in d.get('normalized', [])}
        pages = {p['title']: p for p in d['pages'].values() if 'missing' not in p}
        for t in chunk:
            t2 = redir.get(norm.get(t, t), norm.get(t, t))
            p = pages.get(t2)
            if p:
                out[t] = {'title': p['title'], 'url': p['fullurl'], 'qid': p.get('pageprops', {}).get('wikibase_item'), 'extract': p.get('extract', '')}
        time.sleep(0.5)
    return out
def wd(qids):
    out = {}
    for i in range(0, len(qids), 40):
        chunk = qids[i:i + 40]
        u = 'https://www.wikidata.org/w/api.php?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(chunk), 'props': 'claims|labels', 'languages': 'en|ko', 'format': 'json'})
        for q, e in get(u)['entities'].items():
            c = e.get('claims', {})
            def val(p):
                try: return [x['mainsnak']['datavalue']['value'] for x in c.get(p, []) if 'datavalue' in x['mainsnak']]
                except KeyError: return []
            out[q] = {'official': val('P856'), 'image': val('P18'), 'category': val('P373'), 'unesco': val('P757'), 'coord': val('P625')[:1], 'label': e.get('labels', {}).get('en', {}).get('value')}
        time.sleep(0.5)
    return out
if __name__ == '__main__':
    m = json.load(open('scripts/research/place-titles.json'))
    en = wp('en', sorted({v['en'] for v in m.values() if v.get('en')}))
    ko = wp('ko', sorted({v['ko'] for v in m.values() if v.get('ko')}))
    qids = sorted({x['qid'] for d in (en, ko) for x in d.values() if x.get('qid')})
    data = wd(qids)
    res = {}
    for id_, v in m.items():
        r = {'en': en.get(v.get('en')), 'ko': ko.get(v.get('ko'))}
        for k in ('en', 'ko'):
            if r[k] and r[k].get('qid'):
                r[k]['wd'] = data.get(r[k]['qid'])
        res[id_] = r
    json.dump(res, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
    miss = [i for i, r in res.items() if not r['en'] and not r['ko']]
    print('resolved', len(res) - len(miss), 'of', len(res), 'missing', miss)
