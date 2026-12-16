"""Пакет обновления каталога для byteznaniy.ru. Запуск под alex без sudo."""
import argparse, json, os, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from hashlib import sha256
from site_build import render, audit, digest, need, CATALOG

BASE=Path('/var/www/byteznaniy')
REL=BASE/'releases'
STATE=BASE/'.byte-update'
LIVE=BASE/'public'
SITE='byteznaniy.ru'
ZIP=Path(sys.argv[0]).resolve()
BASEFILES=['index.html',CATALOG,'assets/byte.js']
def saved(p,text):
    with tempfile.NamedTemporaryFile(dir=str(p.parent),delete=False) as t:
        t.write(text.encode('utf8'))
    os.replace(t.name,str(p))

def samebase(p,checks):
    return all((p/k).is_file() and digest(p/k)==checks[k] for k in BASEFILES)

def valid(p):
    need(p.parent==REL and re.fullmatch('[a-f0-9]{40}',p.name) and not p.is_symlink() and p.is_dir(),'Проверьте releases/public.')
    need(not (p/'comics/stranger').exists() and 'comics/stranger/' not in (p/'index.html').read_text(encoding='utf8'),'Проверьте скрытый выпуск.')
    need(not any(f.is_symlink() for f in p.rglob('*')),'Обнаружена символическая ссылка внутри версии.')

def point(p):
    with tempfile.TemporaryDirectory(dir=str(STATE)) as tmp:
        link=Path(tmp)/'public'
        os.symlink(str(p),str(link))
        os.replace(str(link),str(LIVE))

def smoke(p,files):
    opts=['curl','-q','--noproxy','*','--resolve',SITE+':443:127.0.0.1','-sS','--max-time','20']
    for name in ['index.html',CATALOG]+files:
        url='https://'+SITE+'/'+('' if name=='index.html' else name)
        buf=subprocess.check_output(opts+['-f',url],timeout=25)
        need(buf==(p/name).read_bytes(),'Содержимое сайта не совпадает с файлом '+name)
    code=subprocess.check_output(opts+['-o','/dev/null','-w','%{http_code}','https://'+SITE+'/comics/stranger/index.html'],timeout=25)
    need(code in (b'404',b'410'),'Проверьте недоступность отложенного выпуска.')

def switch(old,new,tests):
    need(LIVE.resolve()==old,'Активная версия изменилась.')
    point(new)
    try:
        smoke(new,tests)
        saved(STATE/'previous',old.name+'\n')
    except BaseException:
        point(old)
        print('Восстановлена версия',old.name)
        raise
    print('Активная версия:',new.name)

def stage(old,tmp,z,manifest,changes):
    shutil.copytree(str(old),str(tmp))
    for name,data in changes.items():
        dest=tmp/name
        need(name in BASEFILES or not dest.exists(),'Файл уже существует: '+name)
        dest.write_bytes(data.encode('utf-8'))
        dest.chmod(0o644)
    for it in manifest:
        name=it['entry']
        dest=tmp/name
        dest.parent.mkdir(parents=True,exist_ok=True)
        with z.open(name) as src,dest.open('xb') as f: shutil.copyfileobj(src,f)
        dest.chmod(0o644)
    tmp.chmod(0o755)
    return audit(tmp,manifest)

def main():
    import fcntl
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group()
    for flag in ['check','status','rollback']:
        group.add_argument('--'+flag,action='store_true')
    args=parser.parse_args()
    need(os.geteuid()!=0,'Запускайте под alex, без sudo.')
    need(LIVE.is_symlink() and STATE.is_dir() and REL.is_dir() and not STATE.is_symlink() and not REL.is_symlink(),'Нужна установленная версия 1.0.1.')
    os.umask(0o022)
    with (STATE/'lock').open('a') as lock,zipfile.ZipFile(str(ZIP)) as z:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        old=LIVE.resolve()
        valid(old)
        manifest=json.loads(z.read('manifest.json').decode('utf8'))
        checks=json.loads(z.read('base.json').decode('utf8'))
        tag=sha256(('lessons-'+digest(ZIP)).encode()).hexdigest()[:40]
        new=REL/tag
        pin=STATE/('lessons-parent-'+tag)
        tests=['assets/byte-lessons-101.js','assets/lessons-101.css']+[next(i['entry'] for i in manifest if i['subject']==s) for s in ('tech','it')]
        if args.status:
            print('Версия:',old.name,'Материалов:',len(json.loads((old/CATALOG).read_text(encoding='utf8'))['items']))
            if old==new: audit(old,manifest)
            smoke(old,tests if old==new else [])
            return
        if args.rollback:
            need(old==new and pin.is_file(),'Текущая версия не принадлежит этому пакету.')
            prev=REL/pin.read_text().strip()
            valid(prev)
            need(samebase(prev,checks),'Сохранённая версия изменилась.')
            switch(old,prev,[])
            return
        if old==new:
            print('Эта версия уже установлена. Материалов:',audit(old,manifest))
            smoke(old,tests)
            return
        need(samebase(old,checks),'После сборки исходный каталог или оформление изменились. Обновление не применялось.')
        changes=render(old,manifest)
        need(not new.is_symlink(),'Недопустимая ссылка на версию.')
        if not new.exists():
            size=sum(x.stat().st_size for x in old.rglob('*') if x.is_file())+sum(x['bytes'] for x in manifest)
            need(shutil.disk_usage(str(REL)).free>size+256*1024**2,'Недостаточно места для копии.')
            with tempfile.TemporaryDirectory(dir=str(REL)) as work:
                tmp=Path(work)/'build'
                count=stage(old,tmp,z,manifest,changes)
                print('Проверено материалов:',count,'PDF:',len(manifest))
                os.rename(str(tmp),str(new))
        else:
            valid(new)
            audit(new,manifest)
            for k,v in changes.items(): need((new/k).read_bytes()==v.encode('utf8'),'Изменилась сборка '+k)
        if args.check:
            print('Проверка пройдена. Действующий сайт не менялся.')
            return
        saved(pin,old.name+'\n')
        (STATE/'sources').mkdir(mode=0o700,exist_ok=True)
        origin=STATE/'sources'/old.name
        saved(STATE/'sources'/tag,(origin.read_text().strip() if origin.exists() else old.name)+'\n')
        switch(old,new,tests)
        print('Проверены HTTPS, главная, каталог, стили и PDF обоих предметов.')
if __name__=='__main__':
    try: main()
    except (Exception, KeyboardInterrupt) as e:
        print('Ошибка:',str(e) or 'операция прервана', file=sys.stderr)
        sys.exit(1)
