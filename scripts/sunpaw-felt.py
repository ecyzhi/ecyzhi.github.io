"""Sunpaw's felt sprites and paper stage, drawn in code.

Writes the SVG files in src/games/sunpaw/art/. Run from the repo root:
    python3 scripts/sunpaw-felt.py
Every shape is written out here by hand: felt pieces with stitched seams,
SVG filters for the rough felt edge, grain and the cut-paper border.
The files are named after the enemy ids in data.ts (kept from the first
theme so old saves still load).
"""
import math, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'games', 'sunpaw', 'art')
F = '''<filter id="L" x="-15%" y="-15%" width="130%" height="140%">
<feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="3" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d"/>
<feDropShadow in="d" dx="0" dy="2" stdDeviation="1.2" flood-color="#2a1a10" flood-opacity=".42"/>
</filter>
<filter id="S" x="-12%" y="-12%" width="124%" height="124%">
<feMorphology in="SourceAlpha" operator="dilate" radius="5" result="fat"/>
<feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="9" result="n"/>
<feDisplacementMap in="fat" in2="n" scale="4" result="fatR"/>
<feFlood flood-color="#f6efe0"/><feComposite in2="fatR" operator="in" result="white"/>
<feDropShadow in="white" dx="0" dy="3" stdDeviation="2" flood-color="#000" flood-opacity=".35" result="ws"/>
<feMerge result="m"><feMergeNode in="ws"/><feMergeNode in="SourceGraphic"/></feMerge>
<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="2" result="g"/>
<feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 0.42" result="ga"/>
<feComposite in="ga" in2="m" operator="in" result="gm"/>
<feBlend in="m" in2="gm" mode="multiply"/>
</filter>'''
def svg(body, shadow=60): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 205"><defs>{F}</defs>\n<ellipse cx="100" cy="197" rx="{shadow}" ry="6" fill="#000" opacity=".25"/>\n<g filter="url(#S)">{"".join(body)}</g></svg>'
def G(*x): return '<g filter="url(#L)">' + ''.join(x) + '</g>'
def stc(col): return f'fill="none" stroke="{col}" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"'
def lighten(h, k=.35):
    r,g,b=[int(h[i:i+2],16) for i in (1,3,5)]
    return '#%02x%02x%02x'%tuple(int(v+(255-v)*k) for v in (r,g,b))
def E(cx,cy,rx,ry,fill,st=True,rot=0,sc=None):
    t=f' transform="rotate({rot} {cx} {cy})"' if rot else ''
    s=f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}"{t}/>'
    if st and rx>8 and ry>8: s+=f'<ellipse cx="{cx}" cy="{cy}" rx="{rx-5}" ry="{ry-5}" {stc(sc or lighten(fill))}{t}/>'
    return s
def C(cx,cy,r,fill,st=True,sc=None): return E(cx,cy,r,r,fill,st,0,sc)
def Pth(d,fill,st=False,sc=None):
    s=f'<path d="{d}" fill="{fill}"/>'
    if st: s+=f'<path d="{d}" {stc(sc or lighten(fill))} transform="translate(0 0)"/>'
    return s
def eyes(x1,x2,y,r=9,angry=False,brow='#3a2c30'):
    s=G(f'<circle cx="{x1}" cy="{y}" r="{r}" fill="#14100f"/><circle cx="{x2}" cy="{y}" r="{r}" fill="#14100f"/>')
    s+=f'<circle cx="{x1+r*.35}" cy="{y-r*.4}" r="{r*.36}" fill="#fff"/><circle cx="{x2+r*.35}" cy="{y-r*.4}" r="{r*.36}" fill="#fff"/><circle cx="{x1-r*.3}" cy="{y+r*.4}" r="{r*.15}" fill="#fff"/><circle cx="{x2-r*.3}" cy="{y+r*.4}" r="{r*.15}" fill="#fff"/>'
    if angry: s+=f'<path d="M{x1-r-3} {y-r-6} L{x1+r} {y-r-1} M{x2+r+3} {y-r-6} L{x2-r} {y-r-1}" stroke="{brow}" stroke-width="3.5" stroke-linecap="round"/>'
    return s
