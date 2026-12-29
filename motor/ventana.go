package main

import (
	"errors"
	"fmt"
	"os/exec"
	"path/filepath"
)

// Abre la página como ventana propia, con un perfil aparte del navegador de siempre.
func abreVentana(p int, ruta string) (func(), error) {
	args := []string{
		fmt.Sprintf("--app=http://127.0.0.1:%d%s", p, ruta),
		"--user-data-dir=" + filepath.Join(dirLocal, "ventana"),
		"--no-first-run", "--no-default-browser-check", "--disable-search-engine-choice-screen", "--disable-sync",
		"--window-size=1500,950",
		"--autoplay-policy=no-user-gesture-required",                                                                            // para que la voz hable sin tener que pulsar antes
		"--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", // que no se duerma mientras juegas
		"--disable-features=msEdgeSidebarV2,Translate",
	}
	err := errors.New("ningún navegador")
	for _, n := range navegadores() {
		c := exec.Command(n, args...)
		if err = c.Start(); err == nil {
			return func() { _ = c.Wait() }, nil
		}
	}
	return nil, err
}
