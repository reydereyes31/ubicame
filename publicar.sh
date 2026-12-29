#!/bin/sh
# Genera la página y el .exe, y deja en publicado/ lo que descargan los programas ya instalados.
# Uso: ./publicar.sh "Novedad 1" "Novedad 2"
# Antes: subir el número de ubicame-pagina en pagina/src.html y, si cambia motor/, el de motorV en motor/main.go.
set -e
cd "$(dirname "$0")"
(cd pagina && python3 build.py)
./comprueba.sh pagina/ubicame.html # si falla, se para aquí y publicado/ no se toca
mv pagina/ubicame.html publicado/ubicame.html
M=$(sed -n 's/^[[:space:]]*motorV *= *\([0-9]*\).*/\1/p' motor/main.go)
P=$(sed -n 's/.*name="ubicame-pagina" content="\([0-9]*\)".*/\1/p' pagina/src.html)
A=$(python3 -c "import json;print(json.load(open('publicado/version.json'))['motor'])" 2>/dev/null || echo 0)
if [ "$M" != "$A" ]; then
  cp publicado/ubicame.html motor/ubicame.html
  (cd motor && python3 recursos.py && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui" -o ../publicado/Ubicame.exe .)
fi
M=$M P=$P python3 - "$@" <<'F'
import hashlib,json,os,sys
s=lambda f:hashlib.sha256(open('publicado/'+f,'rb').read()).hexdigest()
json.dump(dict(motor=int(os.environ['M']),motorSha=s('Ubicame.exe'),pagina=int(os.environ['P']),paginaSha=s('ubicame.html'),minMotor=1,novedades=sys.argv[1:]),open('publicado/version.json','w'),ensure_ascii=False,indent=1)
F
cat publicado/version.json