def blush(x1,x2,y,r=8): return G(f'<ellipse cx="{x1}" cy="{y}" rx="{r}" ry="{r*.6}" fill="#f2949f"/><ellipse cx="{x2}" cy="{y}" rx="{r}" ry="{r*.6}" fill="#f2949f"/>')
def line(d,col='#231a1c',w=2.4): return f'<path d="{d}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'

cast = {}
# Grumpy Toad
g,gd,bel='#7cbf68','#5d9a4e','#efe8c8'
cast['toad']=svg([G(E(46,184,22,10,gd),E(154,184,22,10,gd)),G(E(100,150,72,44,g)),G(E(100,162,46,24,bel,sc='#cfc6a4')),
 G(C(48,138,5,gd,False),C(156,130,4,gd,False),C(148,116,3,gd,False)),G(C(66,98,26,g),C(134,98,26,g)),G(C(66,100,16,'#fbf6ea',False),C(134,100,16,'#fbf6ea',False)),
 G('<circle cx="68" cy="104" r="8" fill="#14100f"/><circle cx="132" cy="104" r="8" fill="#14100f"/>'),'<circle cx="71" cy="101" r="3" fill="#fff"/><circle cx="135" cy="101" r="3" fill="#fff"/>',
 G(Pth('M48 92 Q66 80 84 94 L84 86 Q66 70 48 82Z',gd),Pth('M152 92 Q134 80 116 94 L116 86 Q134 70 152 82Z',gd)),
 line('M74 136 Q100 122 126 136','#2c4a2a',4),blush(52,148,128,9),
 G(E(100,72,26,7,'#3f8a46',False,-8)),G(C(92,66,7,'#f6a8bd',False)),'<circle cx="92" cy="66" r="2.5" fill="#f6c344"/>'],72)
# Dusty Moth
w1,w2,fz='#c9b6e4','#a993d6','#efe4cf'
cast['moth']=svg([G(Pth('M92 110 Q40 40 16 70 Q6 108 84 122Z',w1,True,'#ece2f6'),Pth('M108 110 Q160 40 184 70 Q194 108 116 122Z',w1,True,'#ece2f6')),
 G(Pth('M90 124 Q48 128 46 160 Q70 168 92 132Z',w2,True),Pth('M110 124 Q152 128 154 160 Q130 168 108 132Z',w2,True)),
 G(C(48,76,10,'#f6c344',False),C(152,76,10,'#f6c344',False),C(62,150,6,'#f6c344',False),C(138,150,6,'#f6c344',False)),
 G(E(100,140,20,34,fz,sc='#cdbfa6')),line('M86 136 h28 M87 148 h26 M90 160 h20','#d6c7ab',3),
 line('M90 76 Q80 52 66 48 M110 76 Q120 52 134 48','#7a6a8e',3),G(C(66,48,6,'#7a6a8e',False),C(134,48,6,'#7a6a8e',False)),
 G(C(100,94,26,fz,sc='#cdbfa6')),eyes(90,110,94,6.5),blush(82,118,106,5),line('M96 106 q4 4 8 0'),
 '<circle cx="134" cy="112" r="3" fill="#d9ccb6" opacity=".9"/><circle cx="144" cy="104" r="2" fill="#d9ccb6"/><circle cx="62" cy="116" r="2.5" fill="#d9ccb6"/>'],40)
# Bat Trio
def bat(x,y,s):
    b,wg='#6d5a8f','#8a76ad'
    return [G(Pth(f'M{x-6*s} {y} Q{x-30*s} {y-22*s} {x-46*s} {y-6*s} Q{x-38*s} {y+2*s} {x-34*s} {y+10*s} Q{x-26*s} {y+2*s} {x-20*s} {y+12*s} Q{x-12*s} {y+4*s} {x-6*s} {y+10*s}Z',wg),
      Pth(f'M{x+6*s} {y} Q{x+30*s} {y-22*s} {x+46*s} {y-6*s} Q{x+38*s} {y+2*s} {x+34*s} {y+10*s} Q{x+26*s} {y+2*s} {x+20*s} {y+12*s} Q{x+12*s} {y+4*s} {x+6*s} {y+10*s}Z',wg)),
      G(Pth(f'M{x-14*s} {y-8*s} L{x-12*s} {y-26*s} L{x-2*s} {y-12*s}Z',b),Pth(f'M{x+14*s} {y-8*s} L{x+12*s} {y-26*s} L{x+2*s} {y-12*s}Z',b)),
      G(E(x,y,17*s,15*s,b,sc='#a594c4')),eyes(x-6*s,x+6*s,y-1*s,4*s),blush(x-11*s,x+11*s,y+6*s,3.5*s),
      f'<path d="M{x-3*s} {y+7*s} l1.5 {3*s} l1.5 -{3*s} M{x+0*s} {y+7*s} l1.5 {3*s} l1.5 -{3*s}" fill="#fff" stroke="#fff" stroke-width="1"/>']
