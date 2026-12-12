"""Top Wikipedia hits for each real place, to pick the right article by eye.
   python3 scripts/research/wiki_search.py places.json tombs.json > hits.txt
Uses the public MediaWiki API (en.wikipedia.org). Polite: one request at a time, a descriptive User-Agent."""
import json, sys, time, urllib.parse, urllib.request
UA = 'KingForAllWiki/1.0 (a Korean-history wiki; place research)'
SKIP_KIND = {'realm', 'room'}
def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)
def search(q, n=3):
    u = 'https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'list': 'search', 'srsearch': q, 'srlimit': n, 'format': 'json'})
    return [x['title'] for x in get(u)['query']['search']]
if __name__ == '__main__':
    places = json.load(open(sys.argv[1]))
    tombs = json.load(open(sys.argv[2]))
    rows = [(p['id'], p['name'], p.get('korean') or '', p['side']) for p in places if p['kind'] not in SKIP_KIND]
    rows += [(t['id'], t['en'], t['ko'], t['side']) for t in tombs]
    for id_, name, ko, side in rows:
        q = f"{name} {side if side not in ('other','underworld') else ''}".strip()
        try:
            hits = search(q)
        except Exception as e:
            hits = [f'ERR {e}']
        print(id_, '|', name, '|', ko, '|', ' ; '.join(hits))
        time.sleep(0.15)
