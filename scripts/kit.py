"""Makes the Halisi Spaces brand kit: logo, icons, colours, type, drawings, posts, print, film and the guide.
CHROME=/usr/bin/google-chrome python3 scripts/kit.py <new folder> <folder with the four mock-up photos>"""
import json, os, re, shutil, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); PUB = ROOT + '/public'; K, MOCK = map(os.path.abspath, sys.argv[1:3])
shutil.rmtree(K, ignore_errors=True)
INK, JAC, BLOOM, MIST, PAPER, LINE, MUTE = '#14121A', '#5A3FD0', '#CFC7F7', '#F5F4F8', '#F1EFEB', '#E3E0EA', '#5D5968'
SITE, MAIL, TEL = 'halisi.vorainternational.com', 'halisi@vorainternational.com', '+254 789 979 124'
js = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import{{G}}from'{PUB}/js/logo.js';import{{S}}from'{PUB}/js/logo-stack.js';console.log(JSON.stringify([G,S]))"])); G, S = js
def put(path, text):
    p = f'{K}/{path}'; os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(text); return p
def svg(x, y, w, h, body, bg=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}">' + (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{bg}"/>' if bg else '') + body + '</svg>'
def mk(c, b, small=False): return f'<path d="{G["postsS" if small else "posts"]}" fill="{c}"/><path d="{G["beaconS" if small else "beacon"]}" fill="{b}"/>'
M = S['base']; LW = M + 30 + S['w']
def stack(c, b, p, pad=4): return svg(-pad, -pad, round(LW + 2 * pad, 1), 172 + 2 * pad, f'<g transform="scale({M/58:.4f}) translate(-3 -3)">{mk(c, b)}</g><g transform="translate({M+30} 0)"><path d="{S["a"]}" fill="{c}"/><path d="{S["b"]}" fill="{p}"/></g>')
def line(c, b, p):
    w = 94 + G['wordW'] + 27 + G['spacesW']; return svg(-4, -12, round(w + 8), 112, f'<g transform="translate(0 2) scale(1.27) translate(-3 -3)">{mk(c, b)}</g><path transform="translate(94 75.6)" d="{G["word"]}" fill="{c}"/><path transform="translate({94+G["wordW"]+27:.1f} 75.6)" d="{G["spaces"]}" fill="{p}"/>')
WAYS = {'colour': (INK, JAC, JAC), 'on dark': ('#FFFFFF', BLOOM, BLOOM), 'black': ('#000000',) * 3, 'white': ('#FFFFFF',) * 3}
V = {}
for n, (c, b, p) in WAYS.items():
    V[f'logo/main/halisi-spaces-{n.replace(" ", "-")}'] = stack(c, b, p); V[f'logo/one line/halisi-spaces-line-{n.replace(" ", "-")}'] = line(c, b, p); V[f'logo/mark/halisi-mark-{n.replace(" ", "-")}'] = svg(3, 3, 58, 58, mk(c, b))