cast['bats']=svg(bat(100,70,1.3)+bat(50,140,1.05)+bat(150,140,1.05),56)
# Yappy Pup
p,pd,pl='#e8b878','#c48a4c','#fbf0dc'
cast['pup']=svg([G(E(76,186,14,9,pd),E(124,186,14,9,pd)),G(Pth('M150 150 Q176 128 170 112 Q160 124 146 138Z',pd)),G(E(100,156,40,32,p)),G(E(100,162,22,22,pl,sc='#e0cfb0')),
 G(E(48,96,16,30,pd,True,18),E(152,96,16,30,pd,True,-18)),G(E(100,90,50,44,p)),G(E(100,112,24,18,pl,sc='#e0cfb0')),
 G(C(126,78,12,pl,False)),eyes(80,120,90,8.5),blush(64,136,108,8),
 G('<ellipse cx="100" cy="102" rx="8" ry="6" fill="#231a1c"/>'),G('<path d="M88 114 Q100 132 112 114Z" fill="#7a2a36"/><path d="M93 120 Q100 130 107 120Z" fill="#f2788f"/>'),
 G(E(100,140,30,6,'#d9534f',False)),G(C(100,148,6,'#f6c344',False))])
# Snapping Turtle
sh,shd,sk,pl='#7a5c34','#5e4526','#8fc47a','#efe2b4'
cast['turtle']=svg([G(E(100,140,76,56,sh,sc='#b08a58')),G(Pth('M34 120 L44 104 M166 120 L156 104 M30 150 L44 150 M170 150 L156 150','none')+line('M36 118 L48 108 M164 118 L152 108 M30 150 L44 150 M170 150 L156 150','#b08a58',2.5)),
 G(E(76,188,16,9,sk),E(124,188,16,9,sk)),G(E(100,152,44,38,sk)),G(E(100,156,32,30,pl,sc='#cfc08e')),line('M70 146 H130 M72 162 H128 M100 128 V184','#cfc08e',2.2),
 G(E(56,150,11,16,sk,True,30),E(144,150,11,16,sk,True,-30)),
 G(E(100,80,52,46,sk,sc='#c4e6b4')),G(E(100,104,30,14,'#7aaa66',False)),
 eyes(80,120,78,9,True,'#2e4a26'),blush(64,136,98,7),
 G(Pth('M82 104 Q100 98 118 104 L100 118Z','#e8c97a')),'<path d="M82 104 Q100 98 118 104" stroke="#2e4a26" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M96 110 L100 104 L104 110" fill="#fff"/>',
 G(C(78,52,4,'#7aaa66',False),C(118,48,3,'#7aaa66',False))],80)
# Hedgehog Guard
hb,hs,hf='#8a6a52','#6a4e3c','#f0d9b8'
spikes=''.join(f'<path d="M{100+60*math.cos(a)} {120-56*math.sin(a)} L{100+86*math.cos(a+.12)} {120-80*math.sin(a+.12)} L{100+60*math.cos(a+.24)} {120-56*math.sin(a+.24)}Z" fill="{hs}"/>' for a in [i*.24+.05 for i in range(13)])
cast['hedgehog']=svg([G(spikes),G(E(78,186,14,9,hs),E(122,186,14,9,hs)),G(E(100,128,62,58,hb)),G(E(100,134,44,46,hf,sc='#d8bf98')),
 G(Pth('M52 92 Q54 54 100 52 Q146 54 148 92 Q100 80 52 92Z','#9aa3a8',True,'#d0d6d9'),Pth('M46 92 Q100 78 154 92 L154 100 Q100 88 46 100Z','#7a8388')),G(C(100,54,7,'#d9534f',False)),
 eyes(82,118,118,8,True,'#5a4030'),blush(70,130,134,7),G('<ellipse cx="100" cy="132" rx="7" ry="5" fill="#231a1c"/>'),line('M92 144 Q100 148 108 144'),
 G(Pth('M160 196 L166 70','#b77a45') + '<path d="M160 196 L166 70" stroke="#b77a45" stroke-width="6" stroke-linecap="round"/>'),G(Pth('M158 74 L166 44 L176 74Z','#c9d1d5')),G(C(152,150,11,hf))],68)
