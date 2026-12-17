#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Автопубликация «Байта знаний» из GitHub main (AlmaLinux 8, Python 3.6+).

Только для готовой статики с releaseFormat=byte-static-v1 в collection/catalog.json.
Требуется установленный обновлятор 1.0.1. Исходный ZIP не изменяется.
Версия 1.1: поддержка утверждённого выпуска «Незнакомец в белом».
Установка под alex: python3 ~/byte-auto-1.1.py --install
Далее: --status, --now, --pause, --resume, --rollback, --remove.
--pause и --rollback приостанавливают только автопубликацию. --resume сразу
сверяет main и возобновляет публикацию. --remove отключает и удаляет таймер
и юнит, оставляя сайт, установщик, журнал и файл этой программы.
"""
import argparse
import datetime
import fcntl
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import subprocess as sp
import sys
import tempfile
import zipfile

USER = 'alex'
HOME = Path('/home/alex')
ROOT = Path('/var/www/byteznaniy')
STATE = ROOT/'.byte-update'
LIVE = ROOT/'public'
ZIP = HOME/'byte-update.zip'
REPO = 'https://github.com/Sasha2401b1/byte-znaniy.git'
BRANCH = 'refs/heads/main'
NAME = 'byte-github'
UNITS = Path('/etc/systemd/system')
PYTHON = '/usr/bin/python3'
SYS = '/usr/bin/systemctl'
GIT = '/usr/bin/git'
FLAGS = STATE/'github-auto.json'
SCRIPT = STATE/'github-auto.py'
LOG = STATE/'github-auto.log'
CONTROL = STATE/'github-auto.lock'
MARKER = '# Managed by byte-auto.py for byteznaniy.ru'
SERVICE = MARKER + """
[Unit]
Description=Byte Znaniy - check GitHub main and publish verified changes
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=alex
WorkingDirectory=/var/www/byteznaniy
Environment=HOME=/home/alex LANG=C.UTF-8 PYTHONIOENCODING=utf-8 GIT_TERMINAL_PROMPT=0 PATH=/usr/bin:/bin
ExecStart=/usr/bin/python3 -I /var/www/byteznaniy/.byte-update/github-auto.py --tick
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=full
ProtectHome=read-only
TimeoutStartSec=30min
UMask=0022
"""
TIMER = MARKER + """
[Unit]
Description=Byte Znaniy - monitor GitHub main every five minutes

[Timer]
OnActiveSec=30s
OnUnitInactiveSec=5min
AccuracySec=5s
Unit=byte-github.service

