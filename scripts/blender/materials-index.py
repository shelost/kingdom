"""
The index for the hall of materials (src/lib/stage/build/materialHall.ts): every material the stage
uses, from two sources.

  1. Baked in Blender: every material in every glb under static/models. Its colour map (and normal map,
     if it has one) is cut down to a 256 px swatch under static/models/materials/, with its mean colour,
     metalness and roughness. Materials of one name across models (the ships' `hull_baked`, the
     people's `*.jacket`) are one kind, and the hall shows one ball for each kind, listing every model
     that uses it.
  2. Made in code: the relic materials every hall's makers share (RelicMats and CrownMats in
     src/lib/stage/build/relicModels.ts and crownModels.ts), each with its doc comment.

Writes src/lib/data/materials.json. Run with the system python (PIL), not Blender:

    python3 scripts/blender/materials-index.py
"""
import glob
import hashlib
import io
import json
import os
import re
import struct

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'static/models/materials')
OUT_JSON = os.path.join(ROOT, 'src/lib/data/materials.json')
SW = 256

# the family each kind belongs to, by the first word in its name that says so (order matters)
FAMILIES = [
	('metal', 'gold gilt bronze iron silver steel spangle pommel ring tack blade chamfron lamellar verdigris patina garnet'),
	('lacquer', 'lacquer redlac greenlac paint dancheong redwall vermilion sculpt band dark'),
	('wood', 'timber wood deck hull mast oar rafter batten lattice door panel column bracket lintel rail gable quiver'),
	('stone', 'stone granite tile brick mortar paving pave rubble earth ground plaster lime wall roof ridge chimi soffit jade pearl glass base core hole inside lantern'),
	('cloth', 'silk cloth po baji gauze sail headband hallakgungi underwear robe pennant banner rope cord mat paper parasol leather plume velvet feather quill pad bale plum jacket pants trousers boots belt cap trim knot skirt wraps crimson shield saddle drum edging'),
	('body', 'skin eye hair lash teeth tongue neck body eyebrow braid short high horse mane'),
	('nature', 'bloom petal leaf plant water'),
]
KO = {
	'gold': '금', 'gilt': '금동', 'giltBronze': '금동', 'bronze': '청동', 'iron': '쇠', 'silver': '은', 'steel': '강철', 'blade': '칼날',
	'jade': '옥', 'silk': '비단', 'velvet': '벨벳', 'lacquer': '옻칠', 'wood': '나무', 'timber': '목재', 'stone': '돌', 'granite': '화강암',
	'tile': '전돌·기와', 'tileRoof': '지붕 기와', 'brick': '벽돌', 'mortar': '회반죽', 'paving': '포석', 'pave': '포석', 'plaster': '회벽',
	'lime': '석회벽', 'roof': '지붕', 'ridge': '용마루', 'chimi': '치미', 'soffit': '처마 밑', 'deck': '갑판', 'hull': '선체', 'mast': '돛대',
	'oar': '노', 'sail': '돛', 'rope': '밧줄', 'cord': '끈', 'rafter': '서까래', 'batten': '살', 'lattice': '창살', 'door': '문', 'panel': '판벽',
	'column': '기둥', 'bracket': '공포', 'lintel': '창방', 'rail': '난간', 'gable': '박공', 'banner': '깃발', 'pennant': '깃발', 'paint': '채색',
	'dancheong': '단청', 'redlac': '붉은 칠', 'greenlac': '녹색 칠', 'redwall': '붉은 벽', 'leather': '가죽', 'plume': '깃털 장식',
	'feather': '깃털', 'paper': '종이', 'parasol': '일산', 'mat': '자리', 'skin': '피부', 'eye': '눈', 'hair': '머리카락', 'lash': '속눈썹',
	'teeth': '이', 'tongue': '혀', 'neck': '목', 'body': '몸', 'eyebrow': '눈썹', 'braid': '땋은 머리', 'jacket': '저고리', 'pants': '바지',
	'baji': '바지', 'trousers': '바지', 'boots': '신', 'belt': '띠', 'cap': '모자', 'trim': '선단', 'knot': '매듭', 'skirt': '치마',
	'po': '포', 'robe': '포', 'gauze': '사(紗)', 'headband': '머리띠', 'underwear': '속옷', 'pearl': '진주', 'stoneware': '경질토기',
	'earth': '흙', 'ground': '땅', 'rubble': '잡석', 'wall': '벽', 'core': '심', 'bloom': '꽃', 'horse': '말', 'mane': '갈기',
	'saddle': '안장', 'chamfron': '말머리 가리개', 'lamellar': '찰갑', 'spangle': '영락', 'lantern': '등', 'glass': '유리',
	'garnet': '석류석', 'verdigris': '녹청', 'patina': '녹청', 'steel': '강철', 'quill': '깃대', 'vermilion': '주칠', 'shield': '방패',
	'hallakgungi': '할락궁이', 'drum': '북', 'wraps': '감발', 'crimson': '진홍', 'edging': '가선', 'pad': '깔개', 'bale': '짐', 'quiver': '전통', 'band': '띠 칠', 'dark': '검은 칠', 'plum': '자줏빛 깃털', 'rodin': '조소 재질', 'grip': '손잡이 감개', 'pheasant': '꿩 깃털', 'rooster': '닭 깃털', 'paljuryeong': '팔주령', 'rust': '녹슨 쇠', 'blued': '청강', 'grey': '쇠',
}


