package main

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

var origen = "https://raw.githubusercontent.com/reydereyes31/ubicame/main/publicado/"

type version struct {
	Motor     int      `json:"motor"`
	MotorSha  string   `json:"motorSha"`
	Pagina    int      `json:"pagina"`
	PaginaSha string   `json:"paginaSha"`
	MinMotor  int      `json:"minMotor"`
	Novedades []string `json:"novedades"`
}

var (
	listo    atomic.Bool
	haciendo atomic.Value
	nueva    struct {
		sync.Mutex
		v     version
		vista time.Time
		err   string
	}
)

func init() { haciendo.Store("") }

func estadoVersion() map[string]any {
	pagina.RLock()
	p := pagina.v
	pagina.RUnlock()
	nueva.Lock()
	defer nueva.Unlock()
	return map[string]any{"motor": motorV, "pagina": p, "hayMotor": nueva.v.Motor > motorV, "hayPagina": nueva.v.Pagina > p && nueva.v.MinMotor <= motorV,
		"novedades": nueva.v.Novedades, "mirado": nueva.vista.UnixMilli(), "error": nueva.err}
}

func trae(n string, tope int64, plazo time.Duration) ([]byte, error) {
	ctx, fin := context.WithTimeout(context.Background(), plazo)
	defer fin()
	q, err := http.NewRequestWithContext(ctx, "GET", origen+n, nil)
	if err != nil {
		return nil, err
	}
	r, err := http.DefaultClient.Do(q)
	if err != nil {
		return nil, err
	}
	defer r.Body.Close()
	if r.StatusCode != 200 {
		return nil, fmt.Errorf("GitHub responde %d", r.StatusCode)
	}
	b, err := io.ReadAll(io.LimitReader(r.Body, tope+1))
	if err == nil && int64(len(b)) > tope {
		err = errors.New("archivo demasiado grande")
	}
	return b, err
}

func buena(b []byte, sha string) bool {
	h := sha256.Sum256(b)
	return len(sha) == 64 && strings.EqualFold(hex.EncodeToString(h[:]), sha)
}

func miraVersion(plazo time.Duration) bool {
	b, err := trae("version.json", 1<<16, plazo)
	var v version
	if err == nil {
		err = json.Unmarshal(b, &v)
	}
	nueva.Lock()
	defer nueva.Unlock()
	nueva.vista = time.Now()
	nueva.err = ""
	if err != nil {
		log.Print("versión: ", err)
		nueva.err = "No he podido mirar si hay novedades."
		return false
	}
	nueva.v = v
	return true
}

func vigilaVersion() {
	for range time.Tick(30 * time.Minute) {
		miraVersion(15 * time.Second)
	}
}

func rutaPagina() string { return filepath.Join(dirLocal, "pagina.html") }

// La más nueva entre la que lleva el .exe y la última descargada.
func mejorPagina() []byte {
	if b, err := os.ReadFile(rutaPagina()); err == nil && versionDe(b) > versionDe(paginaDentro) {
		if s, err := os.ReadFile(rutaPagina() + ".sha"); err == nil && buena(b, string(s)) {
			return b
		}
	}
	return paginaDentro
}

func bajaPagina(plazo time.Duration) error {
	nueva.Lock()
	v := nueva.v
	nueva.Unlock()
	if v.MinMotor > motorV {
		return errors.New("antes hay que actualizar el programa: ciérralo y vuelve a abrirlo")
	}
	b, err := trae("ubicame.html", 64<<20, plazo)
	if err != nil {
		return err
	}
	if !buena(b, v.PaginaSha) || versionDe(b) != v.Pagina {
		return errors.New("la descarga no cuadra; prueba dentro de unos minutos")
	}
	if err = escribeSeguro(rutaPagina(), b, false); err == nil {
		err = escribeSeguro(rutaPagina()+".sha", []byte(v.PaginaSha), false)
	}
	if err != nil {
		log.Print(err)
	}
	ponPagina(b)
	log.Printf("página %d", v.Pagina)
	return nil
}

// Al arrancar. Devuelve true si el .exe ha cambiado y hay que pasarle el relevo al nuevo.
func alDia(recien bool) bool {
	if !miraVersion(4 * time.Second) {
		return false
	}
	nueva.Lock()
	v := nueva.v
	nueva.Unlock()
	if v.Motor > motorV && !recien {
		haciendo.Store("Actualizando el programa…")
		if err := cambiaMotor(v); err != nil {
			log.Print("motor: ", err)
		} else {
			return true
		}
	}
	pagina.RLock()
	p := pagina.v
	pagina.RUnlock()
	if v.Pagina > p {
		haciendo.Store("Poniendo la última versión…")
		if err := bajaPagina(25 * time.Second); err != nil {
			log.Print("página: ", err)
		}
	}
	haciendo.Store("")
	return false
}

// Se mira al arrancar: después de renombrar el .exe en marcha ya no sería de fiar.
var rutaExe, errExe = func() (string, error) {
	e, err := os.Executable()
	if err != nil {
		return "", err
	}
	return filepath.EvalSymlinks(e)
}()

func miRuta() (string, error) { return rutaExe, errExe }

func cambiaMotor(v version) error {
	b, err := trae("Ubicame.exe", 128<<20, 90*time.Second)
	if err != nil {
		return err
	}
	if !buena(b, v.MotorSha) {
		return errors.New("la descarga no cuadra")
	}
	e, err := miRuta()
	if err != nil {
		return err
	}
	if err = os.WriteFile(e+".nuevo", b, 0o755); err != nil {
		return err
	}
	_ = os.Remove(e + ".viejo")
	if err = os.Rename(e, e+".viejo"); err != nil { // Windows deja renombrar un .exe en marcha, no borrarlo
		_ = os.Remove(e + ".nuevo")
		return err
	}
	if err = os.Rename(e+".nuevo", e); err != nil {
		_ = os.Rename(e+".viejo", e)
		return err
	}
	return nil
}

func relevo(srv *http.Server, p int) bool {
	e, err := miRuta()
	if err != nil {
		return false
	}
	vuelca()
	_ = srv.Close()
	c := exec.Command(e, "-sinventana", "-actualizado", fmt.Sprintf("-puerto=%d", p))
	if err := c.Start(); err != nil {
		log.Print(err)
		avisoGrave("Me he actualizado, pero no he podido volver a abrirme. Abre Ubícame otra vez.")
	}
	return true
}

func limpiaViejo() {
	if e, err := miRuta(); err == nil {
		go func() {
			for range 10 {
				if err := os.Remove(e + ".viejo"); err == nil || os.IsNotExist(err) {
					return
				}
				time.Sleep(time.Second)
			}
		}()
	}
}