[Install]
WantedBy=timers.target
"""

def need(test, message):
    if not test:
        raise RuntimeError(message)

def stamp():
    return datetime.datetime.now(datetime.timezone.utc).astimezone().isoformat(timespec='seconds')

def log(msg):
    s = stamp()+'  '+msg
    print(s, flush=True)
    if LOG.is_symlink():
        return
    if LOG.exists() and LOG.stat().st_size>512*1024:
        os.replace(str(LOG),str(LOG)+'.1')
    with LOG.open('a',encoding='utf-8') as f:
        f.write(s+'\n')

def atomic(p, content):
    with tempfile.NamedTemporaryFile(dir=str(STATE),delete=False) as t:
        t.write(content)
        t.flush()
        os.fsync(t.fileno())
    try:
        os.replace(t.name,str(p))
    finally:
        if os.path.exists(t.name):
            os.unlink(t.name)

def load():
    if not FLAGS.exists():
        return {}
    need(not FLAGS.is_symlink(),'Проверьте файл состояния.')
    state=json.loads(FLAGS.read_text(encoding='utf-8'))
    need(isinstance(state,dict),'Некорректное состояние.')
    return state

def save(state):
    atomic(FLAGS,json.dumps(state,ensure_ascii=False,indent=2).encode())

def sha(s):
    return bool(re.fullmatch(r'[0-9a-f]{40}',s))

def active():
    need(LIVE.is_symlink(),'Не обнаружена ссылка public на выпуск сайта.')
    release=LIVE.resolve()
    need(release.parent==ROOT/'releases' and release.is_dir() and sha(release.name),
         'Активна нестандартная версия сайта. Автопубликация остановлена.')
    src=STATE/'sources'/release.name
    need(src.is_file() and not src.is_symlink(),
         'Не найдена отметка Git для активной версии. Нужен установщик 1.0.1 или совместимый.')
    rev=src.read_text().strip()
    need(sha(rev),'Некорректный номер исходного коммита.')
    return release.name,rev

def check_zip():
    need(ZIP.is_file() and not ZIP.is_symlink() and ZIP.stat().st_uid==os.getuid(),
         'Нужен установленный ~/byte-update.zip пользователя alex.')
    with zipfile.ZipFile(str(ZIP)) as z:
        code=z.read('__main__.py').decode()
        need(REPO in code and 'refs/heads/main' in code and 'def source_of(' in code
             and 'def activate(' in code and 'def validate(' in code,
             'Установщик отличается от проверенного формата 1.0.1. Проверьте совместимость.')
        need(not any(f.startswith('comics/stranger/') for f in z.namelist()),
             'Обнаружена старая сборка с отложенным выпуском. Проверьте установщик.')

def remote():
    result=sp.run([GIT,'-c','credential.interactive=false','ls-remote','--exit-code','--refs',REPO,BRANCH],
                  stdout=sp.PIPE,stderr=sp.PIPE,timeout=60)
    need(result.returncode==0,'Не удалось проверить GitHub main. Код Git: '+str(result.returncode))
    a=result.stdout.decode('ascii').strip().split()
    need(len(a)==2 and a[1]==BRANCH and sha(a[0]),'Некорректный ответ GitHub.')
    return a[0]

def worker_code():
    """Взять только проверенный код проверок 1.0.1. Исходный ZIP остаётся как есть."""
    import hashlib
    check_zip()
    with zipfile.ZipFile(str(ZIP)) as z:
        original=z.read('__main__.py')
    expected='ae3aa9620de9159aa467662a72c271e6c1d235f54f9ee9346e04051495d74f6d'
    need(hashlib.sha256(original).hexdigest()==expected,
         'Нужен установленный обновлятор версии 1.0.1. Сайт не изменён.')
    code=original.decode('utf-8')
    def replace_one(block,new):
        nonlocal code
        need(code.count(block)==1,'Проверка совместимости установщика не пройдена.')
        code=code.replace(block,new)
    # Не запускать старую сборку и не копировать материалы из местного архива.
    replace_one("""            supplement(tmp)
            import catalog101
            catalog101.apply(tmp,catalog101.ABOUT)
""","""            meta=json.loads(read(tmp/JSON))
            require(meta.get('releaseFormat')=='byte-static-v1','В main нет отметки готовой сборки byte-static-v1.')
            require(meta.get('items') and all(it.get('lessonNumber') for it in meta['items']),
                    'В готовом каталоге отсутствуют номера уроков.')
            require({'5-tech-vegetables','6-tech-plan'} <= {it['id'] for it in meta['items']},
                    'В готовом каталоге нет двух уроков труда.')
            for asset in ('assets/bz-exit-101.js','assets/bz-exit-101.css'):
                require((tmp/asset).is_file(),'Не хватает '+asset)