# Sneezy Skunk
k,kw='#3a3440','#f3ecdc'
cast['skunk']=svg([G(Pth('M130 170 Q196 150 186 70 Q178 30 146 48 Q170 70 160 110 Q152 140 122 150Z',k,True,'#6a6272')),G(Pth('M150 56 Q176 66 176 100 Q174 130 146 148 Q164 116 162 92 Q160 70 150 56Z',kw)),
 G(E(80,186,14,9,k),E(120,186,14,9,k)),G(E(96,154,40,34,k,sc='#6a6272')),G(E(96,164,22,20,kw,sc='#d8ccb4')),
 G(C(58,70,14,k),C(134,70,14,k)),G(E(96,98,46,42,k,sc='#6a6272')),G(Pth('M90 58 Q96 52 102 58 L100 96 Q96 100 92 96Z',kw)),
 G(E(96,116,20,14,'#e9dccb',sc='#cdbfa6')),'<path d="M70 90 q8 6 16 0 M106 90 q8 6 16 0" stroke="#14100f" stroke-width="3.2" fill="none" stroke-linecap="round"/>',blush(62,130,108,7),
 G('<ellipse cx="96" cy="110" rx="6" ry="4.5" fill="#ff8fa3"/>'),line('M90 122 Q96 118 102 122'),
 G(C(36,106,9,'#e6f0c8',False),C(24,92,6,'#e6f0c8',False),C(42,90,5,'#e6f0c8',False)),line('M48 116 l-6 4 M50 124 l-8 0','#e6f0c8',2.5)])
# Big Badger (elite)
bg,bw='#5c5660','#f3ecdc'
cast['badger']=svg([G(E(64,186,20,10,'#3a3540'),E(136,186,20,10,'#3a3540')),G(E(100,150,62,42,bg,sc='#8a8490')),G(E(100,160,36,26,'#d9d2c4',sc='#bdb5a6')),
 G(E(48,150,14,20,'#3a3540',True,20),E(152,150,14,20,'#3a3540',True,-20)),G(C(44,166,10,'#3a3540',False),C(156,166,10,'#3a3540',False)),
 G(C(54,52,14,bg),C(146,52,14,bg)),G(E(100,88,56,46,bw,sc='#d8ccb4')),G(Pth('M74 52 Q86 46 92 60 L88 116 Q76 112 70 96Z','#2c2830'),Pth('M126 52 Q114 46 108 60 L112 116 Q124 112 130 96Z','#2c2830')),
 '<circle cx="80" cy="86" r="7" fill="#fbf6ea"/><circle cx="120" cy="86" r="7" fill="#fbf6ea"/>',eyes(80,120,87,5.5,True,'#14100f'),
 G(E(100,112,18,12,'#e6dccb',sc='#cdbfa6')),G('<ellipse cx="100" cy="106" rx="8" ry="5.5" fill="#231a1c"/>'),line('M92 120 Q100 116 108 120'),blush(64,136,110,6),
 G(Pth('M58 38 L100 30 L142 38 L138 46 L62 46Z','#d9534f',True,'#f0a8a0'))],76)
