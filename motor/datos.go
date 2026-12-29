package main

import (
	"encoding/json"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Los datos del usuario: lo que la página guarda, en un archivo con copia de la versión anterior.
var datos = struct {
	sync.Mutex
	m     map[string]string
	seq   map[string]int64
	sucio bool
}{m: map[string]string{}, seq: map[string]int64{}}

var escribiendo sync.Mutex

func rutaDatos() string { return filepath.Join(dirDatos, "datos.json") }

func cargaDatos() {
	for _, f := range []string{rutaDatos(), rutaDatos() + ".anterior"} {
		b, err := os.ReadFile(f)
		if err != nil {
			continue
		}
		m := map[string]string{}
		if err := json.Unmarshal(b, &m); err != nil {
			log.Printf("%s dañado: %v", f, err)
			continue
		}
		datos.m = m
		break
	}
	go func() {
		for range time.Tick(time.Second) {
			vuelca()
		}
	}()
}

func vuelca() {
	escribiendo.Lock()
	defer escribiendo.Unlock()
	datos.Lock()
	if !datos.sucio {
		datos.Unlock()
		return
	}
	b, _ := json.MarshalIndent(datos.m, "", " ")
	datos.sucio = false
	datos.Unlock()
	if err := escribeSeguro(rutaDatos(), b, true); err != nil {
		log.Print("guardar: ", err)
		datos.Lock()
		datos.sucio = true
		datos.Unlock()
	}
}

// Escribe en un temporal y lo cambia de golpe, para no dejar nunca medio archivo.
func escribeSeguro(ruta string, b []byte, copia bool) error {
	t := ruta + ".tmp"
	f, err := os.Create(t)
	if err != nil {
		return err
	}
	_, err = f.Write(b)
	if err == nil {
		err = f.Sync()
	}
	if e := f.Close(); err == nil {
		err = e
	}
	if err != nil {
		return err
	}
	if copia {
		if a, err := os.ReadFile(ruta); err == nil && len(a) > 0 {
			_ = os.WriteFile(ruta+".anterior", a, 0o644)
		}
	}
	return os.Rename(t, ruta)
}

func todosLosDatos() map[string]string {
	datos.Lock()
	defer datos.Unlock()
	m := make(map[string]string, len(datos.m))
	for k, v := range datos.m {
		m[k] = v
	}
	return m
}

func ponDato(w http.ResponseWriter, r *http.Request) {
	var d struct {
		K string  `json:"k"`
		V *string `json:"v"`
		S int64   `json:"s"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 8<<20)).Decode(&d); err != nil || !strings.HasPrefix(d.K, "customs-") || len(d.K) > 80 {
		http.Error(w, "dato no válido", http.StatusBadRequest)
		return
	}
	datos.Lock()
	if d.S >= datos.seq[d.K] { // si dos llegan cruzados, gana el último que se escribió
		datos.seq[d.K] = d.S
		if d.V == nil {
			delete(datos.m, d.K)
		} else {
			datos.m[d.K] = *d.V
		}
		datos.sucio = true
	}
	datos.Unlock()
	w.WriteHeader(http.StatusNoContent)
}
