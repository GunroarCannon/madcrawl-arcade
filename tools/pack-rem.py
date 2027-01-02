# Packs the drawings Rem Psycho's arcade version uses, from a checkout of the original game.
#   python3 tools/pack-rem.py /path/to/rem-psycho
# Writes arcade/img/rog_*.webp and adds their sizes to arcade/sprites.js. No music or sounds are copied.
import sys, os, re, json, glob
from PIL import Image
SRC = os.path.join(sys.argv[1], 'dreamer', 'assets')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'arcade')
CARDS = {'random': 'random', 'sleeptight': 'sleeptight', 'sleeping_dog': 'sleeping_dog', 'cannon': 'cannon', 'hotpotato': 'hotpotato', 'wet': 'wet',
         'idler': 'idler', 'pillow': 'pillow', 'bomb': 'bomb', 'fear': 'fear', 'bedbugs': 'bedbugs', 'hypnos': 'hypnos', 'rem': 'rem', 'meditate': 'meditate',
         'finalfantasy': 'final_fantasy', 'wideawake': 'wideawake', 'nightnight': 'nightnight', 'dreamcatcher': 'dreamcatcher', 'lucidity': 'lucidity',
         'whitewash': 'whitewash', 'doubleattack': 'doubleattack', 'chaos': 'chaos', 'paint': 'paint', 'photoday': 'photo_day', 'firepunch': 'fire_punch'}
def frames(p):
    if os.path.isdir(p):
        fs = [f for f in glob.glob(p + '/*.png') if re.fullmatch(r'\d+', os.path.basename(f)[:-4])]
        return sorted(fs, key=lambda f: int(os.path.basename(f)[:-4]))
    return [p]
JOBS = [('tile', 'tiles/tile2.png', 96), ('warn', 'tiles/warning.png', 96), ('dreamer', 'players/dreamer', 160),
        ('hook', 'bosses/hook/hooker.png', 450), ('hook_face', 'bosses/hook/face.png', 112), ('hook_confident', 'bosses/hook/confident.png', 112), ('hook_dead', 'bosses/hook/dead.png', 112),
        ('yolo_hand', 'bosses/yolo/hand', 450), ('yolo_eye', 'bosses/yolo/eye', 450), ('yolo_black', 'bosses/yolo/black_eye', 450),
        ('moon', 'bosses/moon/moonman.png', 450), ('moon_blow', 'bosses/moon/moonman_blow.png', 450), ('moon_laugh', 'bosses/moon/moonman_laugh.png', 450),
        ('moon_obsessed', 'bosses/moon/moonman_obsessed.png', 450), ('moon_smile', 'bosses/moon/moonman_smile.png', 450),
        ('mecha', 'bosses/mecha', 300), ('mecha_face', 'bosses/mecha_face.png', 50), ('mecha_pain', 'bosses/mecha_face_pain.png', 50), ('mecha_soul', 'bosses/mecha_soul', 110), ('book', 'book2.png', 90), ('fish', 'bosses/fishsticks', 450),
        ('missile', 'missile', 96), ('hand', 'hand', 128), ('explosion', 'explosion', 96), ('kb2', 'kb2', 128), ('kb5000', 'kb5000', 128), ('destructo', 'destructo', 128),
        ('fisharrow', 'fish_arrow', 150), ('cannon', 'cannon', 96), ('cloud1', 'clouds/1.png', 160), ('cloud2', 'clouds/2.png', 160), ('heart', 'hearts/blood_heart', 90),
        ('profile', 'ui/profile.png', 100), ('bomb', 'bomb.png', 80), ('flame', 'setpieces/flame', 90), ('strength', 'setpieces/strength.png', 60), ('bug', 'setpieces/bug.png', 50)]
JOBS += [('fx_' + os.path.basename(f)[:-4], 'tileEffects/' + os.path.basename(f), 96) for f in sorted(glob.glob(SRC + '/tileEffects/*.png'))]
JOBS += [('up_' + s, 'upgrades/%s_up.png' % s, 100) for s in ['accuracy', 'attack', 'defense', 'health', 'speed']]
JOBS += [('c_' + k, 'moves/%s.png' % v, 100) for k, v in CARDS.items()]
spr = {}
for name, rel, h in JOBS:
    fs = frames(os.path.join(SRC, rel)); ims = [Image.open(f).convert('RGBA') for f in fs]
    w0, h0 = ims[0].size; fh = h; fw = max(1, round(w0 * h / h0))
    out = Image.new('RGBA', (len(ims) * (fw + 2), fh), (0, 0, 0, 0))
    for i, im in enumerate(ims): out.paste(im.resize((fw, fh), Image.LANCZOS), (i * (fw + 2), 0))
    out.save(os.path.join(ROOT, 'img', 'rog_%s.webp' % name), 'WEBP', quality=88, method=6)
    spr['rog_' + name] = [len(ims), fw, fh, 'webp']
js = open(os.path.join(ROOT, 'sprites.js'), encoding='utf8').read()
m = re.match(r'window\.SPR=(\{.*\});?\s*$', js, re.S); all_ = json.loads(m.group(1)); all_.update(spr)
open(os.path.join(ROOT, 'sprites.js'), 'w', encoding='utf8').write('window.SPR=' + json.dumps(all_, separators=(',', ':')) + ';')
print(len(spr), 'drawings packed')