V['logo/mark/halisi-mark-small-under-24px'] = svg(3, 3, 58, 58, mk(INK, JAC, True))
icon = lambda bg, c, b, s=1.12: svg(0, 0, 120, 120, f'<g transform="translate(60 60) scale({s}) translate(-32 -32)">{mk(c, b)}</g>', bg)
V['icons/app-lilac'] = icon(BLOOM, INK, JAC); V['icons/app-white'] = icon('#FFFFFF', INK, JAC); V['icons/app-dark'] = icon(INK, '#FFFFFF', BLOOM); V['icons/favicon'] = svg(0, 0, 64, 64, mk(INK, JAC, True))
for n, s in V.items(): put(n + '.svg', s)
put('colours/colours.css', ':root {\n' + ''.join(f'  --halisi-{n}: {h};\n' for n, h in [('white', '#FFFFFF'), ('paper', PAPER), ('ink', INK), ('jacaranda', JAC), ('bloom', BLOOM), ('mist', MIST), ('line', LINE), ('grey', MUTE)]) + '}\n')
rgb = lambda h: ' '.join(str(int(h[i:i+2], 16)) for i in (1, 3, 5))
COL = [('White', '#FFFFFF', INK, 'Cards and forms'), ('Paper', PAPER, INK, 'The page itself'), ('Ink', INK, '#fff', 'Words, buttons'), ('Jacaranda', JAC, '#fff', 'The diamond, one accent'), ('Bloom', BLOOM, INK, 'Washes, calm panels')]
put('colours/colours.txt', 'HALISI SPACES COLOURS\n\n' + ''.join(f'{n:<11}{h}   rgb {rgb(h):<13}{u}\n' for n, h, _, u in COL + [('Mist', MIST, '', 'Quiet boxes'), ('Line', LINE, '', 'Thin lines'), ('Grey', MUTE, '', 'Second-best facts')]) + '\nFor print, give the printer the hex value and ask for a proof. Jacaranda prints duller than it looks on a screen.\n')
os.makedirs(K + '/fonts'); F = PUB + '/fonts/'
for a, b in [('schibsted.woff2', 'schibsted-grotesk.woff2'), ('geist-mono.woff2', 'geist-mono.woff2'), ('schibsted.LICENSE.txt', 'Schibsted Grotesk licence.txt'), ('geist-mono.LICENSE.txt', 'Geist Mono licence.txt')]: shutil.copy(F + a, f'{K}/fonts/{b}')
from fontTools.ttLib import TTFont
for a, b in [('schibsted.woff2', 'schibsted-grotesk.ttf'), ('geist-mono.woff2', 'geist-mono.ttf')]: t = TTFont(F + a); t.flavor = None; t.save(f'{K}/fonts/{b}')
os.makedirs(K + '/drawings'); D = PUB + '/img/sheet/'
for a, b in [('hero.svg', 'building.svg'), ('plan.svg', 'plan.svg'), ('sun.svg', 'sun path.svg'), ('word.svg', 'the word halisi.svg'), ('lost.svg', 'page not found.svg'), ('sign.svg', 'shop not now.svg')]: shutil.copy(D + a, f'{K}/drawings/{b}')
for a, b in [('air', 'from the air'), ('door', 'the door'), ('hall', 'the hall'), ('paper', 'paper texture')]: Image.open(D + a + '.webp').save(f'{K}/drawings/{b}.png')
os.makedirs(K + '/mockups')
for f in ('shirt', 'site-vest-day', 'site-vest-night', 'staff-card'): shutil.copy(f'{MOCK}/{f}.jpg', f'{K}/mockups/{f}.jpg')

CSS = f"""@font-face{{font-family:Sch;src:url(file://{F}schibsted.woff2);font-weight:400 900}}@font-face{{font-family:Mono;src:url(file://{F}geist-mono.woff2);font-weight:100 900}}
*{{box-sizing:border-box;margin:0;padding:0}}body{{font:400 22px/1.45 Sch;color:{INK};-webkit-print-color-adjust:exact;-webkit-font-smoothing:antialiased}}svg,img{{display:block;max-width:100%}}h1,h2,h3{{font-weight:600;letter-spacing:-.045em;line-height:.96}}.paper{{background:{PAPER} url(file://{D}paper.webp) 0 0/900px}}.m{{font-family:Mono;letter-spacing:-.02em}}"""
main = lambda way='colour', w='100%': f'<div style="width:{w}">{stack(*WAYS[way])}</div>'
mark = lambda way='colour', w='100%': f'<div style="width:{w}">{V["logo/mark/halisi-mark-" + way.replace(" ", "-")]}</div>'
pic = lambda f, st='': f'<img src="file://{D}{f}" style="{st}">'
# posts: (folder/name, width, height, body, background)
def words(w, h, title, note, way, size, bg, fg, art='', pad=.075):
    p = round(min(w, h) * pad); return f'<div class="{"paper" if bg == "paper" else ""}" style="position:relative;overflow:hidden;width:{w}px;height:{h}px;padding:{p}px;color:{fg};{"" if bg == "paper" else "background:" + bg}">{art}<div style="position:relative;height:100%;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start"><h1 style="font-size:{size}px">{title}</h1><div style="width:100%;display:flex;justify-content:space-between;align-items:flex-end;gap:40px"><p style="font-size:{size*.27:.0f}px;line-height:1.3;max-width:20em">{note}</p>{main(way, f"{size*2.1:.0f}px") if way else ""}</div></div></div>'
