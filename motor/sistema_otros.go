//go:build !windows

package main

import (
	"fmt"
	"os"
	"path/filepath"
)

// Solo para probar el motor fuera de Windows: todo sale de variables de entorno.
func init() {
	if o := os.Getenv("UB_ORIGEN"); o != "" {
		origen = o
	}
}
func carpetasPropias() (string, string) {
	b := os.Getenv("UB_BASE")
	return filepath.Join(b, "datos"), filepath.Join(b, "local")
}
func avisoGrave(t string)               { fmt.Fprintln(os.Stderr, "AVISO:", t) }
func posiblesCapturas() []string        { return []string{os.Getenv("UB_CAPTURAS")} }
func posiblesRegistros() []string       { return []string{os.Getenv("UB_LOGS")} }
func navegadores() []string             { return []string{os.Getenv("UB_NAVEGADOR")} }
func dialogoCarpeta(_, _ string) string { return os.Getenv("UB_ELIGE") }