""")
    replace_one('    first=archive!=installed','    first=False')
    replace_one('            rev=fetch()',"""            rev=fetch()
            require(rev==os.environ.get('BYTE_HEAD'),'main изменился во время проверки. Повторите позже.')
            require(old.name==os.environ.get('BYTE_LIVE'),'Сайт изменён вручную. Проверьте текущий выпуск.')""")
    replace_one("        print('«Байт знаний» 1.0.1 установлен. Обычное обновление: python3 ~/byte-update.zip')",
                "        print('Установлена проверенная версия GitHub',rev)")
    # Согласованный выпуск можно экспортировать. Проверка допускает его только
    # при явной отметке approvedComics в каталоге готовой статики.
    replace_one("        if p.parts[:2]==('comics','stranger') or not selected(p):",
                "        if not selected(p):")
    start=code.index('def check(root):')
    end=code.index('def stage(root,tmp):',start)
    code=code[:start]+'''def stranger_approved(root):
    meta=json.loads(read(root/JSON))
    return meta.get('releaseFormat')=='byte-static-v1' and 'stranger' in meta.get('approvedComics',[])
def check(root):
    items=json.loads(read(root/JSON))['items']
    approved=stranger_approved(root)
    if approved:
        match=[i for i in items if i['id']=='stranger']
        require(len(match)==1 and match[0]['entry']==BOOK+'/index.html' and match[0]['kind']=='c' and match[0]['pages']==35,
                'Неверная карточка утверждённого выпуска.')
        require((root/BOOK/'index.html').is_file() and (root/BOOK/'catalog.js').is_file(),
                'Нет утверждённого выпуска.')
        catalog=json.loads(read(root/BOOK/'catalog.js').split('=',1)[1].strip().rstrip(';'))
        require(catalog.get('format')=='byte-panel-v1' and len(catalog['groups'])==68,
                'Неполный комплект кадров утверждённого выпуска.')
        for n in range(1,36):
            require((root/BOOK/'pages'/('%02d.json'%n)).is_file(),'Не хватает страницы '+str(n))
        for group in catalog['groups'].values():
            import hashlib
            raw=b''.join((root/BOOK/'parts'/(key+'.bin')).read_bytes() for key in group['parts'])
            require(len(raw)==group['total'] and hashlib.sha256(raw).hexdigest()==group['sha256'] and raw[:4]==b'RIFF' and raw[8:12]==b'WEBP',
                    'Повреждён фрагмент утверждённого выпуска.')
    else:
        require(not (root/BOOK).exists(),'Каталог неутверждённого выпуска доступен.')
        for f in [root/JSON,*root.rglob('*.html')]:
            s=read(f)
            require('stranger/index.html' not in s and 'data-id="stranger"' not in s and 'comics/stranger/' not in s,'Осталась ссылка в '+str(f))
        require(all(i['id']!='stranger' for i in items),'Неутверждённая карточка выпуска.')
    require(all((root/i['entry']).is_file() for i in items),'Ошибка каталога.')
    require(len(items)>=123 and any(i['id']=='steps' for i in items),'Неполный каталог.')
    return len(items),sum(i['kind']=='c' for i in items)
'''+code[end:]
    replace_one("    require(not any(it.get('title','').casefold()=='незнакомец в белом' for it in json.loads(read(root/JSON))['items']),\n            'Нужна отдельная проверка отложенного выпуска.')", "    # check(root) проверяет разрешение автора, комплект и контрольные суммы.")
    replace_one('    if old in (LIVE,ORIGINAL) or not (old/BOOK).exists():',
                '    if old in (LIVE,ORIGINAL) or not (old/BOOK).exists() or stranger_approved(old):')
    start=code.index('def safe_public(root):')
    end=code.index('def build_new(rev,tag):',start)
    code=code[:start]+'''def safe_public(root):
    check(root)
    approved=stranger_approved(root)
    paths=('index.html','catalog.js','parts/cover-1.bin','pages/01.json') if approved else ('index.html','comic.json','img/cover-1.webp')
    for name in paths:
        status=sp.check_output(['curl','-q','--noproxy','*','--resolve',HOST+':443:127.0.0.1',
                '-sS','--max-time','15','-o','/dev/null','-w','%{http_code}',
                'https://'+HOST+'/'+BOOK+'/'+name],timeout=18).decode()
        require(status=='200' if approved else status in ('404','410'),
                'Неверный HTTP '+status+' для '+BOOK+'/'+name)
    print('Проверка HTTPS нового или скрытого выпуска пройдена.')
'''+code[end:]
    replace_one("print('Возвращена предыдущая версия без скрытого выпуска.',file=sys.stderr)",
                "print('Возвращена предыдущая версия.',file=sys.stderr)")
    compile(code,'github-publish.py','exec')
    return code.encode('utf-8')

def update(*args,head='',live=''):
    worker=STATE/'github-publish.py'
    atomic(worker,worker_code())
    env=dict(os.environ,BYTE_HEAD=head,BYTE_LIVE=live)
    sp.check_call([PYTHON,'-I',str(worker)]+list(args),cwd=str(HOME),env=env)


def poll(st,manual=False):
    if st.get('paused'):
        if manual: print('Автопубликация на паузе. Для запуска используйте --resume.')
        return
    worker_code()
    live,rev=active()
    head=remote()
    st.update(checked=stamp(),github=head)
    if head==rev:
        st.update(live=live,result='Изменений нет')
        save(st)
        if manual:print('Сайт уже соответствует main '+head[:12])
        return
    if st.get('live') and st['live']!=live and not manual:
        # Внешний откат нельзя отменять следующим проходом таймера.
        st.update(paused=True,result='Пауза после ручного переключения версии')
        save(st)
        log('Активная версия изменена вручную. Для продолжения используйте --resume.')
        return
    st.update(live=live,result='Сборка '+head[:12])
    save(st)
    log('Изменение main: '+rev[:12]+' → '+head[:12]+'. Запускаю установленный обновлятор.')
    update(head=head,live=live)
    current,applied=active()
    need(applied==head or remote()==applied,'После сборки main изменился. При следующей проверке сверю ещё раз.')
    st.update(live=current,result='Опубликован '+applied[:12],published=stamp(),github=applied)
    save(st)
    log(st['result']+' после проверки HTTPS.')

def write_unit(name,content):
    p=UNITS/name
    need(not p.is_symlink() and (not p.exists() or p.read_text(encoding='utf-8').startswith(MARKER+'\n')),
         'Существующий системный файл не принадлежит этой утилите: '+str(p))
    if content is None:
        if p.exists():sp.check_call(['sudo','/usr/bin/rm','--',str(p)])
        return
    sp.run(['sudo','/usr/bin/tee',str(p)],input=content.encode(),stdout=sp.DEVNULL,check=True)

def ctl(*args):
    sp.check_call(['sudo',SYS]+list(args))

def install(st):
    worker_code()
    live,rev=active()
    for path in (PYTHON,SYS,GIT,'/usr/bin/tee'):
        need(os.access(path,os.X_OK),'Нет команды '+path)
    need(shutil.which('sudo') and Path('/run/systemd/system').is_dir(),'Для установки нужны systemd и sudo.')
    head=remote()
    update('--status')
    print('Сейчас '+rev[:12]+', GitHub main '+head[:12]+'. Сайт будет обновляться автоматически.',flush=True)
    for ext in ('.service','.timer'):
        p=UNITS/(NAME+ext)
        need(not p.is_symlink() and (not p.exists() or p.read_text().startswith(MARKER+'\n')),
             'Проверьте системный файл '+str(p))
    sp.check_call(['sudo','-v'])
    atomic(SCRIPT,Path(__file__).read_bytes())
    write_unit(NAME+'.service',SERVICE)
    write_unit(NAME+'.timer',TIMER)
    ctl('daemon-reload')
    st.update(live=live,github=head,checked=stamp(),result='Установлен таймер')
    st.setdefault('paused',False)
    save(st)
    ctl('enable','--now',NAME+'.timer')
    ctl('is-active',NAME+'.timer')
    log('Таймер включён. '+('Сохраняется пауза. Для запуска используйте --resume.' if st['paused'] else 'Автопубликация из main активна.'))

def status(st):
    live,rev=active()
    print('Рабочая версия Git:',rev)
    print('Последняя проверка:',st.get('checked','ещё не было'))
    print('Последний ответ GitHub:',st.get('github','—'))
    print('Последняя автопубликация:',st.get('published','—'))
    print('Результат:',st.get('result','—'))
    print('Пауза:', 'да' if st.get('paused') else 'нет')
    if Path('/run/systemd/system').is_dir():
        print('Состояние таймера:',flush=True)
        sp.call([SYS,'is-active',NAME+'.timer'])
        sp.call([SYS,'list-timers','--all','--no-pager',NAME+'.timer'])
    print('Журнал:',LOG)

def main():
    parser=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    group=parser.add_mutually_exclusive_group()
    for k in ('install','now','status','pause','resume','rollback','remove','tick'):
        group.add_argument('--'+k,action='store_true',help=argparse.SUPPRESS if k=='tick' else None)
    a=parser.parse_args()
    need(pwd.getpwuid(os.getuid()).pw_name==USER and os.geteuid()!=0,'Выполняйте от alex без sudo перед python3.')
    need(STATE.is_dir() and not STATE.is_symlink() and STATE.stat().st_uid==os.getuid(),
         'Не найден каталог установленной версии сайта.')
    os.umask(0o077)
    os.environ.update(GIT_TERMINAL_PROMPT='0',PYTHONIOENCODING='utf-8')
    need(not CONTROL.is_symlink(),'Проверьте файл блокировки.')
    with CONTROL.open('a') as lock:
        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:
            if a.tick:return
            raise RuntimeError('Проверка уже выполняется. Дождитесь завершения.')
        st=load()
        if a.install:install(st)
        elif a.remove:
            sp.check_call(['sudo','-v'])
            ctl('disable','--now',NAME+'.timer')
            for ext in ('.timer','.service'):write_unit(NAME+ext,None)
            ctl('daemon-reload')
            log('Таймер и служба удалены. Сайт не изменён.')
        elif a.rollback or a.pause:
            st.update(paused=True,result='Автообновление приостановлено')
            save(st)
            log(st['result'])
            if a.rollback:
                update('--rollback')
                log('Откат выполнен. Автопубликация остаётся на паузе.')
        elif a.resume or a.now or a.tick:
            if a.resume:
                st.update(paused=False,live=active()[0])
                save(st)
            try:poll(st,not a.tick)
            except Exception as e:
                st.update(checked=stamp(),result='Ошибка: '+str(e))
                save(st)
                log(st['result'])
                raise
        else:status(st)

if __name__=='__main__':
    try:main()
    except (Exception,KeyboardInterrupt) as e:
        sys.exit('Ошибка: '+(str(e) or 'операция прервана'))