ab = lambda f, css: pic(f, 'position:absolute;max-width:none;' + css)
def wide(w, h, logo, size, art): return f'<div class="paper" style="position:relative;overflow:hidden;width:{w}px;height:{h}px;color:{INK}">{art}<div style="position:absolute;left:{h*.12:.0f}px;top:{h*.12:.0f}px;bottom:{h*.12:.0f}px;display:flex;flex-direction:column;justify-content:space-between">{main("colour", f"{logo}px")}<h1 style="font-size:{size}px">Your business,<br>well placed.</h1></div></div>'
JOBS = [
 ('social/profile picture', 1080, 1080, f'<div style="width:1080px;height:1080px;background:{BLOOM};display:grid;place-items:center">{mark("colour", "50%")}</div>'),
 ('social/profile picture dark', 1080, 1080, f'<div style="width:1080px;height:1080px;background:{INK};display:grid;place-items:center">{mark("on dark", "50%")}</div>'),
 ('social/post well placed', 1080, 1350, words(1080, 1350, 'Your business,<br>well placed.', SITE, 'colour', 136, 'paper', INK, ab('air.webp', 'width:1180px;left:-40px;top:380px;mix-blend-mode:multiply'))),
 ('social/post we went in first', 1080, 1350, words(1080, 1350, 'We went<br>in first.', 'Offices, godowns and shops to let in Nairobi.', 'white', 178, JAC, '#fff')),
 ('social/post papers land visit', 1080, 1350, words(1080, 1350, 'Papers.<br>Land search.<br>Site visit.', 'Before any space<br>goes up.', 'on dark', 150, INK, '#fff')),
 ('social/post on the plan', 1080, 1350, words(1080, 1350, 'Drawn, measured,<br>walked.', SITE, 'colour', 118, BLOOM, INK, ab('plan.svg', 'width:1000px;left:40px;top:470px'))),
 ('social/story well placed', 1080, 1920, words(1080, 1920, '<span style="display:block;padding-top:170px">Your business,<br>well placed.</span>', SITE, 'colour', 136, 'paper', INK, ab('air.webp', 'width:1240px;left:-70px;top:660px;mix-blend-mode:multiply'), .085).replace('height:100%;display:flex', 'height:calc(100% - 170px);display:flex')),
 ('social/share picture 1200 x 630', 1200, 630, wide(1200, 630, 240, 82, ab('air.webp', 'width:780px;right:-70px;top:-10px;mix-blend-mode:multiply'))),
 ('social/cover facebook 1640 x 624', 1640, 624, wide(1640, 624, 250, 96, ab('air.webp', 'width:860px;right:40px;top:0;mix-blend-mode:multiply'))),
 ('social/cover x 1500 x 500', 1500, 500, f'<div class="paper" style="position:relative;overflow:hidden;width:1500px;height:500px">{ab("air.webp", "width:720px;right:20px;top:-10px;mix-blend-mode:multiply")}<h1 style="position:absolute;left:70px;top:80px;font-size:92px">Your business,<br>well placed.</h1></div>'),
 ('social/cover linkedin 1128 x 191', 1128, 191, f'<div class="paper" style="position:relative;overflow:hidden;width:1128px;height:191px">{ab("word.svg", "width:430px;right:30px;top:14px")}<h1 style="position:absolute;left:300px;top:46px;font-size:48px">Your business,<br>well placed.</h1></div>'),
]
MM = 96 / 25.4
card = lambda inner, bg: f'<div class="{"paper" if bg == "paper" else ""}" style="width:344px;height:231px;position:relative;overflow:hidden;{"" if bg == "paper" else "background:" + bg};break-after:page">{inner}</div>'
CARD = card(f'<div style="position:absolute;left:10mm;top:10mm">{main("colour", "31mm")}</div><div style="position:absolute;left:10mm;bottom:10mm;font-size:8.6pt;line-height:1.5"><b style="font-size:12.5pt;letter-spacing:-.03em;font-weight:600">Samuel Ogera</b><br>{TEL}<br>{MAIL}<br>{SITE}</div>', '#fff') + card(f'<div style="position:absolute;left:10mm;bottom:9mm;color:#fff"><h1 style="font-size:25pt">Your business,<br>well placed.</h1></div><div style="position:absolute;right:10mm;top:10mm">{mark("white", "11mm")}</div>', JAC)
LETTER = f'<div style="width:210mm;height:297mm;position:relative;background:#fff"><div style="position:absolute;left:20mm;top:18mm">{main("colour", "42mm")}</div><p style="position:absolute;left:20mm;right:20mm;bottom:14mm;font-size:8.5pt;color:{MUTE};display:flex;justify-content:space-between"><span>{SITE}</span><span>{MAIL}</span><span>{TEL}</span><span>Made by Vora</span></p></div>'
TOLET = f'<div style="width:1610px;height:1145px;position:relative;background:{BLOOM};overflow:hidden"><h1 style="position:absolute;left:24mm;top:24mm;font-size:250pt">To let.</h1><div style="position:absolute;left:24mm;bottom:24mm">{main("colour", "135mm")}</div><p style="position:absolute;right:24mm;bottom:22mm;font-size:34pt;line-height:1.3;text-align:right;font-weight:600;letter-spacing:-.02em">{TEL}<br>{SITE}</p></div>'
sheet = lambda body, st='', cls='paper': f'<section class="{cls}" style="width:1600px;height:1000px;padding:84px 90px;position:relative;overflow:hidden;break-after:page;{st}">{body}</section>'
head = lambda t, p, w=560: f'<div style="display:flex;justify-content:space-between;gap:80px;align-items:flex-start"><h2 style="font-size:92px">{t}</h2><p style="width:{w}px;flex:none;padding-top:8px">{p}</p></div>'
box = lambda inner, bg='#fff', st='': f'<div style="background:{bg};border-radius:28px;display:grid;place-items:center;{st}">{inner}</div>'
low = 'position:absolute;left:90px;right:90px;bottom:84px;display:grid;gap:20px;'
grid = f'<svg viewBox="-2 -2 68 68" width="470">{"".join(f"<path d=\'M{i*4} 0V64M0 {i*4}H64\' stroke=\'{JAC}\' stroke-opacity=\'.3\' stroke-width=\'.12\'/>" for i in range(17))}{mk(INK, JAC)}</svg>'
stamp = ''
no = [('Stretch it', 'transform:scaleX(1.5)', 'colour'), ('Tilt it', 'transform:rotate(-16deg)', 'colour'), ('Change its colours', 'filter:hue-rotate(230deg) saturate(1.6)', 'colour'), ('Set it on a busy photo', '', 'photo')]
soc = lambda n: f'<img src="file://{K}/social/{n}.png" style="height:560px;border-radius:18px">'
GUIDE = [
 sheet(f'{main("colour", "250px")}{ab("air.webp", "width:1180px;right:-40px;top:60px;mix-blend-mode:multiply")}<h1 style="position:absolute;left:90px;bottom:84px;font-size:150px">Brand<br>guide.</h1>'),
 sheet(head('The idea', 'Halisi is Swahili for genuine. We speak only about what we have seen. The mark is an H made of two gateposts. The diamond is the beacon a surveyor sets in the ground to prove someone was there.') + ab('word.svg', 'width:1420px;left:90px;bottom:40px')),
 sheet(head('The logo', 'The name in two lines beside the mark. Use this one first. On dark and on photos, use the white and lilac one. Black and white are for stamps, engraving and one-colour print.') + f'<div style="{low}grid-template-columns:1.25fr 1fr;grid-template-rows:290px 290px">{box(main("colour", "460px"), "#fff", "grid-row:span 2")}{box(main("on dark", "300px"), INK)}<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">{box(main("black", "220px"))}{box(main("white", "220px"), JAC)}</div></div>'),
 sheet(head('How it is built', 'Drawn on a square of 64. Posts are 20 wide, the gap round the diamond is 3. Keep space as wide as one post clear on every side.') + f'<div style="{low}grid-template-columns:1fr 1fr 1fr;grid-template-rows:590px">{box(f"<div style=\'width:400px\'>{grid}</div>")}{box(f"<div style=\'padding:52px;outline:2px dashed {JAC}\'>{main('colour', '280px')}</div>")}<div style="background:#fff;border-radius:28px;padding:44px;display:flex;flex-direction:column;justify-content:space-between"><div style="display:flex;align-items:flex-end;gap:30px">{mark("colour", "130px")}{mark("colour", "64px")}{mark("colour", "32px")}<div style="width:18px">{V["logo/mark/halisi-mark-small-under-24px"]}</div></div><div>{main("colour", "110px")}<p style="margin-top:28px">Smallest logo: 110 pixels or 24 mm wide. Below that use the mark alone. Under 24 pixels use the small mark, its gap is wider.</p></div></div></div>'),
 sheet(head('Please do not', 'The mark is strong because it never changes. If it does not fit, use another file from the kit.') + f'<div style="{low}grid-template-columns:repeat(4,1fr);grid-template-rows:440px auto">' + ''.join(box(f'<div style="{s}">{main("colour", "210px")}</div>') if w != 'photo' else f'<div style="border-radius:28px;background:url(file://{PUB}/img/bays.webp) center/cover;display:grid;place-items:center">{main("colour", "210px")}</div>' for _, s, w in no) + ''.join(f'<p>{t}</p>' for t, _, _ in no) + '</div>'),
 sheet(head('Colour', 'Nairobi turns this violet every October. Paper first, ink for words, one lilac wash. Jacaranda stays small, so people look at it.') + f'<div style="{low}grid-template-columns:1fr 2fr 1.4fr 1fr 1.2fr;grid-template-rows:560px;gap:0;border-radius:28px;overflow:hidden">' + ''.join(f'<div style="background:{h};color:{c};padding:30px;display:flex;flex-direction:column;justify-content:space-between"><div><b style="font-size:32px;letter-spacing:-.03em;font-weight:600">{n}</b><p style="font-size:19px">{u}</p></div><p class="m" style="font-size:18px">{h}<br>{rgb(h)}</p></div>' for n, h, c, u in COL) + '</div>'),
 sheet(head('Type', 'Schibsted Grotesk for every word. It was made for newspapers, so it is plain and sure. Geist Mono only for figures in lists. Both are free to use.') + f'<h1 style="position:absolute;left:82px;bottom:70px;font-size:310px;letter-spacing:-.06em">Aa Gg</h1><div style="position:absolute;right:90px;bottom:84px;width:560px;display:grid;gap:52px"><div><h3 style="font-size:76px;margin-bottom:12px">Well placed.</h3><p style="color:{MUTE}">Headlines: semi-bold, tight, one short line</p></div><div><p>Our own team visits each space, meets the owner and searches the title.</p><p style="color:{MUTE}">Reading: regular, 17 pixels or more</p></div><div><p class="m">3,200 sq ft &nbsp; 12 Dec 2026 &nbsp; HS-0142</p><p style="color:{MUTE}">Figures: Geist Mono</p></div></div>'),
 sheet(head('Drawings', 'Pencil on paper, the way an architect works a building out. Straight lines cross at the corners. Violet marks one thing only. One drawing a page.') + f'<div style="{low}grid-template-columns:940px 1fr;align-items:end">{pic("plan.svg", "width:940px")}{pic("sign.svg", "width:460px")}</div>'),
 sheet(head('Photos', 'The space, not people. Stand in the doorway, hold the phone level, use daylight. No filters and no 3D pictures. These are stock photos that show the standard. Replace them with ours.') + f'<div style="{low}grid-template-columns:1fr 1fr;grid-template-rows:540px">' + ''.join(f'<div style="border-radius:28px;background:url(file://{PUB}/img/{f}.webp) center/cover"></div>' for f in ('godown-a', 'office-a')) + '</div>'),
 sheet(head('Voice', 'A calm person who walked the plot, measured it and wrote it down. Exact, short, never excited.') + f'<div style="{low}grid-template-columns:1fr 1fr;gap:0 70px;font-size:36px;line-height:1.25;letter-spacing:-.02em">' + ''.join(f'<p style="padding:52px 0;border-top:1.5px solid #cfcbd6;color:{MUTE};text-decoration:line-through;text-decoration-thickness:1.5px">{a}</p><p style="padding:52px 0;border-top:1.5px solid {INK}">{b}</p>' for a, b in [('Prime space, hurry while it lasts!', 'Office, Westlands. 3,200 sq ft. Free now.'), ('Trusted by thousands of businesses', 'We visited it on 9 December.'), ('Oops! Something went wrong', 'Please add a Kenyan mobile number.')]) + '</div>'),
 sheet(head('Worn', 'Mock-ups. The name on the card is a sample. The site vest, by day and by night, is in the mockups folder.') + f'<div style="{low}grid-template-columns:1fr 1fr;grid-template-rows:570px">' + ''.join(f'<div style="border-radius:28px;background:url(&quot;file://{K}/mockups/{f}.jpg&quot;) {p}/cover"></div>' for f, p in [('staff-card', 'center'), ('shirt', 'center')]) + '</div>'),
 sheet(head('Posted', 'One line, one picture or none, the logo at the foot. The files are in the social folder, ready to post.') + f'<div style="{low}grid-template-columns:repeat(4,auto);justify-content:space-between">{soc("post well placed")}{soc("post we went in first")}{soc("post papers land visit")}{soc("post on the plan")}</div>'.replace('height:560px', 'height:430px')),
 sheet(f'<div style="color:#fff">{main("white", "250px")}<h1 style="position:absolute;left:90px;bottom:84px;font-size:120px">Your business,<br>well placed.</h1><p style="position:absolute;right:90px;bottom:90px;text-align:right">{SITE}<br>{MAIL}<br>{TEL}<br><br>Made by Vora, December 2026</p></div>', f'background:{JAC}', ''),
]
# the film: the two posts slide in, the diamond turns and drops home, the name follows
FILM = f"""<div id="f" style="position:fixed;inset:0;display:grid;place-items:center"><svg id="s" viewBox="0 0 {LW:.1f} 172" style="overflow:visible"><defs><clipPath id="c"><rect x="{M+24}" y="-30" width="{S['w']+40}" height="240"/></clipPath></defs><g id="g"><g transform="scale({M/58:.4f}) translate(-3 -3)"><path id="l" fill="{INK}"/><path id="r" fill="{INK}"/><path id="b" d="{G['beacon']}" fill="{JAC}"/></g></g><g id="w" clip-path="url(#c)"><g id="n"><path d="{S['a']}" fill="{INK}"/></g><g id="o"><path d="{S['b']}" fill="{JAC}"/></g></g></svg></div>
<script>const P={json.dumps(G['posts'])}.split('Z').filter(Boolean),E=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),4),A=(t,a,b)=>E((t-a)/(b-a));l.setAttribute('d',P[0]+'Z');r.setAttribute('d',P[1]+'Z');
window.at=t=>{{const p=A(t,.1,1.1),d=A(t,.7,1.7),q=A(t,1.55,2.5),y=A(t,1.75,2.7),out=1;l.setAttribute('transform',`translate(${{-46*(1-p)}} 0)`);r.setAttribute('transform',`translate(${{46*(1-p)}} 0)`);l.style.opacity=r.style.opacity=Math.min(1,p*1.6);
b.setAttribute('transform',`translate(0 ${{-62*(1-d)}}) rotate(${{-180*(1-d)}} 32 32)`);b.style.opacity=Math.min(1,d*3);const m={M+30},z=({LW:.1f}-{M})/2*(1-q);g.setAttribute('transform',`translate(${{z}} 0)`);w.setAttribute('transform',`translate(${{z}} 0)`);n.setAttribute('transform',`translate(${{m-{S['w']+60}*(1-q)}} 0)`);o.setAttribute('transform',`translate(${{m-{S['w']+60}*(1-y)}} 0)`)}}</script>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox', '--allow-file-access-from-files']); T = '/tmp/kit.html'
    def show(g, body, extra=''): open(T, 'w').write(f'<!doctype html><meta charset="utf-8"><style>{CSS}{extra}</style><body>{body}'); g.goto('file://' + T); g.evaluate('document.fonts.ready'); g.wait_for_timeout(350)
    g = b.new_page()
    for n, s in V.items():
        x, y, w, h = map(float, re.search(r'viewBox="([^"]+)"', s).group(1).split()); W = 1024 if n.startswith('icons') or 'mark/' in n else 2400; H = round(W * h / w); g.set_viewport_size({'width': W, 'height': H}); g.set_content(f'<style>body{{margin:0}}svg{{width:{W}px;height:{H}px;display:block}}</style>{s}'); g.screenshot(path=f'{K}/{n}.png', omit_background=True)
        if n.startswith('logo/main'): g.set_content(f'<style>@page{{margin:0}}body{{margin:0}}svg{{width:600px;display:block}}</style>{s}'); g.pdf(path=f'{K}/{n}.pdf', width='600px', height=f'{600*h/w+1:.0f}px', print_background=True, page_ranges='1')
    for s in (16, 32, 48, 180, 192, 512): Image.open(f'{K}/icons/{"favicon" if s < 100 else "app-lilac"}.png').resize((s, s), Image.LANCZOS).save(f'{K}/icons/{"favicon" if s < 100 else "app-icon"}-{s}.png')
    Image.open(f'{K}/icons/favicon.png').save(f'{K}/icons/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
    os.makedirs(K + '/social'); os.makedirs(K + '/print'); os.makedirs(K + '/motion')
    for n, w, h, body in JOBS: g.set_viewport_size({'width': w, 'height': h}); show(g, body); g.screenshot(path=f'{K}/{n}.png')
    for n, body, w, h in [('business card', CARD, '344px', '231px'), ('letterhead', LETTER, '210mm', '297mm'), ('to let sign A3', TOLET, '1610px', '1145px'), ('../Halisi Spaces brand guide', ''.join(GUIDE), '1600px', '1000px')]:
        show(g, body, '@page{margin:0}'); g.pdf(path=f'{K}/print/{n}.pdf', width=w, height=h, print_background=True)
    for n, w, h, lw in [('wide 1920 x 1080', 1920, 1080, 860), ('square 1080 x 1080', 1080, 1080, 680), ('story 1080 x 1920', 1080, 1920, 720)]:
        g = b.new_page(viewport={'width': w, 'height': h}); show(g, FILM, f'body{{background:{PAPER}}}#s{{width:{lw}px}}')
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-r', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{K}/motion/halisi-spaces {n}.mp4'], stdin=subprocess.PIPE)
        for i in range(120): g.evaluate(f'at({i/30})'); ff.stdin.write(g.screenshot(type='jpeg', quality=97))
        ff.stdin.close(); ff.wait()
    b.close()
put('print/email signature.html', f'<table cellpadding="0" cellspacing="0" style="font:15px/1.5 Arial,sans-serif;color:{INK}"><tr><td style="padding-right:18px"><img src="https://{SITE}/img/app-icon.png" width="56" height="56" alt="Halisi Spaces" style="border-radius:12px;display:block"></td><td><b>Samuel Ogera</b><br>Halisi Spaces<br><a href="mailto:{MAIL}" style="color:{JAC}">{MAIL}</a><br>{TEL}<br><a href="https://{SITE}" style="color:{JAC}">{SITE}</a></td></tr></table>\n')
put('Read me first.txt', f"""HALISI SPACES BRAND KIT

Start with "Halisi Spaces brand guide.pdf".

logo/main       Use this first. SVG or PDF for print and signs, PNG for documents.
logo/one line   For long, low places.
logo/mark       The mark alone. Use the small file under 24 pixels.
icons           App icon and the small icon in a browser tab.
colours         Hex and RGB, and a file for the web.
fonts           Install the two .ttf files. Free to use, licences inside.
drawings        The pencil drawings from the website.
social          Profile pictures, covers, posts and a story, ready to upload.
print           Business card (85 x 55 mm, 3 mm bleed), letterhead (A4), To let sign (A3, 3 mm bleed), email signature.
motion          The logo film, silent, 4 seconds, in three shapes.
mockups         Staff card, shirt and vest. The name on the card is a sample.

{SITE}
{MAIL}
{TEL}
Made by Vora
""")
