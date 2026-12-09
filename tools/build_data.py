#!/usr/bin/env python3
"""
Build the app's bundled data files from public catalogues.
Inputs (downloaded into ../../data by hand or with git):
  - HYG Database v4.1 (astronexus, CC BY-SA 4.0)         hyg/hyg/CURRENT/hygdata_v41.csv
  - OpenNGC (Mattia Verga, CC BY-SA 4.0)                 openngc/database_files/NGC.csv, addendum.csv
  - Wikipedia "List of Messier objects" distances        messier_wiki.csv
  - Stellarium "modern" sky culture (GPL-2.0+)           stel_modern.json  + po/stellarium-skycultures/{de,zh_CN,hi}.po
Outputs (in ../data):
  stars.json           every naked-eye star (mag <= 6.5) + every star within 25 parsecs
  messier.json         all 110 Messier objects with positions, sizes and distances
  constellations.json  88 constellations: line figures and names in 5 languages
Run:  python3 tools/build_data.py /path/to/raw-data
"""
import csv, json, math, re, sys, os
RAW = sys.argv[1] if len(sys.argv) > 1 else '../data'
OUT = os.path.join(os.path.dirname(__file__), '..', 'data')
PC_PER_KLY = 1000 / 3.26156
KMS_PER_PCYR = 977792.2

def fnum(x):
    try: return float(x)
    except: return None

# ---------------- stars ----------------
rows = list(csv.DictReader(open(os.path.join(RAW, 'hyg/hyg/CURRENT/hygdata_v41.csv'))))
GREEK = dict(Alp='α', Bet='β', Gam='γ', Del='δ', Eps='ε', Zet='ζ', Eta='η', The='θ', Iot='ι', Kap='κ', Lam='λ', Mu='μ', Nu='ν',
             Xi='ξ', Omi='ο', Pi='π', Rho='ρ', Sig='σ', Tau='τ', Ups='υ', Phi='φ', Chi='χ', Psi='ψ', Ome='ω')
NEEDED_HIP = {h for c in json.load(open(os.path.join(RAW, 'stel_modern.json')))['constellations'] for line in c['lines'] for h in line}
stars, hipIndex = [], {}
for r in rows:
    d, m = fnum(r['dist']), fnum(r['mag'])
    if r['proper'] == 'Sol' or d is None or d <= 0 or d >= 100000 or m is None: continue
    if not (m <= 6.5 or d <= 25 or (r['hip'] and int(r['hip']) in NEEDED_HIP)): continue
    bayer = r['bayer']
    if bayer:
        g = re.match(r'([A-Za-z]+)(-?\d*)', bayer); bayer = GREEK.get(g.group(1), g.group(1)) + (g.group(2).lstrip('-') and ('¹²³⁴⁵⁶⁷⁸⁹'[int(g.group(2).lstrip('-')) - 1] if g.group(2).lstrip('-').isdigit() and 0 < int(g.group(2).lstrip('-')) < 10 else ''))
    desig = (bayer or r['flam']) and f"{bayer or r['flam']} {r['con']}".strip() or ''
    vx, vy, vz = (round((fnum(r[k]) or 0) * KMS_PER_PCYR, 1) for k in ('vx', 'vy', 'vz'))
    ci = fnum(r['ci'])
    stars.append([
        int(r['hip']) if r['hip'] else 0,
        round(float(r['ra']) * 15, 4), round(float(r['dec']), 4), round(d, 3 if d < 10 else 2 if d < 100 else 1),
        round(m, 2), round(fnum(r['absmag']), 2), round(ci, 3) if ci is not None else 0.65,
        vx, vy, vz, r['con'], r['proper'], desig, r['spect'][:12],
    ])
    if r['hip']: hipIndex[int(r['hip'])] = len(stars) - 1