# Magpie Thief (elite)
mk,mb='#2a2a36','#3d5fa8'
cast['magpie']=svg([G(Pth('M88 150 L72 82 L94 86 L104 150Z',mk),Pth('M80 92 L74 84 L92 86Z',mb)),
 line('M86 182 v12 M114 182 v12 M80 194 h12 M108 194 h12','#e8a83a',4),
 G(Pth('M138 128 Q178 122 182 160 Q178 186 142 182Z','#b77a45',True,'#e0b48a'),line('M146 128 Q160 116 170 126','#8a5a2c',3)),G(C(150,132,7,'#f6c344',False),C(164,128,6,'#f6c344',False),C(158,120,5,'#ffe08a',False)),
 G(E(100,152,42,36,mk,sc='#5a5a6e')),G(E(100,160,26,24,'#f3ecdc',sc='#d8ccb4')),
 G(E(60,148,14,26,'#f3ecdc',True,20)),G(Pth('M52 156 Q50 176 66 178 Q60 166 62 150Z',mb)),
 G(E(100,84,52,46,mk,sc='#5a5a6e')),G(Pth('M52 74 Q100 58 148 74 L146 96 Q100 82 54 96Z','#3d5fa8',True,'#8aa6dc')),
 '<circle cx="80" cy="84" r="11" fill="#fbf6ea"/><circle cx="120" cy="84" r="11" fill="#fbf6ea"/>',eyes(81,119,86,7),
 G(Pth('M90 104 L100 120 L110 104 Q100 100 90 104Z','#4a4a58')),blush(68,132,106,6),
 line('M54 74 L40 64 M146 74 L160 62','#3d5fa8',4)],62)
# The Rat King (boss)
r,rd,rp='#9a8c98','#7a6c78','#f2b0bc'
cast['ratking']=svg([G(Pth('M40 120 Q20 196 100 196 Q180 196 160 120 Q100 104 40 120Z','#8e3b5c',True,'#c27a96')),G(Pth('M48 124 Q36 186 100 188 Q164 186 152 124 Q100 112 48 124Z','#a8476c')),
 line('M150 180 Q190 170 186 140 Q184 120 170 124','#e4a7b2',5),G(E(100,158,38,30,r,sc='#c4b8c2')),G(E(100,164,20,20,'#e7dde3',sc='#cdbfc8')),
 G(Pth('M70 132 Q100 150 130 132 L126 144 Q100 158 74 144Z','#f6efe0'),'<circle cx="84" cy="142" r="2.5" fill="#2a2a36"/><circle cx="100" cy="146" r="2.5" fill="#2a2a36"/><circle cx="116" cy="142" r="2.5" fill="#2a2a36"/>'),
 G(C(52,62,22,r),C(148,62,22,r)),G(C(52,62,12,rp,False),C(148,62,12,rp,False)),G(E(100,96,50,40,r,sc='#c4b8c2')),G(Pth('M78 112 Q100 140 122 112 Q100 104 78 112Z','#e7dde3')),
 eyes(80,120,92,7.5,True,'#4a3c48'),G('<ellipse cx="100" cy="122" rx="7" ry="5" fill="#e4728a"/>'),line('M100 127 v4 M94 133 q6 4 12 0'),
 line('M70 118 l-20 -4 M70 124 l-20 2 M130 118 l20 -4 M130 124 l20 2','#5a4c58',1.6),blush(66,134,108,6),
 G(Pth('M66 60 L70 26 L84 44 L100 20 L116 44 L130 26 L134 60Z','#f6c344',True,'#fff0b0')),G(C(100,36,5,'#d9534f',False),C(78,46,3.5,'#3f74c4',False),C(122,46,3.5,'#3f74c4',False)),
 G(Pth('M150 150 Q148 130 166 130 Q184 130 182 150 Q182 172 166 172 Q150 172 150 150Z','#f0a42a',True,'#ffd88a'),E(166,130,14,4,'#c97b10',False)),'<path d="M160 150 h12" stroke="#c97b10" stroke-width="2"/>'],74)
