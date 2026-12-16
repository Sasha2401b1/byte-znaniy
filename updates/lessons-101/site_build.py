"""Статическая сборка каталога «Байт знаний» поверх версии 1.0.1."""
import re
import json
from html import escape
from pathlib import Path
from hashlib import sha256

CATALOG = 'collection/catalog.json'
CARD = re.compile(r'<article\b[^>]*class="card [^>]*data-id="([^"]+)"[^>]*>.*?</article>',re.S)
FOLDERS = {'tech':'trud','it':'informatika'}
SUBJECTS = {'tech':'Труд','it':'Информатика'}
def need(ok,msg):
    if not ok: raise ValueError(msg)

def once(s,old,new):
    need(s.count(old)==1,'Проверьте структуру страницы: '+old[:60])
    return s.replace(old,new)

def pdfcard(x,template):
    label=escape(x['title'],quote=True)
    file=x['entry']
    ident=x['id']
    grade=x['grade']
    subject=x['subject']
    number=x['lessonNumber']
    top=template[template.index('<div class="card-top">'):template.index('<div class="bz-topic">')]
    top=re.sub(r'data-bookmark="[^"]+"','data-bookmark="'+ident+'"',top)
    top=re.sub(r'aria-label="В закладки[^"]*"',lambda m:'aria-label="В закладки — '+label+'"',top)
    top=re.sub(r'<span class="level">.*?</span>','<span class="level">%d класс</span>'%grade,top)
    size=('%0.1f МБ'%(x['bytes']/1048576)).replace('.',',') if x['bytes']>=1048576 else '%d КБ'%((x['bytes']+1023)//1024)
    name=escape('%d класс — %s — Урок %s — %s.pdf'%(grade,SUBJECTS[subject],number,x['title']),quote=True)
    return (f'<article class="card theme-{subject} lesson-pdf" data-id="{ident}" data-kind="{x["kind"]}" '
            f'data-subject="{subject}" data-section="{subject}" data-grade="{grade}" data-tags="PDF {x["type"]}" data-title="{label}">'
            +top+f'<div class="bz-topic"><span>Урок № {number}</span><strong>PDF</strong></div>'
            f'<h3><a href="{file}" target="_blank" rel="noopener">{label}</a></h3>'
            f'<p>{x["type"]} · {x["pages"]} стр. · {size}</p>'
            f'<div class="actions"><a class="read" target="_blank" rel="noopener" href="{file}" aria-label="Открыть — {label}">Открыть ↗</a>'
            f'<a class="getfile" href="{file}" download="{name}" aria-label="Скачать PDF — {label}">Скачать PDF ↓</a></div></article>')

def order(x):
    first=int(str(x.get('lessonNumber') or 999).split('–')[0])
    return x['grade'],{'it':0,'tech':1,'project':2}[x['subject']],first,x.get('format')=='short-html'

CSS="""
.bz-levels{display:flex;flex-wrap:wrap;gap:clamp(5px,.65vw,10px);margin-top:1.2rem}
.bz-levels a{box-sizing:border-box;display:grid;place-items:center;min-height:44px;min-width:44px;padding:0 .6rem;border-radius:12px;background:#fff;color:#123e91;font-weight:800;font-size:1.1rem;box-shadow:0 2px 6px #0016352b}
.bz-levels a:hover,.bz-levels a:focus-visible{background:#d6edff;color:#092455;outline:2px solid #6cc3ff;outline-offset:2px}
.lesson-pdf .bz-topic strong{background:#e8f4ff;color:#1557a0}
.theme-tech.lesson-pdf .bz-topic strong{background:#e1f6ed;color:#136249}
.lesson-pdf .getfile{display:inline-flex;align-items:center}
.lesson-pdf .actions{gap:.4rem;flex-wrap:wrap}
.lesson-pdf h3{overflow-wrap:anywhere}
.formats{flex-wrap:wrap}
@media(max-width:620px){
 .bz-levels{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));width:min(100%,345px);gap:5px;margin-top:12px}
 .bz-levels a{padding:0;min-width:0;min-height:40px;font-size:1rem;border-radius:9px}
 .feature .feature-copy{width:100%;box-sizing:border-box}
}
"""
def render(base, manifest):
    doc=json.loads((base/CATALOG).read_text(encoding='utf-8-sig'))
    home=(base/'index.html').read_text(encoding='utf-8')
    js=(base/'assets/byte.js').read_text(encoding='utf-8')
    items=doc['items']
    matches=list(CARD.finditer(home))
    cards={m.group(1):m.group() for m in matches}
    expected={x['id'] for x in items}
    need('stranger' not in expected and 'comics/stranger/' not in home,'Проверьте отложенный выпуск')
    need(len(matches)==len(cards)==len(items) and set(cards)==expected,'Состав каталога изменился')
    templates={s:next(cards[x['id']] for x in items if x['subject']==s and x['kind']=='n') for s in SUBJECTS}
    for x in manifest:
        x=dict(x)
        need(x['id'] not in cards and x['format']=='pdf','Повтор карточки или неверный тип')
        prefix='materials/%s/%02d/%03d/'%(FOLDERS[x['subject']],x['grade'],int(x['lessonNumber']))
        need(x['entry'].startswith(prefix) and re.fullmatch(r'[a-z0-9-]+\.pdf',x['entry'][len(prefix):]),'Неверный путь PDF')
        if 'variantOf' in x:
            main=next(i for i in items if i['id']==x['variantOf'])
            need(main['title']==x['title'] and main['grade']==x['grade'] and main['lessonNumber']==x['lessonNumber'],'Разные темы у групп')
            main['variants']=[x]
            row=cards[main['id']]
            actions=''
            for v in (main,x):
                group=escape(v['classLabel'])
                name=group+' — '+escape(v['title'])+'.pdf'
                actions+=('<div class="actions"><a class="read" target="_blank" rel="noopener" href="'+v['entry']+'">'+group+' · Открыть ↗</a>'
                          '<a class="getfile" href="'+v['entry']+'" download="'+name+'" aria-label="Скачать PDF для '+group+'">Скачать PDF ↓</a></div>')
            cards[main['id']]=row[:row.index('<div class="actions">')]+actions+'</article>'
            continue
        cards[x['id']]=pdfcard(x,templates[x['subject']])
        items.append(x)
    items.sort(key=order)
    for num,x in enumerate(items,1):
        if x['format']=='pdf': x['order']=num
    home=home[:matches[0].start()]+''.join(cards[x['id']] for x in items)+home[matches[-1].end():]
    levels=''.join(f'<a href="index.html?grade={g}#materials" aria-label="{g} класс">{g}</a>' for g in range(5,12))
    nav='<nav class="bz-levels" aria-label="Класс">'+levels+'</nav>'
    home=once(home,re.search(r'<div class="cta-row">.*?</div>',home,re.S).group(),nav)
    home=once(home,'<button data-kindpick="b">Краткие уроки</button>','<button data-kindpick="b">Краткие уроки</button><button data-kindpick="test">Контрольные</button><button data-kindpick="pdf">PDF</button>')
    doc['kinds']['test']='Контрольная работа'
    home=once(home,'</head>','<link rel="stylesheet" href="assets/lessons-101.css"></head>')
    home=once(home,'© 2026 Бойко Александр Сергеевич</p>','© 2026 Бойко Александр Сергеевич · v1.0.1</p>')
    home=once(home,'assets/byte.js?v=order-101b','assets/byte-lessons-101.js')
    js=once(js,"!['5','6'].includes(grade)","!['5','6','7','8','9'].includes(grade)")
    js=once(js,"d.tags,d.grade","d.tags,d.title,d.grade")
    js=once(js,'if(!kinds.has(format))',"""if(eligible.some(el=>el.classList.contains('lesson-pdf')))kinds.add('pdf');
    if(!kinds.has(format))""")
    js=once(js,"eligible.filter(el=>!format||el.dataset.kind===format)","eligible.filter(el=>!format||el.dataset.kind===format||(format==='pdf'&&el.classList.contains('lesson-pdf')))")
    doc['pdfCount']=len(manifest)
    if 'count' in doc: doc['count']=len(items)
    return {'index.html':home,CATALOG:json.dumps(doc,ensure_ascii=False,indent=2),
            'assets/byte-lessons-101.js':js,'assets/lessons-101.css':CSS}

def digest(p):
    h=sha256()
    with p.open('rb') as f:
        for buf in iter(lambda:f.read(1024*1024),b''): h.update(buf)
    return h.hexdigest()
def audit(root,manifest):
    doc=json.loads((root/CATALOG).read_text(encoding='utf-8'))
    cards=dict((m.group(1),m.group()) for m in CARD.finditer((root/'index.html').read_text(encoding='utf-8')))
    paths=set()
    need(not (root/'comics/stranger').exists(),'Проверьте скрытый выпуск')
    need(len(cards)==len(doc['items']) and len(cards)==len(set(x['id'] for x in doc['items'])),'Ошибка карточек')
    for x in doc['items']:
        fn=x['entry']
        need((root/fn).is_file() and ('href="'+fn+'"') in cards[x['id']],'Нет ссылки или файла '+fn)
    for x in manifest:
        fn=x['entry']
        p=root/fn
        need(fn not in paths and p.stat().st_size==x['bytes'] and digest(p)==x['sha256'],'Контрольная сумма '+fn)
        with p.open('rb') as stream: need(stream.read(5)==b'%PDF-',fn)
        paths.add(fn)
    need(paths=={p.relative_to(root).as_posix() for p in root.rglob('*.pdf')},'Проверьте состав PDF')
    need({v['entry'] for x in doc['items'] if x['format']=='pdf' for v in [x]+x.get('variants',[])}==paths,'Ошибка списка PDF')
    for x in manifest:
        need(('href="'+x['entry']+'"') in cards[x.get('variantOf',x['id'])],'Не указана ссылка на PDF')
    return len(cards)
