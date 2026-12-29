"""Crea recursos_windows_amd64.syso (icono, datos de versión y manifiesto) sin herramientas de Windows."""
import struct,io,re
from PIL import Image
im=Image.open('/tmp/icono1024.png') if __import__('os').path.exists('/tmp/icono1024.png') else Image.open('icono.png')
v=int(re.search(r'motorV\s*=\s*(\d+)',open('main.go').read())[1])
ic=[];gr=[]
for k,s in enumerate((256,64,48,32,24,16),1):
    r=im.resize((s,s),Image.LANCZOS).convert('RGBA')
    if s==256:b=io.BytesIO();r.save(b,'PNG');b=b.getvalue()
    else:
        px=r.load();x=b''.join(bytes((px[a,y][2],px[a,y][1],px[a,y][0],px[a,y][3])) for y in range(s-1,-1,-1) for a in range(s))
        b=struct.pack('<IiiHHIIiiII',40,s,s*2,1,32,0,len(x),0,0,0,0)+x+bytes(((s+31)//32*4)*s)
    ic.append((k,b));gr.append(struct.pack('<BBBBHHIH',s%256,s%256,0,0,1,32,len(b),k))
grupo=struct.pack('<HHH',0,1,len(gr))+b''.join(gr)
pad=lambda b:b+bytes(-len(b)%4)
def nodo(k,val=b'',tipo=0,hijos=b'',n=None):
    c=pad(struct.pack('<HHH',0,n if n is not None else len(val),tipo)+(k+'\0').encode('utf-16le'))+val
    if hijos:c=pad(c)+hijos
    return struct.pack('<H',len(c))+c[2:]
def cad(k,t):t=(t+'\0');return pad(nodo(k,t.encode('utf-16le'),1,n=len(t)))
fijo=struct.pack('<13I',0xFEEF04BD,0x10000,1<<16|v,0,1<<16|v,0,0x3F,0,0x40004,1,0,0,0)
S=b''.join(cad(k,t) for k,t in dict(CompanyName='Ubicame (uso personal)',FileDescription='Ubícame',FileVersion=f'1.{v}',InternalName='Ubicame',OriginalFilename='Ubicame.exe',ProductName='Ubícame',ProductVersion=f'1.{v}').items())
ver=nodo('VS_VERSION_INFO',fijo,0,pad(nodo('StringFileInfo',tipo=1,hijos=nodo('0c0a04b0',tipo=1,hijos=S)))+nodo('VarFileInfo',tipo=1,hijos=nodo('Translation',struct.pack('<HH',0x0c0a,0x04b0))))
man='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0"><trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges><requestedExecutionLevel level="asInvoker" uiAccess="false"/></requestedPrivileges></security></trustInfo><dependency><dependentAssembly><assemblyIdentity type="win32" name="Microsoft.Windows.Common-Controls" version="6.0.0.0" processorArchitecture="*" publicKeyToken="6595b64144ccf1df" language="*"/></dependentAssembly></dependency><compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application><supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/></application></compatibility><application xmlns="urn:schemas-microsoft-com:asm.v3"><windowsSettings><dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness><longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware></windowsSettings></application></assembly>'.encode()
R={3:dict(ic),14:{1:grupo},16:{1:ver},24:{1:man}}
dirs=lambda n:struct.pack('<IIHHHH',0,0,0,0,0,n)
L=[(t,i,b) for t in sorted(R) for i,b in sorted(R[t].items())]
o1=16+8*len(R);o2=o1+sum(16+8*len(R[t]) for t in R);o3=o2+24*len(L);ini=o3+16*len(L)
sec=bytearray(dirs(len(R)));p=o1
for t in sorted(R):sec+=struct.pack('<II',t,0x80000000|p);p+=16+8*len(R[t])
p=o2
for t in sorted(R):
    sec+=dirs(len(R[t]))
    for i in sorted(R[t]):sec+=struct.pack('<II',i,0x80000000|p);p+=24
for n in range(len(L)):sec+=dirs(1)+struct.pack('<II',0x0c0a if L[n][0]==16 else 0,o3+16*n)
q=ini;rel=[];dat=b''
for n,(t,i,b) in enumerate(L):
    rel.append(o3+16*n);sec+=struct.pack('<IIII',q,len(b),0,0);b+=bytes(-len(b)%8);dat+=b;q+=len(b)
assert len(sec)==ini;sec+=dat
h=20+40;rl=b''.join(struct.pack('<IIH',r,0,3) for r in rel)
f=struct.pack('<HHIIIHH',0x8664,1,0,h+len(sec)+len(rl),1,0,0)+struct.pack('<8sIIIIIIHHI',b'.rsrc',0,0,len(sec),h,h+len(sec),0,len(rel),0,0x40000040)+sec+rl
f+=struct.pack('<8sIhHBB',b'.rsrc',0,1,0,3,0)+struct.pack('<I',4)
open('recursos_windows_amd64.syso','wb').write(f);print('recursos',len(f))
