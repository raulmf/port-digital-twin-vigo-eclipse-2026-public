# Eclipse solar de 2026 en Vigo

[**Abrir la aplicación 3D**](https://raulmf.github.io/eclipse-vigo/)

Explora cómo se veía el cielo desde distintos puntos de Vigo durante el eclipse del 12 de agosto de 2026. Selecciona una vista de la escena o mueve la cámara hacia el oeste para situar el Sol respecto a los edificios.

La simulación representa el máximo local a las **20:30:10** (hora peninsular de verano), con un azimut de 279°, una elevación de 12° y un 99,1 % del disco solar cubierto. El Sol y la Luna se dibujan mediante una superposición SVG. Es una aproximación visual a un instante fijo, sin cálculo de efemérides en tiempo real.

## Datos y requisitos

Se necesita conexión a internet y un navegador compatible con WebGL 2. La aplicación carga ArcGIS Maps SDK for JavaScript 4.34 desde el CDN de Esri y consulta la [escena web de ArcGIS Online](https://www.arcgis.com/home/item.html?id=792255e99a4949dcb2ea3ac3b1400db9), los [puntos de observación](https://tiles.arcgis.com/tiles/CQghJ1IcnV6WlQrf/arcgis/rest/services/Puntos_Observacion_Eclipse/SceneServer) y los [edificios de Vigo](https://services9.arcgis.com/ss3qikvq575kYKRJ/arcgis/rest/services/Edificios_3D_de_Vigo_en_vectorial/SceneServer). La disponibilidad y los permisos de estos recursos dependen de sus propietarios. Este repositorio no incluye una copia de los datos.

## Ejecución local

Desde la carpeta del proyecto, con Python 3 instalado, ejecuta `python -m http.server 8000 --bind 127.0.0.1` y abre [localhost:8000](http://localhost:8000). No hay que compilar la aplicación.

## Publicación y mantenimiento

GitHub Pages publica la raíz de la rama `main` de este repositorio. La interfaz se define en `index.html`, los estilos en `style.css` y la escena y la simulación en `main.js`. Para actualizar la web, revisa y publica aquí los cambios de esos tres archivos. Las actualizaciones del proyecto de desarrollo no se sincronizan automáticamente. Todo el contenido publicado es público. Mantén las credenciales fuera del código.
