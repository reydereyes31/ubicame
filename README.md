# Ubícame

Te dice dónde estás en Escape from Tarkov a partir de tus propias capturas de pantalla. Lleva mapas, misiones, llaves, balas, precios, jefes y rutas de loot. Es un proyecto personal, gratis y sin ánimo de lucro.

## Descargar

1. Descarga [Ubicame.exe](https://github.com/reydereyes31/ubicame/raw/main/publicado/Ubicame.exe) y guárdalo en una carpeta tuya, por ejemplo en Documentos.
2. Ábrelo. Si Windows avisa de "editor desconocido", es porque el programa no lleva firma de pago: pulsa **Más información** y **Ejecutar de todas formas**.
3. En el juego, haz una captura. Eso es todo.

Encuentra solo las carpetas del juego. Si alguna no aparece, elígela en Ajustes y no te la vuelve a pedir. Necesita Windows 10 u 11 con Edge o Chrome.

## Actualizaciones

Al abrirse mira si hay una versión nueva aquí y se la pone. Tus llaves, misiones, notas y ajustes no se tocan.

## Qué hace y qué no

- Lee los **nombres** de tus capturas y los **registros** que escribe el juego. Nada más.
- Solo borra capturas si activas esa opción.
- No toca el juego, ni su memoria, ni su conexión. No muestra a otros jugadores ni se pone encima del juego.
- Tus datos se quedan en tu PC, en `%APPDATA%\Ubicame`.
- Se conecta a tarkov.dev, a la wiki y a esta página de GitHub.

No está hecho ni aprobado por Battlestate Games, así que úsalo bajo tu responsabilidad.

## Créditos

- Mapas: [tarkov-dev-svg-maps](https://github.com/the-hideout/tarkov-dev-svg-maps), CC BY-NC-SA 4.0, adaptados. Su licencia no permite usarlos en trampas, radares ni superposiciones dentro del juego.
- Datos: [tarkov.dev](https://tarkov.dev).
- Contenido de los contenedores: [SPT](https://github.com/sp-tarkov/server-csharp), CC BY-NC-SA 4.0, adaptado.
- Fotos y datos de misiones y jefes: [Escape from Tarkov Wiki](https://escapefromtarkov.fandom.com) y sus autores, CC BY-NC-SA.

Los mapas y las tablas adaptadas se comparten con esas mismas licencias. Solo para uso no comercial.

## Para desarrollar

- `pagina/`: la interfaz (HTML y JavaScript). `motor/`: el programa de Windows (Go, sin dependencias).
- `./publicar.sh "Novedad"` genera lo que hay en `publicado/`.
