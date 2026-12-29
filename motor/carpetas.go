package main

import (
	"encoding/json"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

// Solo dos carpetas: "dir" (capturas) y "logs" (registros). os.Root impide salirse de ellas.
var carpetas = struct {
	sync.Mutex
	r map[string]string
}{r: map[string]string{}}

var reCaptura = regexp.MustCompile(`^\d{4}-\d{2}-\d{2}\[\d{2}-\d{2}\]_[^\\/:]*\.png$`)

func rutaCarpetas() string { return filepath.Join(dirDatos, "carpetas.json") }
func esDir(p string) bool  { i, err := os.Stat(p); return err == nil && i.IsDir() }

func cargaCarpetas() {
	if b, err := os.ReadFile(rutaCarpetas()); err == nil {
		_ = json.Unmarshal(b, &carpetas.r)
	}
	if carpetas.r == nil {
		carpetas.r = map[string]string{}
	}
	for c, cand := range map[string][]string{"dir": posiblesCapturas(), "logs": posiblesRegistros()} {
		if esDir(carpetas.r[c]) {
			continue
		}
		delete(carpetas.r, c)
		for _, p := range cand {
			if esDir(p) {
				carpetas.r[c] = p
				break
			}
		}
		log.Printf("carpeta %s: %q", c, carpetas.r[c])
	}
}

func nombresCarpetas() map[string]string {
	carpetas.Lock()
	defer carpetas.Unlock()
	m := map[string]string{}
	for c, p := range carpetas.r {
		if esDir(p) {
			m[c] = p
		}
	}
	return m
}

func raiz(w http.ResponseWriter, r *http.Request) *os.Root {
	carpetas.Lock()
	p := carpetas.r[r.URL.Query().Get("c")]
	carpetas.Unlock()
	if p == "" {
		http.Error(w, "sin carpeta", http.StatusNotFound)
		return nil
	}
	o, err := os.OpenRoot(p)
	if err != nil {
		http.Error(w, "no la encuentro", http.StatusNotFound)
		return nil
	}
	return o
}

func rel(r *http.Request) string {
	if p := r.URL.Query().Get("p"); p != "" {
		return filepath.FromSlash(p)
	}
	return "."
}

func listaCarpeta(w http.ResponseWriter, r *http.Request) {
	o := raiz(w, r)
	if o == nil {
		return
	}
	defer o.Close()
	f, err := o.Open(rel(r))
	if err != nil {
		http.Error(w, "no la encuentro", http.StatusNotFound)
		return
	}
	defer f.Close()
	L, err := f.ReadDir(-1)
	if err != nil {
		http.Error(w, "no la puedo leer", http.StatusNotFound)
		return
	}
	s := make([][2]any, 0, len(L)) // [nombre, es carpeta]
	for _, e := range L {
		s = append(s, [2]any{e.Name(), e.IsDir()})
	}
	responde(w, s)
}

// Trozo de un registro a partir de d. La cabecera dice cuánto mide el archivo entero.
func leeArchivo(w http.ResponseWriter, r *http.Request) {
	o := raiz(w, r)
	if o == nil {
		return
	}
	defer o.Close()
	n := rel(r)
	if !strings.EqualFold(filepath.Ext(n), ".log") {
		http.Error(w, "solo registros", http.StatusForbidden)
		return
	}
	f, err := o.Open(n)
	if err != nil {
		http.Error(w, "no lo encuentro", http.StatusNotFound)
		return
	}
	defer f.Close()
	i, err := f.Stat()
	if err != nil {
		http.Error(w, "no lo puedo leer", http.StatusNotFound)
		return
	}
	d, _ := strconv.ParseInt(r.URL.Query().Get("d"), 10, 64)
	d = max(0, d)
	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("X-Total", strconv.FormatInt(i.Size(), 10))
	if d < i.Size() {
		_, _ = io.Copy(w, io.NewSectionReader(f, d, i.Size()-d))
	}
}

func borraCaptura(w http.ResponseWriter, r *http.Request) {
	n := r.URL.Query().Get("p")
	if r.URL.Query().Get("c") != "dir" || !reCaptura.MatchString(n) { // nada que no sea una captura del juego
		http.Error(w, "solo capturas", http.StatusForbidden)
		return
	}
	o := raiz(w, r)
	if o == nil {
		return
	}
	defer o.Close()
	if err := o.Remove(n); err != nil && !os.IsNotExist(err) {
		http.Error(w, "no la puedo borrar", http.StatusConflict)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

var eligiendo sync.Mutex

func eligeCarpeta(w http.ResponseWriter, r *http.Request) {
	c := r.URL.Query().Get("c")
	t := map[string]string{"dir": "Elige la carpeta Screenshots de Escape from Tarkov", "logs": "Elige la carpeta Logs de Escape from Tarkov"}[c]
	if t == "" || !eligiendo.TryLock() {
		http.Error(w, "ocupado", http.StatusConflict)
		return
	}
	defer eligiendo.Unlock()
	carpetas.Lock()
	antes := carpetas.r[c]
	carpetas.Unlock()
	p := dialogoCarpeta(t, antes)
	if p == "" {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	if c == "logs" && !strings.EqualFold(filepath.Base(p), "logs") { // si eliges la del juego, busco dentro
		for _, d := range []string{"Logs", filepath.Join("build", "Logs")} {
			if esDir(filepath.Join(p, d)) {
				p = filepath.Join(p, d)
				break
			}
		}
	}
	carpetas.Lock()
	carpetas.r[c] = p
	b, _ := json.MarshalIndent(carpetas.r, "", " ")
	carpetas.Unlock()
	if err := escribeSeguro(rutaCarpetas(), b, false); err != nil {
		log.Print(err)
	}
	responde(w, map[string]string{"ruta": p})
}