# Raccoon peddler
rc,rm='#8f8a90','#3a3440'
cast['raccoon']=svg([G(Pth('M118 92 L176 100 L172 170 L122 168Z','#b77a45',True,'#e0b48a'),Pth('M128 104 L166 108 L164 124 L128 122Z','#9a6432')),G(C(150,90,8,'#d9534f',False)),
 G(E(84,186,14,9,rm),E(120,186,14,9,rm)),G(Pth('M70 160 Q36 170 30 140','none')+'<path d="M64 166 Q30 172 26 140" stroke="#8f8a90" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M42 168 l2 -14 M32 158 l10 -8" stroke="#3a3440" stroke-width="6" stroke-linecap="round"/>'),
 G(E(102,154,38,32,rc)),G(E(102,162,20,20,'#e6e0d8',sc='#ccc5bb')),
 G(E(64,48,16,18,rc,True,-20),E(140,48,16,18,rc,True,20)),G(E(64,50,8,10,'#e6e0d8',False,-20),E(140,50,8,10,'#e6e0d8',False,20)),G(E(102,90,50,42,rc)),G(Pth('M56 88 Q74 72 92 86 Q102 92 112 86 Q130 72 148 88 Q140 104 116 98 Q102 96 88 98 Q64 104 56 88Z',rm)),
 G(E(102,112,22,15,'#f0ebe4',sc='#d4cdc4')),eyes(80,124,88,7.5),G('<ellipse cx="102" cy="106" rx="7" ry="5" fill="#231a1c"/>'),line('M95 116 Q102 121 109 116'),blush(68,136,108,6),
 G(Pth('M66 52 Q102 34 138 52 L134 58 Q102 46 70 58Z','#4b9a52',True,'#a8d8ac'))],62)
# ---------- 1 Felt plush ----------
fur, fur2, muz, sun = '#3b2f33', '#4a3c41', '#e9c9a1', '#f4b93a'
st = lambda col='#7a6a6e': f'fill="none" stroke="{col}" stroke-width="1.6" stroke-dasharray="3 3" stroke-linecap="round"'
cast['beru'] = svg([
 G(f'<ellipse cx="78" cy="188" rx="16" ry="9" fill="{fur}"/><ellipse cx="122" cy="188" rx="16" ry="9" fill="{fur}"/>'),
 G(f'<ellipse cx="100" cy="160" rx="46" ry="34" fill="{fur2}"/><ellipse cx="100" cy="160" rx="41" ry="29" {st()}/>'),
 G(f'<path d="M70 146 Q100 182 130 146 Q125 166 100 170 Q75 166 70 146Z" fill="{sun}"/><path d="M76 150 Q100 176 124 150" {st("#fff0b8")}/>'),
 G(f'<path d="M56 146 Q58 162 68 158" stroke="{fur}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M144 146 Q142 162 132 158" stroke="{fur}" stroke-width="18" fill="none" stroke-linecap="round"/>'),
 G(f'<circle cx="66" cy="154" r="13" fill="{fur}"/><circle cx="134" cy="154" r="13" fill="{fur}"/><circle cx="66" cy="154" r="9" {st()}/><circle cx="134" cy="154" r="9" {st()}/>'),
 G(f'<circle cx="68" cy="156" r="4.5" fill="{muz}"/><circle cx="132" cy="156" r="4.5" fill="{muz}"/>'),
 G(f'<circle cx="50" cy="40" r="20" fill="{fur}"/><circle cx="150" cy="40" r="20" fill="{fur}"/>'),
 G(f'<circle cx="50" cy="41" r="10" fill="{muz}"/><circle cx="150" cy="41" r="10" fill="{muz}"/>'),
 G(f'<ellipse cx="100" cy="84" rx="64" ry="54" fill="{fur2}"/><ellipse cx="100" cy="84" rx="58" ry="48" {st()}/>'),
 G(f'<ellipse cx="100" cy="108" rx="27" ry="19" fill="{muz}"/><ellipse cx="100" cy="108" rx="23" ry="15" {st("#b8916a")}/>'),
 G('<circle cx="73" cy="88" r="10" fill="#14100f"/><circle cx="127" cy="88" r="10" fill="#14100f"/>'),
 '<path d="M62 72 L82 77 M138 72 L118 77" stroke="#7a6a6e" stroke-width="3.5" stroke-linecap="round"/><circle cx="76.5" cy="84" r="3.6" fill="#fff"/><circle cx="130.5" cy="84" r="3.6" fill="#fff"/><circle cx="70" cy="92" r="1.5" fill="#fff"/><circle cx="124" cy="92" r="1.5" fill="#fff"/>',
 G('<ellipse cx="60" cy="108" rx="9" ry="5.5" fill="#f2949f"/><ellipse cx="140" cy="108" rx="9" ry="5.5" fill="#f2949f"/>'),
 G('<path d="M91 99 Q100 94 109 99 Q107 106 100 107 Q93 106 91 99Z" fill="#231a1c"/>'),
 '<path d="M100 107 v4 M93 113 Q96.5 117 100 113 Q103.5 117 107 113" stroke="#231a1c" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
], 56)


