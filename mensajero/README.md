# Mensajero

Pasa las posiciones entre los compañeros de una sala. Funciona en Cloudflare Workers, en el plan gratis.

Todo le llega cifrado con el código de la sala. El código nunca sale de los programas, así que el mensajero no puede leer nada. Solo guarda lo último que mandó cada uno mientras sigue conectado.

En Cloudflare, conecta este repositorio con:

- Nombre: `ubicame-mensajero`
- Carpeta del proyecto (Path o Root directory): `mensajero`
- Orden para publicar: `npx wrangler deploy`
