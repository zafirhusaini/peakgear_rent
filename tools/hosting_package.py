"""Build hosted layout from the already verified, dependency-inclusive Laragon archive."""
from pathlib import PurePosixPath
from zipfile import ZipFile,ZIP_DEFLATED
import sys

with ZipFile(sys.argv[1]) as local, ZipFile(sys.argv[2],'w',ZIP_DEFLATED) as host:
    for name in local.namelist():
        path=PurePosixPath(name).relative_to('peakgear')
        top=path.parts[0]
        data=local.read(name)
        if top=='public':
            dest='htdocs/'+str(path.relative_to('public'))
            if dest=='htdocs/index.php':
                data=data.replace(b"FCPATH . '../app/Config/Paths.php'",b"FCPATH . 'private/app/Config/Paths.php'")
            if dest=='htdocs/.htaccess':
                data=data.replace(b'RewriteEngine On',b'RewriteEngine On\n    RewriteRule ^private(?:/|$) - [F,END,NC]',1)
        elif top in ('app','vendor','writable','composer.json','composer.lock','.env.hosting.example'):
            dest='htdocs/private/'+str(path)
        elif top in ('HOSTING.md','database','licenses','IMAGE_CREDITS.md','docs'):
            dest='offline/'+str(path)
        else:
            continue
        if dest.startswith('htdocs/'):
            limit=10000 if path.name=='.htaccess' else 1000000 if path.suffix.lower() in ('.php','.js','.html') else 10000000
            if len(data)>limit: raise ValueError(f'{dest} exceeds the hosted file size limit')
        host.writestr(dest,data)
    host.writestr('htdocs/private/.htaccess','Require all denied\n')
