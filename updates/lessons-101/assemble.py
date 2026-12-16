"""Пакет 17–18 декабря из закрытой папки Диска. Python 3.6+, стандартная библиотека."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import tempfile
import zipfile

BASE_SHA = '76246ff5df603f37d2775cb5e44c7c1214031d606e05a0e96f1eaccc2e566a1a'
PATCH = json.loads(r'''[
  {
    "file": "trud-9-15.pdf",
    "item": {
      "id": "pdf-tech-9-015-lesson",
      "title": "Подготовка к 3D-печати и обработка детали. Разбор по схемам",
      "topic": "Подготовка к 3D-печати и обработка детали. Разбор по схемам",
      "grade": 9,
      "subject": "tech",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/trud/09/015/lesson.pdf",
      "format": "pdf",
      "pages": 5,
      "lessonNumber": "15",
      "bytes": 1638571,
      "sha256": "a399ebffb2294bf3b5f381f51789813fae77b03fb3245f955ba80f7e691e6497",
      "assets": []
    }
  },
  {
    "file": "trud-8-14-b.pdf",
    "item": {
      "id": "pdf-tech-8-014-class-b",
      "title": "Устройство 3D-принтера. Рабочий рисунок прототипа",
      "topic": "Устройство 3D-принтера. Рабочий рисунок прототипа",
      "grade": 8,
      "subject": "tech",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/trud/08/014/class-b.pdf",
      "format": "pdf",
      "pages": 5,
      "lessonNumber": "14",
      "bytes": 1433108,
      "sha256": "ca19b9465df9f0aa543da252837d8b31aa54832305dd430d414e379717118370",
      "assets": [],
      "classLabel": "8-Б",
      "variantOf": "pdf-tech-8-014-class-a"
    }
  },
  {
    "file": "trud-8-14-a.pdf",
    "item": {
      "id": "pdf-tech-8-014-class-a",
      "title": "Устройство 3D-принтера. Рабочий рисунок прототипа",
      "topic": "Устройство 3D-принтера. Рабочий рисунок прототипа",
      "grade": 8,
      "subject": "tech",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/trud/08/014/class-a.pdf",
      "format": "pdf",
      "pages": 5,
      "lessonNumber": "14",
      "bytes": 1433119,
      "sha256": "8e27f30a773c79876201fe5b714044f4d90bb983a7031eb55eace355809fcc10",
      "assets": [],
      "classLabel": "8-А"
    }
  },
  {
    "file": "it-7-14.pdf",
    "item": {
      "id": "pdf-it-7-014-lesson",
      "title": "Единицы измерения информации и скорости передачи данных",
      "topic": "Единицы измерения информации и скорости передачи данных",
      "grade": 7,
      "subject": "it",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/informatika/07/014/lesson.pdf",
      "format": "pdf",
      "pages": 5,
      "lessonNumber": "14",
      "bytes": 1477441,
      "sha256": "c61617ad96e59c17c8cbdf2985c542fcd8a597885a630297eef3127837e6bb69",
      "assets": []
    }
  },
  {
    "file": "trud-6-29.pdf",
    "item": {
      "id": "pdf-tech-6-029-lesson",
      "title": "Блюда из молока. Оценка качества продуктов по описаниям",
      "topic": "Блюда из молока. Оценка качества продуктов по описаниям",
      "grade": 6,
      "subject": "tech",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/trud/06/029/lesson.pdf",
      "format": "pdf",
      "pages": 4,
      "lessonNumber": "29",
      "bytes": 1068435,
      "sha256": "e4df9c854b8b552b9968e45d42f2395bbd60966300951b1da476728fcaf454a6",
      "assets": []
    }
  },
  {
    "file": "it-8-14.pdf",
    "item": {
      "id": "pdf-it-8-014-lesson",
      "title": "Свойства алгоритма и способы его записи",
      "topic": "Свойства алгоритма и способы его записи",
      "grade": 8,
      "subject": "it",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/informatika/08/014/lesson.pdf",
      "format": "pdf",
      "pages": 3,
      "lessonNumber": "14",
      "bytes": 546147,
      "sha256": "483139ae207493f959d948484a2e6b8d8f687ca5e02e4eb59c1b4ecb43730515",
      "assets": []
    }
  },
  {
    "file": "trud-7-28.pdf",
    "item": {
      "id": "pdf-tech-7-028-lesson",
      "title": "Сборка конструкции по технологической карте проекта",
      "topic": "Сборка конструкции по технологической карте проекта",
      "grade": 7,
      "subject": "tech",
      "kind": "n",
      "type": "Конспект",
      "entry": "materials/trud/07/028/lesson.pdf",
      "format": "pdf",
      "pages": 4,
      "lessonNumber": "28",
      "bytes": 923267,
      "sha256": "6709f991363dc809274a8bfd92ea1c24f8d877b130f22505b245eb17ba040e1a",
      "assets": []
    }
  }
]''')

def require(ok, text):
    if not ok:
        raise ValueError(text)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def from_folder(folder, name, size):
    if folder.is_dir():
        items = [p for p in folder.rglob(name) if p.is_file() and not p.is_symlink()]
        require(len(items)==1 and items[0].stat().st_size==size,'Проверьте файл '+name)
        return items[0].read_bytes()
    with zipfile.ZipFile(str(folder)) as z:
        items = [x for x in z.infolist() if x.filename.split('/')[-1]==name]
        require(len(items)==1 and items[0].file_size==size,'Проверьте содержимое архива. Нужен '+name)
        return z.read(items[0])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path,help='ZIP всей папки с Диска или каталог с файлами')
    parser.add_argument('--output',type=Path,default=Path.home()/'byte-1718.zip')
    args=parser.parse_args()
    base=from_folder(args.folder,'byte-lessons-101.zip',102084478)
    require(sha(base)==BASE_SHA,'Базовый архив изменился')
    extra={}
    index={}
    with zipfile.ZipFile(io.BytesIO(base)) as z:
        for x in json.loads(z.read('manifest.json').decode('utf8')):
            index[x['id']]=x
        require(len(index)==125,'Ожидалось 125 исходных PDF')
        for change in PATCH:
            x=change['item']
            index[x['id']]=x
            data=from_folder(args.folder,change['file'],x['bytes'])
            require(sha(data)==x['sha256'] and data.startswith(b'%PDF-'),'Ошибка файла '+change['file'])
            extra[x['entry']]=data
        items=sorted(index.values(),key=lambda x:(x['subject']!='tech',x['grade'],int(x['lessonNumber'])))
        require(len(items)==len(set(x['entry'] for x in items))==128,'Проверьте состав комплекта')
        require(not args.output.exists() and not args.output.is_symlink(),'Выходной архив уже существует. Выберите другое имя через --output.')
        with tempfile.TemporaryDirectory(dir=str(args.output.parent)) as td:
            out=Path(td)/'staged.zip'
            with zipfile.ZipFile(str(out),'w',zipfile.ZIP_DEFLATED) as dest:
                def put(name,data):
                    info=zipfile.ZipInfo(name,(2026,12,16,0,0,0))
                    info.compress_type=zipfile.ZIP_DEFLATED
                    dest.writestr(info,data)
                for name in ['__main__.py','site_build.py','base.json']:
                    put(name,z.read(name))
                put('manifest.json',json.dumps(items,ensure_ascii=False,indent=2).encode('utf-8'))
                for x in items:
                    name=x['entry']
                    data=extra[name] if name in extra else z.read(name)
                    require(len(data)==x['bytes'] and sha(data)==x['sha256'],'Контрольная сумма '+name)
                    put(name,data)
            with zipfile.ZipFile(str(out)) as result:
                require(result.testzip() is None and len(result.namelist())==132,'Неполная сборка')
            os.link(str(out),str(args.output))
    print('Проверено 128 PDF. Готовый пакет:',args.output)
    print('Публикация ещё не выполнялась.')
if __name__=='__main__':
    main()