def words(name):
	"""camelCase, dots, dashes and digits apart, lower-cased."""
	s = re.sub(r'([a-z])([A-Z])', r'\1 \2', name)
	return [w.lower() for w in re.split(r'[^A-Za-z]+', s) if w]


def family(name):
	ws = words(name)
	for fam, keys in FAMILIES:
		ks = keys.split()
		if any(w == k or w.startswith(k) for w in ws for k in ks):
			return fam
	return 'other'


def title(name):
	ws = words(name)
	return ' '.join(ws).capitalize() if ws else name


def korean(name):
	if name in KO:
		return KO[name]
	ws = words(name)
	got = [KO[w] for w in ws if w in KO]
	if got:
		return ' '.join(got)
	for k, v in KO.items():
		if any(w.startswith(k.lower()) for w in ws):
			return v
	return '재질'


def kind_of(name, folder):
	"""One kind per material name: drop the bake suffix and Blender's .001, and a person's prefix."""
	k = name or 'material'
	k = re.sub(r'\.\d+$', '', k)
	k = re.sub(r'_baked$', '', k)
	if '.' in k:  # elder.jacket, gyebek.lamellar: the cast's own pieces of dress, kind by what they are
		k = k.split('.', 1)[1]
	k = re.sub(r'\d+$', '', k)  # eyebrow002, short04
	k = k.replace('-hall', '').replace('-q', '')
	return k


def glb(path):
	b = open(path, 'rb').read()
	n = struct.unpack('<I', b[12:16])[0]
	j = json.loads(b[20:20 + n])
	off = 20 + n
	bin_ = b''
	if off < len(b):
		ln = struct.unpack('<I', b[off:off + 4])[0]
		bin_ = b[off + 8:off + 8 + ln]
	return j, bin_


def image_bytes(j, bin_, tex_index):
	if tex_index is None:
		return None
	t = j['textures'][tex_index]
	src = t.get('source')
	for ext in ('EXT_texture_webp', 'KHR_texture_basisu'):
		src = t.get('extensions', {}).get(ext, {}).get('source', src)
	if src is None:
		return None
	im = j['images'][src]
	if 'bufferView' not in im:
		return None
	bv = j['bufferViews'][im['bufferView']]
	o = bv.get('byteOffset', 0)
	return bin_[o:o + bv['byteLength']]


def swatch(data, tag, normal=False):
	im = Image.open(io.BytesIO(data))
	im = im.convert('RGB')
	mean = [c / 255 for c in im.resize((1, 1), Image.BOX).getpixel((0, 0))]
	im = im.resize((SW, SW), Image.LANCZOS)
	h = hashlib.sha1(data).hexdigest()[:10]
	name = f'{h}{"-n" if normal else ""}.webp'
	path = os.path.join(OUT_DIR, name)
	if not os.path.exists(path):
		im.save(path, 'WEBP', quality=82 if not normal else 88, method=6)
	return f'/models/materials/{name}', mean


