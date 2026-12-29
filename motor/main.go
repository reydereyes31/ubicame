// Ubícame: motor de escritorio. Sirve la página solo a este PC, lee las dos carpetas
// del juego (capturas y registros), guarda los datos y se actualiza desde GitHub.
// No toca el juego: ni su memoria, ni sus archivos, ni su red.
package main

import (
	"bytes"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"sync"
	"sync/atomic"
	"time"
)

const (
	motorV   = 1 // subir con cada cambio del .exe
	puerto0  = 47831
	apodo    = "ubicame-motor"
	cabecera = "X-Ubicame"
)

//go:embed ubicame.html
var paginaDentro []byte

//go:embed puente.js
var puente []byte

//go:embed icono.png
var icono []byte

var (
	dirDatos, dirLocal string // ajustes del usuario / cosas que se pueden rehacer
	ficha              string // clave de esta sesión: solo la conoce nuestra ventana
	ultima             atomic.Int64
	pagina             struct {
		sync.RWMutex
		b []byte
		v int
	}
	reVersion = regexp.MustCompile(`<meta name="ubicame-pagina" content="(\d+)">`)
)

func versionDe(b []byte) int {
	m := reVersion.FindSubmatch(b[:min(len(b), 4000)])
	if m == nil {
		return 0
	}
	n, _ := strconv.Atoi(string(m[1]))
	return n
}

func ponPagina(b []byte) {
	pagina.Lock()
	pagina.b, pagina.v = b, versionDe(b)
	pagina.Unlock()
}

func main() {
	sinVentana := flag.Bool("sinventana", false, "la ventana ya está abierta")
	quierePuerto := flag.Int("puerto", 0, "puerto que hay que ocupar")
	actualizado := flag.Bool("actualizado", false, "acaba de actualizarse")
	flag.Parse()

	dirDatos, dirLocal = carpetasPropias()
	for _, d := range []string{dirDatos, dirLocal} {
		if err := os.MkdirAll(d, 0o755); err != nil {
			avisoGrave("No puedo crear la carpeta de datos:\n" + err.Error())
			return
		}
	}

	// Si ya está abierto, solo enseño otra ventana del que hay.
	if *quierePuerto == 0 {
		if p := yaAbierto(); p > 0 {
			_, _ = abreVentana(p, "/")
			return
		}
	}
	if f, err := os.Create(filepath.Join(dirLocal, "registro.txt")); err == nil {
		log.SetOutput(f)
	}
	log.Printf("motor %d", motorV)
	limpiaViejo()
	l, p, err := escucha(*quierePuerto)
	if err != nil {
		log.Print(err)
		avisoGrave("No he podido arrancar: " + err.Error())
		return
	}
	b := make([]byte, 24)
	_, _ = rand.Read(b)
	ficha = hex.EncodeToString(b)
	cargaDatos()
	cargaCarpetas()
	ponPagina(mejorPagina())
	ultima.Store(time.Now().Add(2 * time.Minute).UnixMilli()) // margen para que se abra la ventana

	srv := &http.Server{Handler: rutas(p), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		if err := srv.Serve(l); err != nil && err != http.ErrServerClosed {
			log.Print(err)
		}
	}()
	var cerrada atomic.Bool
	if !*sinVentana {
		espera, err := abreVentana(p, "/espera")
		if err != nil {
			log.Print(err)
			avisoGrave("No encuentro Edge ni Chrome para abrir la ventana.\n" + err.Error())
			return
		}
		ini := time.Now()
		go func() { espera(); cerrada.Store(time.Since(ini) > 10*time.Second) }()
	}
	// Novedades antes de enseñar la página, sin hacer esperar si no hay red.
	if alDia(*actualizado) {
		if relevo(srv, p) {
			return
		}
	}
	listo.Store(true)
	go vigilaVersion()

	for range time.Tick(2 * time.Second) { // me apago cuando ya no queda ventana
		calla := time.Now().UnixMilli() - ultima.Load()
		if calla > 90_000 || cerrada.Load() && calla > 8_000 {
			log.Print("sin ventana, me apago")
			vuelca()
			return
		}
	}
}

func escucha(quiere int) (net.Listener, int, error) {
	if quiere > 0 { // relevo tras actualizar: espero a que el anterior suelte el puerto
		for range 40 {
			if l, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", quiere)); err == nil {
				return l, quiere, nil
			}
			time.Sleep(250 * time.Millisecond)
		}
	}
	var err error
	for p := puerto0; p < puerto0+10; p++ {
		var l net.Listener
		if l, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", p)); err == nil {
			return l, p, nil
		}
	}
	return nil, 0, err
}

