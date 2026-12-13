"""Rebuild Tamang art with Python 3 + Pillow. No interpolation or external assets."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / 'src/assets'
PET = ROOT / 'pet'
ART = ROOT / 'swamp'
ART.mkdir(exist_ok=True)
base = Image.open(PET / 'idle.png').convert('RGBA').crop((64, 0, 128, 64))
ink, leaf, pupil, mint = [base.getpixel(xy) for xy in [(24,28),(25,30),(25,31),(27,36)]]
assert len(set((ink,leaf,pupil,mint))) == 4 and all(c[3] for c in (ink,leaf,pupil,mint))


def face(name, beat):
    im = base.copy()
    d = ImageDraw.Draw(im)
    # Fixed outline and feet. Work inside the original mask only.
    d.rectangle((24,30,29,32), leaf)
    for x in (25,28):
        if name in ('song','dance','love'):
            d.line((x-1,31,x,30,x+1,31), pupil)
        elif name == 'shock':
            d.rectangle((x-1,30,x,32), mint)
            d.point((x,31 if beat != 2 else 30), ink)
        elif name == 'sleep':
            d.line((x-1,31,x,31), pupil)
        else:
            d.point((x-1+(beat//2),30+int(beat==3)), pupil)
    if name == 'love':
        for x in (23,30):
            d.line((x,32,x+1,32), pupil)
            if beat in (1,2):
                d.line((x,33,x+1,33), leaf)
        d.line((25,33,26,34,27,34,28,33), pupil)
    elif name == 'think':
        d.line((27,33,29,33), pupil)
        d.point((28+int(beat==2),29), pupil)
    elif name == 'dance':
        d.line((24,33,25,34,28,34,29,33), ink)
        # Wave the near paw, alternating between two accents.
        y = (36,34,35,33)[beat]
        d.line((32,37,30,y,32,y-1,34,36), ink)
        d.line((32,36,31,y,32,y,33,36), leaf)
    else:
        r = (1,2,3,2)[beat]
        w = r if name == 'song' else 1
        d.rectangle((27-w,33,27+w,33+r), pupil)
        d.line((27-w,33,27+w,33), ink)
        if r > 1:
            d.line((28-w,33+r,26+w,33+r), leaf)
    assert im.getchannel('A').tobytes() == base.getchannel('A').tobytes()
    assert im.crop((0,38,64,40)).tobytes() == base.crop((0,38,64,40)).tobytes()
    return im


for name in ('song','dance','love','shock','sleep','think'):
    sheet = Image.new('RGBA',(256,64))
    for i in range(4):
        sheet.paste(face(name,i),(64*i,0))
    sheet.save(PET / f'{name}.png')

palette = dict(k='#141d1c', b='#293046', v='#514064', p='#966290', g='#3f6b38',
               l='#8ed462', m='#b4e391', t='#2f6b5c', r='#bc4c58', c='#f29e93',
               o='#d57d3a', y='#ffcc58', w='#fff2c7', a='#79cfcc', h='#498296')


def sprite(name, code):
    rows = code.strip().split()
    im = Image.new('RGBA',(max(map(len,rows)),len(rows)))
    d = ImageDraw.Draw(im)
    for y, row in enumerate(rows):
        for x, pixel in enumerate(row):
            if pixel != '.':
                d.point((x,y),palette[pixel])
    im.save(ART / f'{name}.png')


sprite('hat','''..kkkkkkkkk.. ..kpvvvvvbk.. ..kvvvvvvbk.. ..kvvvvvvbk.. ..kyyoooook.. .kkkkkkkkkkk. kbbvvvvvvvvbk .kkkkkkkkkkk.''')
sprite('mushroom','''.....kkkkk..... ...kkrrccrkk... ..krwwrrrwwrk.. .kcwwwcrrwwrrk. .kccrrrwwrrrrk. krrrccrwwrrwwrk kwwrrrcrrrrwwrk .kkwwyyyyywwkk. ...kkkkkkkkk...''')
sprite('crown','''......k...... k....kyk....k kyk.kywyk.kyk kywkyyyoykyyk .kyyycryyyok. .kowyyyyyyok. .kkkkkkkkkkk.''')
sprite('glasses','''.kk..kk... k..kk..kkk k..kk..k.. .kk..kk...''')
sprite('bow','''kkk....kkk kcckkkkcck kcrcyycrck krrkkkkrrk kkk....kkk''')
sprite('scarf','''..kkkkkkkkkkkk.. .kccrrcccrrccrk. .krrrccrrrccrrk. ..kkkkkkkkkrrk.. ..........kcck.. .........krrrk.. ..........kkk...''')
sprite('sweater','''.kkkkkkkkkkkkkk. kyaaaahaaaahaahk khawaaawaaawaahk khwawawawawawhhk .khahhahhhahhhk. ..kkkkkkkkkkkk..''')
sprite('heart','''.kk.kk. kcckcck kwcccrk kcccrrk .kcrrk. ..krk.. ...k...''')
sprite('star','''...k... ..kwk.. kkwwwkk kywyyyk .kyyyk. .kykyk. .kk.kk.''')
sprite('note','''...kkkkk ...kaawk ...kakkk ...kak.. .kkkak.. kaaaak.. kmaak... .kkk....''')
sprite('spark','''..w.. ..y.. wywyw ..y.. ..w..''')
sprite('question','''.kkkk. kwyyyk .kkkyk ..kyk. ..kk.. ...... ..kyk. ..kk..''')
sprite('drop','''..k.. .kak. .kak. kawak kawhk .khk. ..k..''')
sprite('sleep','''kkkkkk kwaaak kkkakk .kak.. kakk.. kwaaak kkkkkk''')
sprite('coffee','''...w..w..... ..w..w...... ...w..w..... .kkkkkkkk... kwoooooywkk. kwwwwwwwwayk kywwwwwwkayk kywrrrwwkkk. .kyyyyyk.... kkkkkkkkkkk. .kaaaahhhk.. ..kkkkkkk...''')
sprite('bus','''..kkkkkkkk.. .kywwwwyyyk. kyyyyyyyyyyk kawwkaawwakk kawakawwaakk kkkkkkkkkkkk kyyyyyyyoyyk kwwyyyyyywwk .kkkkkkkkkk. .kbk....kbk. .kkk....kkk.''')
sprite('lantern','''....k.... ...kyk... ..kkokk.. .kbbbbb k. .koyyyok. koywwwyok koywwwyok koywwwyok .koyyyok. .kbbbbbk. ..kkkkk.. ....o.... ...yry... ...r.r...'''.replace('bbb k','bbbk'))
sprite('merchant','''
...............kkkkkk...........
.............kkpvvvvbkk.........
...........kkpvvvvvvvbbk........
..........kpvvvbbbbbbvbk........
.........kpvvvbbbbkkkbbbk.......
........kpvvbbbbbk...kkbk.......
.......kpvvbbbbbbbk....kyk......
......kpvvvbbbbbbbbk....k.......
.....kkoyyyyyyyyyyook...........
...kkvvvbbbbbbywyybbvkk.........
.kkpvvbbbbbbbyyryybbbbvkk.......
kkbbbbbbbbbbbbyyybbbbbbbbkk.....
..kkkkkkkkkkkkkkkkkkkkkkkkkk....
....kvbkgggggbbbgggggkbvk.......
....kvkglmmmgggglmmmlgkbk.......
...kvbkgyykyyllgyykyygkbvk......
...kbkggyykyyllgyykyyggkbk......
...kbkllllllggllllllllgkbk......
..kvbkglgggllllllgggllgkbvk.....
..kvbkkgggkkkkkkkkkgggkkbvk.....
.kpvvvbkkgmmmmmmmmmgkkbvvvbk....
.kvvvbbvbkkkkkkkkkkkbvbbbbbk....
kpvvvbbvvvvkoywyokvvvvbbbbbbk...
kvvbbbbbbvvvkyyykvvbbbbbbbbbk...
kvbbkkkbbbbbvk okvbbbbkkkbbbbk...
kbkklllkkbbbbvk vbbbbkklllkkbbk...
kkglmlglgkkkkkkkkkkglglmlggkk...
.kkkkkkkk..........kkkkkkkk.....
'''.replace('k o','ko').replace('k v','kv'))