def code_materials():
	out = []
	for f, ty in (('src/lib/stage/build/crownModels.ts', 'CrownMats'), ('src/lib/stage/build/relicModels.ts', 'RelicMats')):
		src = open(os.path.join(ROOT, f)).read()
		m = re.search(r'export type ' + ty + r' = (?:\w+ & )?\{(.*?)\n\};', src, re.S)
		if not m:
			continue
		body = m.group(1)
		for doc, key, typ in re.findall(r'(?:/\*\*\s*(.*?)\s*\*/\s*)?\n\t(\w+): THREE\.(\w+);', body, re.S):
			if 'Material' not in typ:
				continue
			out.append({'key': key, 'note': re.sub(r'\s*\n\s*\*?\s*', ' ', doc).strip(), 'type': typ, 'file': f})
	return out


def main():
	os.makedirs(OUT_DIR, exist_ok=True)
	kinds = {}
	for path in sorted(glob.glob(os.path.join(ROOT, 'static/models/**/*.glb'), recursive=True)):
		rel = os.path.relpath(path, os.path.join(ROOT, 'static'))
		folder = rel.split('/')[1]
		if folder == 'materials':
			continue
		j, bin_ = glb(path)
		for mat in j.get('materials', []):
			k = kind_of(mat.get('name'), folder)
			pbr = mat.get('pbrMetallicRoughness', {})
			model = {'glb': '/' + rel, 'material': mat.get('name')}
			# one kind per id: names that differ only in case or punctuation (Eye, eye) are one material
			kid = 'mat-' + re.sub(r'[^a-z0-9]+', '-', k.lower()).strip('-')
			e = kinds.get(kid)
			if e is None:
				e = kinds[kid] = {'id': kid, 'key': k, 'baked': True, 'models': []}
			e['models'].append(model)
			if 'map' in e:
				continue
			col = pbr.get('baseColorFactor', [1, 1, 1, 1])
			e['metal'] = round(pbr.get('metallicFactor', 1), 3)
			e['rough'] = round(pbr.get('roughnessFactor', 1), 3)
			data = image_bytes(j, bin_, pbr.get('baseColorTexture', {}).get('index'))
			if data:
				try:
					e['map'], mean = swatch(data, k)
					col = [col[i] * mean[i] for i in range(3)]
				except Exception as err:  # an image PIL cannot read stays a flat colour
					print('[materials] no swatch for', k, err)
			e['color'] = [round(c, 4) for c in col[:3]]
			# the bake's roughness (G) and metalness (B) maps, averaged into the factors they scale
			mr = image_bytes(j, bin_, pbr.get('metallicRoughnessTexture', {}).get('index'))
			if mr:
				try:
					px = Image.open(io.BytesIO(mr)).convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
					# an all-black map is a bake that came out empty (bkit's Non-Color bug), not a mirror: keep the factors
					if px[1] > 3:
						e['rough'] = round(e['rough'] * px[1] / 255, 3)
						e['metal'] = round(e['metal'] * px[2] / 255, 3)
				except Exception:
					pass
			ndata = image_bytes(j, bin_, mat.get('normalTexture', {}).get('index'))
			if ndata:
				try:
					e['normal'], _ = swatch(ndata, k, normal=True)
				except Exception:
					pass
			e['emissive'] = mat.get('emissiveFactor') if any(mat.get('emissiveFactor', [0, 0, 0])) else None
	out = []
	for e in sorted(kinds.values(), key=lambda e: (family(e['key']), e['key'].lower())):
		k = e['key']
		e['family'] = family(k)
		e['en'] = title(k)
		e['ko'] = korean(k)
		if not e.get('emissive'):
			e.pop('emissive', None)
		out.append(e)
	for c in code_materials():
		out.append({'id': 'code-' + re.sub(r'([a-z])([A-Z])', r'\1-\2', c['key']).lower(), 'key': c['key'], 'baked': False, 'family': family(c['key']), 'en': title(c['key']), 'ko': korean(c['key']), 'note': c['note'], 'type': c['type'], 'file': c['file']})
	json.dump(out, open(OUT_JSON, 'w'), indent='\t', ensure_ascii=False)
	used = {os.path.basename(e[f]) for e in out for f in ('map', 'normal') if e.get(f)}
	for f in os.listdir(OUT_DIR):
		if f not in used:
			os.remove(os.path.join(OUT_DIR, f))
	size = sum(os.path.getsize(os.path.join(OUT_DIR, f)) for f in os.listdir(OUT_DIR))
	print(f'[materials] {sum(1 for e in out if e["baked"])} baked kinds, {sum(1 for e in out if not e["baked"])} in code; swatches {size // 1024} KB')


main()