json.dump({
  'source': 'HYG Database v4.1 (astronexus.com/hyg), CC BY-SA 4.0',
  'fields': ['hip', 'raDeg', 'decDeg', 'distPc', 'mag', 'absMag', 'colorIndexBV', 'vx_kms', 'vy_kms', 'vz_kms', 'con', 'name', 'designation', 'spectralType'],
  'note': 'Velocities are heliocentric equatorial (x toward RA 0h, z toward north celestial pole), km/s.',
  'stars': stars}, open(os.path.join(OUT, 'stars.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('stars', len(stars), 'named', sum(1 for s in stars if s[11]))

# ---------------- Messier ----------------
ngc = list(csv.reader(open(os.path.join(RAW, 'openngc/database_files/NGC.csv')), delimiter=';'))
add = list(csv.reader(open(os.path.join(RAW, 'openngc/database_files/addendum.csv')), delimiter=';'))[1:]
h = ngc[0]; I = {k: h.index(k) for k in h}
byM, byName = {}, {}
for x in ngc[1:] + add:
    byName[x[0]] = x
    if x[I['M']].strip().isdigit(): byM[int(x[I['M']])] = x
byM[102] = byName['NGC5866']
def hms(s, hours):
    p = [float(v) for v in s.replace('+', '').replace('-', '').split(':')]
    val = p[0] + p[1] / 60 + p[2] / 3600
    return val * (15 if hours else 1) * (-1 if s.strip().startswith('-') else 1)
TYPE = [('Supernova remnant', 'snr'), ('Planetary nebula', 'pn'), ('Globular cluster', 'gc'), ('Open cluster', 'oc'),
        ('Dwarf elliptical', 'gxe'), ('Elliptical galaxy', 'gxe'), ('Lenticular', 'gxl'), ('Starburst', 'gxi'), ('Barred Spiral', 'gxb'),
        ('Spiral galaxy', 'gxs'), ('star cloud', 'sc'), ('Optical Double', 'ds'), ('Asterism', 'ds'), ('Diffuse nebula', 'neb'),
        ('nebula', 'neb')]
messier = []
for r in csv.DictReader(open(os.path.join(RAW, 'messier_wiki.csv'))):
    n = int(r['M'][1:]); x = byM[n]
    nums = [float(v) for v in re.findall(r'[\d.]+', r['distance_kly'].replace(',', ''))]
    dist = sum(nums) / len(nums) * PC_PER_KLY
    t = next(code for key, code in TYPE if key.lower() in r['object_type'].lower())
    maj, mi = fnum(x[I['MajAx']]), fnum(x[I['MinAx']])
    messier.append({'m': n, 'ngc': r['NGC'] if r['NGC'] != '—' else '', 'name': r['common_name'] if r['common_name'] != '—' else '',
        'type': t, 'typeText': r['object_type'], 'distPc': round(dist, 1), 'ra': round(hms(x[I['RA']], True), 4), 'dec': round(hms(x[I['Dec']], False), 4),
        'majArcmin': maj, 'minArcmin': mi, 'posAng': fnum(x[I['PosAng']]), 'con': x[I['Const']], 'mag': fnum(r['apparent_magnitude'])})
json.dump({'source': 'Positions & sizes: OpenNGC (CC BY-SA 4.0). Distances & names: Wikipedia, List of Messier objects (Nov 2026).',
           'objects': messier}, open(os.path.join(OUT, 'messier.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('messier', len(messier))

# ---------------- Constellations ----------------
def po(fn):
    d = {}
    if not os.path.exists(fn): return d
    for mm in re.finditer(r'(?:msgctxt "([^"]*)"\n)?msgid "((?:[^"\\]|\\.)*)"\nmsgstr "((?:[^"\\]|\\.)*)"', open(fn, encoding='utf-8').read()):
        ctx, k, v = mm.groups()
        if v: d.setdefault(k, {})[ctx] = v
    return d
PO = {l: po(os.path.join(RAW, f'sc_{l}.po')) for l in ('de', 'zh_CN', 'hi')}
def tr(lang, *keys):
    for k in keys:
        e = PO[lang].get(k)
        if e: return e.get('IAU constellation name') or e.get(None) or next(iter(e.values()))
    return None
# Tamil and Hindi names (Indian rasi / traditional names where they exist, otherwise the meaning).
TAHI = {
 'Aql': ['கழுகு', 'गरुड़'], 'And': ['ஆண்ட்ரோமீடா', 'एंड्रोमेडा'], 'Scl': ['சிற்பி', 'मूर्तिकार'], 'Ara': ['பலிபீடம்', 'वेदी'],
 'Lib': ['துலாம்', 'तुला'], 'Cet': ['திமிங்கிலம்', 'व्हेल'], 'Ari': ['மேஷம்', 'मेष'], 'Sct': ['கேடயம்', 'ढाल'],
 'Pyx': ['திசைகாட்டி', 'कुतुबनुमा'], 'Boo': ['இடையன்', 'चरवाहा'], 'Cae': ['செதுக்கும் உளி', 'छेनी'], 'Cha': ['பச்சோந்தி', 'गिरगिट'],
 'Cnc': ['கடகம்', 'कर्क'], 'Cap': ['மகரம்', 'मकर'], 'Car': ['கப்பல் அடிப்பகுதி', 'नौतल'], 'Cas': ['காசியோப்பியா', 'कैसियोपिया'],
 'Cen': ['செண்டாரஸ்', 'नरतुरंग'], 'Cep': ['செஃபியஸ்', 'सीफ़ियस'], 'Com': ['பெரனிஸின் கூந்தல்', 'बेरेनिस के केश'], 'CVn': ['வேட்டை நாய்கள்', 'शिकारी कुत्ते'],
 'Aur': ['தேரோட்டி', 'सारथी'], 'Col': ['புறா', 'कबूतर'], 'Cir': ['கவராயம்', 'परकार'], 'Crt': ['கிண்ணம்', 'प्याला'],
 'CrA': ['தென் கிரீடம்', 'दक्षिणी मुकुट'], 'CrB': ['வட கிரீடம்', 'उत्तरी मुकुट'], 'Crv': ['காகம்', 'कौआ'], 'Cru': ['திரிசங்கு (தென் சிலுவை)', 'त्रिशंकु (दक्षिणी क्रॉस)'],
 'Cyg': ['அன்னம்', 'हंस'], 'Del': ['ஓங்கில்', 'डॉल्फ़िन'], 'Dor': ['வாள்மீன்', 'तलवार मछली'], 'Dra': ['டிராகன்', 'ड्रैगन'],
 'Nor': ['மூலைமட்டம்', 'गुनिया'], 'Eri': ['எரிடானஸ் நதி', 'एरिडेनस नदी'], 'Sge': ['அம்பு', 'बाण'], 'For': ['உலை', 'भट्ठी'],
 'Gem': ['மிதுனம்', 'मिथुन'], 'Cam': ['ஒட்டகச்சிவிங்கி', 'जिराफ़'], 'CMa': ['பெரிய நாய்', 'बृहत् श्वान'], 'UMa': ['சப்தரிஷி மண்டலம்', 'सप्तर्षि मंडल'],
 'Gru': ['கொக்கு', 'सारस'], 'Her': ['ஹெர்குலிஸ்', 'हरक्यूलिस'], 'Hor': ['கடிகாரம்', 'घड़ी'], 'Hya': ['நீர்ப்பாம்பு', 'जलसर्प'],
 'Hyi': ['சிறு நீர்ப்பாம்பு', 'लघु जलसर्प'], 'Ind': ['இண்டஸ்', 'इंडस'], 'Lac': ['பல்லி', 'छिपकली'], 'Mon': ['ஒற்றைக்கொம்பன்', 'एकशृंगी'],
 'Lep': ['முயல்', 'शशक'], 'Leo': ['சிம்மம்', 'सिंह'], 'Lup': ['ஓநாய்', 'भेड़िया'], 'Lyn': ['சிவிங்கிப்பூனை', 'बनबिलाव'],
 'Lyr': ['யாழ்', 'वीणा'], 'Ant': ['காற்று இறைப்பான்', 'वायु पंप'], 'Mic': ['நுண்ணோக்கி', 'सूक्ष्मदर्शी'], 'Mus': ['ஈ', 'मक्खी'],
 'Oct': ['எண்மக்கருவி', 'अष्टांशक'], 'Aps': ['சொர்க்கப் பறவை', 'स्वर्ग पक्षी'], 'Oph': ['பாம்பு பிடாரன்', 'सर्पधारी'], 'Ori': ['மிருகசீரிடம் (ஓரியன்)', 'मृग (ओरायन)'],
 'Pav': ['மயில்', 'मयूर'], 'Peg': ['பெகாசஸ்', 'पेगासस'], 'Pic': ['ஓவியரின் சட்டம்', 'चित्रफलक'], 'Per': ['பெர்சியஸ்', 'पर्सियस'],
 'Equ': ['குட்டிக் குதிரை', 'अश्वक'], 'CMi': ['சிறிய நாய்', 'लघु श्वान'], 'LMi': ['சிறிய சிங்கம்', 'लघु सिंह'], 'Vul': ['நரி', 'लोमड़ी'],
 'UMi': ['சிறு கரடி', 'लघु सप्तर्षि'], 'Phe': ['பீனிக்ஸ்', 'फ़ीनिक्स'], 'Psc': ['மீனம்', 'मीन'], 'PsA': ['தென் மீன்', 'दक्षिण मीन'],
 'Vol': ['பறக்கும் மீன்', 'उड़न मछली'], 'Pup': ['கப்பல் பின்பகுதி', 'नौपृष्ठ'], 'Ret': ['வலைக்கண்ணி', 'जालिका'], 'Sgr': ['தனுசு', 'धनु'],
 'Sco': ['விருச்சிகம்', 'वृश्चिक'], 'Ser': ['பாம்பு', 'सर्प'], 'Sex': ['செக்ஸ்டன்ட்', 'षष्ठक'], 'Men': ['மேசை மலை', 'मेज़ पर्वत'],
 'Tau': ['ரிஷபம்', 'वृषभ'], 'Tel': ['தொலைநோக்கி', 'दूरबीन'], 'Tuc': ['டூக்கான்', 'टूकन'], 'Tri': ['முக்கோணம்', 'त्रिकोण'],
 'TrA': ['தென் முக்கோணம்', 'दक्षिण त्रिकोण'], 'Aqr': ['கும்பம்', 'कुंभ'], 'Vir': ['கன்னி', 'कन्या'], 'Vel': ['பாய்மரம்', 'पाल'],
}
st = json.load(open(os.path.join(RAW, 'stel_modern.json')))
cons, missing = [], set()
for c in st['constellations']:
    ab = c['id'].split()[-1]; cn = c['common_name']; en = cn.get('english') or cn['native']
    segs = []
    for line in c['lines']:
        idx = [hipIndex.get(h) for h in line]
        for a, b in zip(idx, idx[1:]):
            if a is not None and b is not None: segs.append([a, b])
        missing |= {h for h, i in zip(line, idx) if i is None}
    names = [en, TAHI[ab][0], TAHI[ab][1], tr('de', en, cn['native']) or en, tr('zh_CN', en, cn['native']) or en]
    cons.append({'abbr': ab, 'latin': cn['native'], 'names': names, 'segments': segs})
json.dump({'source': 'Line figures: Stellarium "modern" sky culture (GPL-2.0+). German & Chinese names: Stellarium translations.',
           'constellations': cons}, open(os.path.join(OUT, 'constellations.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('constellations', len(cons), 'segments', sum(len(c['segments']) for c in cons), 'missing HIP', len(missing))