func yaAbierto() int {
	c := http.Client{Timeout: 400 * time.Millisecond}
	for p := puerto0; p < puerto0+10; p++ {
		r, err := c.Get(fmt.Sprintf("http://127.0.0.1:%d/quien", p))
		if err != nil {
			continue
		}
		b, _ := io.ReadAll(io.LimitReader(r.Body, 100))
		r.Body.Close()
		if string(b) == apodo {
			return p
		}
	}
	return 0
}

func responde(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(v)
}

func rutas(p int) http.Handler {
	m := http.NewServeMux()
	m.HandleFunc("GET /quien", func(w http.ResponseWriter, _ *http.Request) { _, _ = io.WriteString(w, apodo) })
	m.HandleFunc("GET /icono.png", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "image/png")
		_, _ = w.Write(icono)
	})
	m.HandleFunc("GET /espera", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = io.WriteString(w, paginaEspera)
	})
	m.HandleFunc("GET /listo", func(w http.ResponseWriter, _ *http.Request) {
		ultima.Store(max(ultima.Load(), time.Now().UnixMilli()))
		responde(w, map[string]any{"listo": listo.Load(), "que": haciendo.Load()})
	})
	m.HandleFunc("GET /{$}", sirvePagina)
	api := func(ruta string, f http.HandlerFunc) {
		m.HandleFunc(ruta, func(w http.ResponseWriter, r *http.Request) {
			if r.Header.Get(cabecera) != ficha {
				http.Error(w, "no", http.StatusForbidden)
				return
			}
			ultima.Store(time.Now().UnixMilli())
			f(w, r)
		})
	}
	api("GET /api/estado", func(w http.ResponseWriter, _ *http.Request) { responde(w, estadoVersion()) })
	api("POST /api/busca", func(w http.ResponseWriter, _ *http.Request) {
		miraVersion(8 * time.Second)
		responde(w, estadoVersion())
	})
	api("POST /api/pagina", func(w http.ResponseWriter, _ *http.Request) {
		if err := bajaPagina(30 * time.Second); err != nil {
			http.Error(w, err.Error(), http.StatusBadGateway)
			return
		}
		responde(w, estadoVersion())
	})
	api("POST /api/pon", ponDato)
	api("GET /api/lista", listaCarpeta)
	api("GET /api/lee", leeArchivo)
	api("POST /api/borra", borraCaptura)
	api("POST /api/elige", eligeCarpeta)
	host := fmt.Sprintf("127.0.0.1:%d", p)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host { // nadie de fuera, ni con trucos de DNS
			http.Error(w, "no", http.StatusForbidden)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		m.ServeHTTP(w, r)
	})
}

func sirvePagina(w http.ResponseWriter, _ *http.Request) {
	ultima.Store(time.Now().UnixMilli())
	pagina.RLock()
	b := pagina.b
	pagina.RUnlock()
	j, _ := json.Marshal(map[string]any{"ficha": ficha, "datos": todosLosDatos(), "carpetas": nombresCarpetas(), "estado": estadoVersion()})
	var o bytes.Buffer // json.Marshal ya escapa < > &, así que no puede cerrar el script
	o.WriteString(`<head><link rel="icon" href="/icono.png"><script>const MOTOR_=`)
	o.Write(j)
	o.WriteString(";\n")
	o.Write(puente)
	o.WriteString("</script>")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_, _ = w.Write(bytes.Replace(b, []byte("<head>"), o.Bytes(), 1))
}

const paginaEspera = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ubícame</title><link rel="icon" href="/icono.png">
<style>html{height:100%;background:#0d1110;color:#efeade;font:17px "Segoe UI",sans-serif}body{height:100%;margin:0;display:grid;place-content:center;justify-items:center;gap:18px}img{width:84px}p{margin:0;color:#a3aca6}</style></head>
<body><img src="/icono.png" alt=""><p id="q" role="status">Abriendo Ubícame…</p><script>
const q=document.getElementById('q');(async function mira(){try{const r=await(await fetch('/listo')).json();if(r.listo){location.replace('/');return}if(r.que)q.textContent=r.que}catch{}setTimeout(mira,250)})()</script></body></html>`