IDS = {'toad': 'bog-wight', 'moth': 'lantern-moth', 'bats': 'cave-bats', 'pup': 'ash-hound', 'turtle': 'mire-troll', 'hedgehog': 'rust-sentinel', 'skunk': 'spore-witch', 'badger': 'barrow-ogre', 'magpie': 'mirror-wraith', 'ratking': 'hollow-king', 'raccoon': 'raccoon', 'beru': 'beru'}

# The paper stage behind the fight, dark and light. Same layers, two palettes.
STAGE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs>\n<filter id="L" x="-10%" y="-10%" width="120%" height="130%">\n<feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="n"/>\n<feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" result="d"/>\n<feDropShadow in="d" dx="0" dy="2.2" stdDeviation="1.3" flood-color="#2a1a10" flood-opacity=".45"/>\n</filter>\n<filter id="S" x="-10%" y="-10%" width="120%" height="120%">\n<feMorphology in="SourceAlpha" operator="dilate" radius="5" result="fat"/>\n<feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9" result="n"/>\n<feDisplacementMap in="fat" in2="n" scale="5" result="fatR"/>\n<feFlood flood-color="#fbf6ea"/><feComposite in2="fatR" operator="in" result="white"/>\n<feDropShadow in="white" dx="0" dy="3" stdDeviation="2" flood-color="#000" flood-opacity=".35" result="ws"/>\n<feMerge result="m"><feMergeNode in="ws"/><feMergeNode in="SourceGraphic"/></feMerge>\n<feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="2" result="g"/>\n<feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.55 0.36" result="ga"/>\n<feComposite in="ga" in2="m" operator="in" result="gm"/>\n<feBlend in="m" in2="gm" mode="multiply"/>\n</filter>\n</defs>\n\n<rect width="400" height="300" fill="#1f2b33"/>\n<g filter="url(#L)"><path d="M-10 0 H410 V240 H-10Z M60 240 V120 Q60 30 200 30 Q340 30 340 120 V240Z" fill="#2a3a44" fill-rule="evenodd"/></g>\n<g filter="url(#L)"><path d="M70 240 V125 Q70 46 200 46 Q330 46 330 125 V240 H290 V130 Q290 84 200 84 Q110 84 110 130 V240Z" fill="#34505a"/></g>\n<g filter="url(#L)"><path d="M120 240 V134 Q120 96 200 96 Q280 96 280 134 V240Z" fill="#243640"/></g>\n<g filter="url(#L)"><path d="M0 222 H400 V300 H0Z" fill="#3c5560"/></g>\n<g filter="url(#L)"><path d="M0 250 Q30 238 60 250 T120 250 T180 250 T240 250 T300 250 T360 250 T420 250 V300 H0Z" fill="#4f8f8c"/></g>\n<g filter="url(#L)"><path d="M0 272 Q40 262 80 272 T160 272 T240 272 T320 272 T400 272 V300 H0Z" fill="#6fb3ad"/></g>\n<g filter="url(#L)"><path d="M24 0 V60 Q24 80 44 80 H90 V96 H40 Q8 96 8 62 V0Z" fill="#4a6470"/></g>\n<g filter="url(#L)"><path d="M346 0 H366 V120 H346Z" fill="#4a6470"/></g>\n</svg>'
LIGHT = {'#1f2b33':'#dfe7e2','#2a3a44':'#c9d6d0','#34505a':'#b2c6bf','#243640':'#a3b8b1','#3c5560':'#c2d1cb','#4f8f8c':'#8fc4bf','#6fb3ad':'#b7dcd8','#4a6470':'#9fb3b9','#e9dfc6':'#fbf6ea'}

def main():
    os.makedirs(OUT, exist_ok=True)
    for k, s in cast.items():
        open(os.path.join(OUT, IDS[k] + '.svg'), 'w').write(s + '\n')
    open(os.path.join(OUT, 'stage-dark.svg'), 'w').write(STAGE)
    light = STAGE
    for a, b in LIGHT.items():
        light = light.replace(a, b)
    open(os.path.join(OUT, 'stage-light.svg'), 'w').write(light)

main()
