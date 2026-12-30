import re
D='mapas-svg/'
js=open('mapas.js').read();o=''
for k,f in dict(gz='GroundZero',customs='Customs',factory='Factory',woods='Woods',shoreline='Shoreline',interchange='Interchange',reserve='Reserve',lighthouse='Lighthouse',streets='StreetsOfTarkov',terminal='Terminal').items():
    m=re.search(rf"\n{k}:\{{.*?rot:(\d+).*?b:\[([^\]]*)\]",js,re.S);x1,z1,x2,z2=map(float,m[2].split(','))
    w,h=abs(x1-x2),abs(z1-z2)
    if m[1] in('90','270'):w,h=h,w
    s=open(D+f+'.svg').read();s=s[s.index('<svg'):]
    assert '<script' not in s
    s=re.sub(r'^<svg([^>]*)>',lambda q:'<svg x="0" y="0" width="%g" height="%g"%s>'%(w,h,re.sub(r'\s(width|height|x|y)="[^"]*"','',q[1])),s,count=1)
    o+=f'<script type="text/plain" id="u-svg-{k}">{s}</script>\n'
open('ubicame.html','w').write(open('src.html').read().replace('<!--MAPAS-->',o).replace('<!--CAJAS-->',open('cajas.b64').read()).replace('/*DATOS*/',js).replace('/*REQUISITOS*/',open('requisitos.js').read()).replace('/*CONSULTA*/',open('consulta.js').read()+open('saber.js').read()+open('coop.js').read()+open('simbolos.js').read()+open('objeto.js').read()+open('preparar.js').read()+open('comercio.js').read()+open('items.js').read()).replace('/*JEFES*/',open('jefes.js').read()).replace('/*COMPACTA*/',open('compacta.js').read()+open('compacta2.js').read()))
