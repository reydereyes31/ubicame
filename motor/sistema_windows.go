package main

import (
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var (
	shell32   = syscall.NewLazyDLL("shell32.dll")
	ole32     = syscall.NewLazyDLL("ole32.dll")
	user32    = syscall.NewLazyDLL("user32.dll")
	documento = syscall.GUID{Data1: 0xFDD39AD0, Data2: 0x238F, Data3: 0x46AF, Data4: [8]byte{0xAD, 0xB4, 0x6C, 0x85, 0x48, 0x03, 0x69, 0xC7}}
)

func carpetasPropias() (string, string) {
	r, l := os.Getenv("APPDATA"), os.Getenv("LOCALAPPDATA")
	if r == "" {
		r, _ = os.UserConfigDir()
	}
	if l == "" {
		l = r
	}
	return filepath.Join(r, "Ubicame"), filepath.Join(l, "Ubicame")
}

func avisoGrave(t string) {
	a, _ := syscall.UTF16PtrFromString(t)
	b, _ := syscall.UTF16PtrFromString("Ubícame")
	user32.NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(a)), uintptr(unsafe.Pointer(b)), 0x10|0x10000)
}

func textoDe(p *uint16) string {
	if p == nil {
		return ""
	}
	return syscall.UTF16ToString(unsafe.Slice(p, 32768)[:largo(p)])
}

func largo(p *uint16) int {
	n := 0
	for q := p; *q != 0 && n < 32767; n++ {
		q = (*uint16)(unsafe.Add(unsafe.Pointer(q), 2))
	}
	return n
}

// Documentos, aunque esté movida a OneDrive o a otro disco.
func documentos() string {
	var p *uint16
	r, _, _ := shell32.NewProc("SHGetKnownFolderPath").Call(uintptr(unsafe.Pointer(&documento)), 0, 0, uintptr(unsafe.Pointer(&p)))
	if r != 0 || p == nil {
		return ""
	}
	defer ole32.NewProc("CoTaskMemFree").Call(uintptr(unsafe.Pointer(p)))
	return textoDe(p)
}

func posiblesCapturas() []string {
	h, _ := os.UserHomeDir()
	var o []string
	for _, d := range []string{documentos(), filepath.Join(h, "Documents"), filepath.Join(h, "OneDrive", "Documents"), filepath.Join(h, "OneDrive", "Documentos")} {
		if d != "" {
			o = append(o, filepath.Join(d, "Escape from Tarkov", "Screenshots"))
		}
	}
	return o
}

func registro(raiz syscall.Handle, clave, valor string, vista uint32) string {
	k, _ := syscall.UTF16PtrFromString(clave)
	v, _ := syscall.UTF16PtrFromString(valor)
	var h syscall.Handle
	if syscall.RegOpenKeyEx(raiz, k, 0, syscall.KEY_QUERY_VALUE|vista, &h) != nil {
		return ""
	}
	defer syscall.RegCloseKey(h)
	var tipo uint32
	b := make([]uint16, 2048)
	n := uint32(len(b) * 2)
	if syscall.RegQueryValueEx(h, v, nil, &tipo, (*byte)(unsafe.Pointer(&b[0])), &n) != nil || tipo != syscall.REG_SZ && tipo != syscall.REG_EXPAND_SZ {
		return ""
	}
	return strings.Trim(syscall.UTF16ToString(b), `" `)
}

const vista64, vista32 = 0x100, 0x200

func posiblesRegistros() []string {
	var juego []string
	for _, r := range []syscall.Handle{syscall.HKEY_LOCAL_MACHINE, syscall.HKEY_CURRENT_USER} {
		for _, v := range []uint32{vista64, vista32} {
			for _, n := range []string{"EscapeFromTarkov", "Steam App 3932890"} {
				if p := registro(r, `SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\`+n, "InstallLocation", v); p != "" {
					juego = append(juego, p)
				}
			}
		}
	}
	for d := 'C'; d <= 'Z'; d++ {
		for _, p := range []string{`Battlestate Games\Escape from Tarkov`, `Battlestate Games\EFT`, `Battlestate Games\EFT (live)`, `Games\Battlestate Games\Escape from Tarkov`, `Juegos\Battlestate Games\Escape from Tarkov`,
			`Program Files (x86)\Steam\steamapps\common\Escape from Tarkov`, `SteamLibrary\steamapps\common\Escape from Tarkov`} {
			juego = append(juego, string(d)+`:\`+p)
		}
	}
	var o []string
	for _, p := range juego {
		o = append(o, filepath.Join(p, "Logs"), filepath.Join(p, "build", "Logs"))
	}
	return o
}

func navegadores() []string {
	var o []string
	for _, n := range []string{"msedge.exe", "chrome.exe"} {
		for _, r := range []syscall.Handle{syscall.HKEY_LOCAL_MACHINE, syscall.HKEY_CURRENT_USER} {
			if p := registro(r, `SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\`+n, "", vista64); p != "" {
				o = append(o, p)
			}
		}
	}
	for _, v := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		if d := os.Getenv(v); d != "" {
			o = append(o, filepath.Join(d, `Microsoft\Edge\Application\msedge.exe`), filepath.Join(d, `Google\Chrome\Application\chrome.exe`))
		}
	}
	return o
}

type datosDialogo struct {
	Dueno   uintptr
	Raiz    uintptr
	Nombre  *uint16
	Titulo  *uint16
	Marcas  uint32
	Funcion uintptr
	Extra   uintptr
	Imagen  int32
}

// En cuanto se abre, coloca el selector en la carpeta de antes.
var alAbrir = syscall.NewCallback(func(h, msj, _, extra uintptr) uintptr {
	if msj == 1 && extra != 0 {
		user32.NewProc("SendMessageW").Call(h, 0x400+103, 1, extra)
	}
	return 0
})

func dialogoCarpeta(titulo, antes string) string {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	ole32.NewProc("OleInitialize").Call(0)
	defer ole32.NewProc("OleUninitialize").Call()
	t, _ := syscall.UTF16PtrFromString(titulo)
	b := make([]uint16, 32768)
	dueno, _, _ := user32.NewProc("GetForegroundWindow").Call() // nuestra ventana: acaban de pulsar en ella
	d := datosDialogo{Dueno: dueno, Nombre: &b[0], Titulo: t, Marcas: 0x1 | 0x40 | 0x200}
	var a *uint16
	if antes != "" {
		a, _ = syscall.UTF16PtrFromString(antes)
		d.Funcion, d.Extra = alAbrir, uintptr(unsafe.Pointer(a))
	}
	l, _, _ := shell32.NewProc("SHBrowseForFolderW").Call(uintptr(unsafe.Pointer(&d)))
	runtime.KeepAlive(a)
	if l == 0 {
		return ""
	}
	defer ole32.NewProc("CoTaskMemFree").Call(l)
	if r, _, _ := shell32.NewProc("SHGetPathFromIDListW").Call(l, uintptr(unsafe.Pointer(&b[0]))); r == 0 {
		return ""
	}
	return syscall.UTF16ToString(b)
}
