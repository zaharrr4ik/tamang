"""Rebuild Tamang art with Python 3 + Pillow. No interpolation or external assets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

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
        # Dither a spreading blush using only the two native greens.
        for x in (23,30):
            d.point((x,32), pupil)
            if beat in (1,2):
                d.point((x+1,32), mint)
                d.point((x+1,33), pupil)
            if beat == 2:
                d.point((x,33), mint)
        if beat == 3:
            d.line((24,31,29,31),pupil)
        if beat != 0:
            d.line((25,33,26,34,27,34,28,33), pupil)
    elif name == 'think':
        d.line((27,33,29,33), pupil)
        d.point((28+int(beat==2),29), pupil)
        if beat == 1:
            d.point((26,33), pupil)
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
    if name == 'sleep' and beat == 3:
        d.line((26,35,28,35), leaf)
    if beat == 3 and name in ('song','sleep','shock'):
        # On the closing beat the eyelids lower and the throat relaxes.
        d.line((24,30,29,30),leaf)
        d.line((24,31,25,31),pupil)
        d.line((27,31,28,31),pupil)
    assert set(im.getdata()) <= set(base.getdata())
    assert im.getchannel('A').tobytes() == base.getchannel('A').tobytes()
    assert im.crop((0,38,64,40)).tobytes() == base.crop((0,38,64,40)).tobytes()
    return im


EMOTIONS = ('song','dance','love','shock','sleep','think')
for name in EMOTIONS:
    sheet = Image.new('RGBA',(256,64))
    for i in range(4):
        sheet.paste(face(name,i),(64*i,0))
    assert len({sheet.crop((i*64,0,i*64+64,64)).tobytes() for i in range(4)})==4, name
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
sprite('glasses','''.kk.kk.... k..k..kkkk k..k..k... .kk.kk....''')
sprite('bow','''kkk....kkk kcckkkkcck kcrcyycrck krrkkkkrrk kkk....kkk''')
sprite('scarf','''..kkkkkkkkkkkk.. .kccrrcccrrccrk. .krrrccrrrccrrk. ..kkkkkkkkkrrk.. ..........kcck.. ..........kkk...''')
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
sprite('lantern','''....k.... ...kyk... ..kkokk.. .kbbbbbk. .koyyyok. koywwwyok koywwwyok koywwwyok .koyyyok. .kbbbbbk. ..kkkkk.. ....o.... ...yry... ...r.r...''')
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
kvbbkkkbbbbbvkokvbbbbkkkbbbbk...
kbkklllkkbbbbvkvbbbbkklllkkbbk...
kkglmlglgkkkkkkkkkkglglmlggkk...
.kkkkkkkk..........kkkkkkkk.....
''')

# A lossless review sheet for the repository. Same crop as petSprites.ts.
proof = Image.new('RGB',(704, 700),'#19232d')
pen = ImageDraw.Draw(proof)
font = ImageFont.load_default()
for row,name in enumerate(EMOTIONS):
    y = 13 + row * 90
    pen.text((16,y+28),name.upper(),font=font,fill='#b4e391')
    for i in range(4):
        frame = face(name,i).crop((18,24,46,40)).resize((112,64),Image.Resampling.NEAREST)
        x = 95 + 150*i
        pen.rounded_rectangle((x-7,y-3,x+119,y+70),8,'#efe1c6')
        proof.paste(frame,(x,y),frame)
for i,name in enumerate('merchant mushroom crown hat glasses scarf sweater bow coffee heart star note drop bus spark lantern question sleep'.split()):
    icon=Image.open(ART/f'{name}.png')
    size= min(7,60//max(icon.size))
    icon=icon.resize((icon.width*size,icon.height*size),Image.Resampling.NEAREST)
    x,y = 40+78*(i%9),585+74*(i//9)
    pen.rounded_rectangle((x-33,y-32,x+33,y+32),6,'#48615a')
    proof.paste(icon,(x-icon.width//2,y-icon.height//2),icon)
proof.save(ROOT.parents[1]/'docs/frog-atlas.png')
