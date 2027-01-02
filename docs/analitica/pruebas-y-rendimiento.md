# Pruebas de analítica de Publicola

Base de la web pública d1eb4b5a336df618a46ae5bc10cc83254fa14352. Las comprobaciones se ejecutaron en una copia independiente.

## Pruebas funcionales

Nueve pruebas automáticas en Chromium pasaron en vistas de computadora, móvil y tablet. Se interceptaron las solicitudes a proveedores y a la API de contacto. Se verificaron el modo desactivado, los permisos separados para Google y Microsoft, rechazo y revocación, parámetros no autorizados, WhatsApp por ubicación, deduplicación de puntos, lectura, tráfico interno, área de clientes, búsqueda vacía y rechazo y aceptación del formulario. La carga de datos inspeccionada contenía resultados y etapas, con los valores de los campos y los textos de búsqueda excluidos.

El primer ensayo simuló la comprobación de sesión con HTTP 200 y redirigía la portada al área de clientes. Se corrigió a HTTP 401 para visitantes públicos. También se diferenciaron los identificadores principales de WhatsApp de fichas y de contacto. Chromium necesitó ejecución aislada con permiso del sistema para acceder a su canal de procesos local.

## Lighthouse en la portada

Lighthouse 13.9.1, perfil móvil, servidor aislado y recursos de terceros bloqueados. Una pasada por variante.

| Variante | Rendimiento | SEO | FCP | LCP | TBT | CLS | Peticiones |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Base en Git | 99 | 100 | 1,653 ms | 1,653 ms | 32 ms | 0 | 17 |
| Integración desactivada | 98 | 100 | 1,802 ms | 1,802 ms | 0 ms | 0 | 19 |
| Piloto local con aviso | 98 | 100 | 1,802 ms | 1,802 ms | 0 ms | 0 | 26 |

La muestra mide el código propio y el aviso de consentimiento. Falta medir la versión publicada con las dos etiquetas reales después de consentir. El reporte de campo de Search Console mostraba «No data» para móvil y computadora. PageSpeed Insights respondió HTTP 429 al pedir la línea base pública.

## Repetir y validar la publicación

- Ejecutar instrumentar.py con --check y las pruebas con Node y Playwright. El archivo de pruebas acepta PLAYWRIGHT_MODULE y CHROME_BIN.
- Extraer el commit base a un directorio temporal y ejecutar rendimiento.mjs con PUBLICOLA_BASELINE, CHROME_BIN y LIGHTHOUSE_CLI. PUBLICOLA_BENCH_OUTPUT indica el directorio de resultados.
- En GTM Preview y Tag Assistant, verificar el consentimiento y un evento por acción. El flujo rechaza parámetros desconocidos en la URL. Desactivar «Include debug signal in the URL» para que Tag Assistant no añada un parámetro de depuración.
- En DebugView y Realtime, verificar el ingreso de eventos de prueba. Para validar conversiones, usar un entorno que simule la recepción de solicitudes. En Clarity, comprobar el enmascaramiento y los mapas con una sesión de prueba consentida.
