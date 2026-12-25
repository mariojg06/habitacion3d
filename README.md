# Habitación 3D

Diseña tu habitación en 3D desde el navegador, sin registrarte ni instalar nada.

**Abrir:** https://mariojg06.github.io/habitacion3d/

- Pon tus medidas, puertas, ventanas, pilares y vigas.
- Coloca muebles y mira la habitación de día, al atardecer o de noche.
- Sube fotos de tu cuarto siguiendo la guía y compáralas con el 3D. No salen de tu navegador.
- Contesta la encuesta y recibe tres propuestas de distribución.
- Entra y paséate con WASD, o con el mando en pantalla si usas el móvil.
- Guarda una imagen o descarga el diseño en un archivo.

Los diseños se guardan solo en tu navegador. Los precios de los productos son orientativos. Este proyecto no tiene relación con las tiendas que aparecen.

## Cómo está hecho

HTML, CSS y JavaScript sin compilar, con [three.js](https://threejs.org) para el 3D.

| Archivo | Qué hace |
|---|---|
| `main.js` | Pantallas, botones y guardado |
| `escena.js` | Cámara, luces, sombras y arrastre |
| `iacuarto.js` | Texto para tu IA y montaje de su respuesta |
| `misfotos.js` | Guía y fotos de la habitación real |
| `paseo.js` | Andar por dentro con WASD o mando táctil |
| `sala.js` | Paredes, suelo, puertas y ventanas |
| `muebles.js`, `modelos.js` | Muebles creados por código |
| `texturas.js`, `materiales.js` | Madera, tela, metal... |
| `disenador.js` | Reglas de distancia y propuestas |
| `nube.js` | Guarda los diseños en el navegador |

Para probarlo en local: `python -m http.server` y abrir http://localhost:8000
