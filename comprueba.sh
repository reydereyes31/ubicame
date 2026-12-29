#!/bin/sh
# La página arranca sin errores de sintaxis
python3 -c "
h=open('$1').read();i=h.rindex('<script>')+8;open('/tmp/x.js','w').write(h[i:h.rindex('</script>')])" && node --check /tmp/x.js || { echo 'NO ARRANCA: error de sintaxis'; exit 1; }
R=$(grep -oE '^(async )?function [A-Za-z_0-9]+' /tmp/x.js | sed 's/async //' | sort | uniq -d); [ -z "$R" ] || { echo "Repetidas: $R"; exit 1; }
