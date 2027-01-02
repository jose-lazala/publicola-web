# Analítica de la web pública de Publicola

Implementación para la vitrina estática de GitHub Pages con JavaScript nativo. Cubre 153 páginas, diez rutas de servicio y 9,686 entradas de inventario, incluidos controles repetidos por ruta, secciones y controles dinámicos. El área de clientes y otros flujos privados quedan fuera de la instrumentación.

- [Inventario](inventario.csv) y [diccionario de eventos](eventos.md)
- [Contenedor de Google Tag Manager](gtm-publicola.json) y [ajustes de GA4](ga4-admin.json)
- [Vista previa de Data Studio](dashboard/index.html), [diseño de los ocho paneles](dashboard/data-studio.json) y [plantilla comercial privada](dashboard/comercial-agregado.csv)
- [Manual de lectura](manual.md) y [pruebas y rendimiento](pruebas-y-rendimiento.md)

## Arquitectura y configuración

El arranque diferido carga la configuración estática. Cuando está habilitado, aplica la lista de rutas, depura la URL y espera el consentimiento correspondiente. Google Tag Manager recibe el consentimiento v2 y maneja la etiqueta de Google y los eventos de GA4. El cargador separado de Clarity comprueba el permiso de grabaciones. La decisión del visitante se conserva hasta 180 días. Retirar un permiso detiene su emisión, expira las cookies reconocidas y recarga la página.

| Variable | Uso |
| --- | --- |
| ANALYTICS_ENABLED | Activación explícita para la web pública. El valor publicado requiere una verificación previa de las etiquetas. |
| GTM_CONTAINER_ID | Identificador público del contenedor web. |
| GA4_MEASUREMENT_ID | Identificador público del flujo de GA4. |
| CLARITY_PROJECT_ID | Identificador público del proyecto Clarity. |
| CLARITY_MASKING_VERIFIED | Confirmación operativa del modo estricto de Clarity, del enmascaramiento y del ensayo con consentimiento. |
| ANALYTICS_UTM_FILE | JSON opcional con listas de valores aprobados de UTM. Acepta las cinco claves utm_* y valores en formato de identificador. |
| ANALYTICS_DEBUG | Vista previa en localhost. Produce una capa de datos local y evita las peticiones de los proveedores. |

Ejecutar configurar.py con esas variables para generar analitica/config.js. La configuración pública contiene identificadores de medición, nunca credenciales. Para excluir al equipo se puede marcar el navegador con publicolaAnalytics.setInternal(true). El entorno local de depuración usa exclusivamente tráfico simulado.

Para nuevas páginas o controles, ejecutar instrumentar.py y revisar el inventario generado. El generador conserva el texto y marcado existente al insertar atributos y el arranque propio. Los scripts que crean nuevos controles pueden indicar los atributos directamente. La vitrina manda resultados categóricos al terminar una búsqueda y al confirmar una recepción. El estado local de intención se limita a 30 días y evita sumar repetidamente una misma regla. Se usa almacenamiento ordinario del navegador con consentimiento.

## Configuración en las cuentas

**GTM.** Importar gtm-publicola.json a un espacio de trabajo del contenedor público. Revisar la vista previa, conservar otros cambios del espacio y verificar que los parámetros de privacidad están presentes. El archivo se puede regenerar con generar-gtm.py y datos de un export real mediante --base-export. La etiqueta de Google configura send_page_view en false. El cargador propio envía una vista después del consentimiento.

**GA4.** Se verificó el flujo de publicola.com.do y se desactivó la Medición Mejorada para evitar duplicados. Se creó generate_lead como evento clave, una vez por evento. Registrar las dimensiones para informes conforme a ga4-admin.json. Revisar la retención de la propiedad antes de reducir una ventana existente. Las demás confirmaciones comerciales dependen del flujo que las pueda acreditar.

**Clarity.** Proyecto Publicola | Web pública con modo estricto y cookies predeterminadas desactivadas. Las decisiones de consentimiento de analítica se pasan mediante ConsentV2. Revisar el efecto del modo estricto después del período de propagación de Microsoft y usar una sesión aprobada para verificar grabaciones. La documentación oficial describe mapas por clics, desplazamiento y áreas, errores de JavaScript, clics repetitivos, clics muertos y retrocesos. Los enlaces de Clarity conservan los controles de acceso del proyecto.

**Search Console.** Verificada la propiedad existente https://publicola.com.do/ en la cuenta de Publicola. El sitio ya incluye el archivo de verificación y los dos sitemaps existentes. En Data Studio se usan Impresión del sitio para consultas e Impresión de URL para páginas.

**Data Studio.** Configurar los conectores oficiales de Analytics y Search Console con las credenciales apropiadas y acceso restringido. Los filtros geográficos y de servicio de GA4 se aplican donde coincidan las dimensiones del conector. El panel orgánico tiene sus filtros nativos. La [especificación del informe](dashboard/data-studio.json) describe los ocho paneles, campos y fuentes. La visualización de recorridos y embudos secuenciales se apoya en Exploraciones de GA4. Las etapas comerciales externas van por separado en la hoja agregada, sin nombres, correos, teléfonos ni identificadores de clientes.

## Costos

US$0 de licencias previstas con GA4 estándar, GTM estándar, Microsoft Clarity, Data Studio sin costo, Search Console y, si hace falta, Google Sheets para resúmenes agregados. La implementación usa el alojamiento existente. El conector de GA4 está sujeto a sus cuotas y las opciones de muestreo del proveedor.

- [Google Analytics](https://marketingplatform.google.com/about/analytics/)
- [Google Tag Manager](https://marketingplatform.google.com/about/tag-manager/)
- [Microsoft Clarity](https://learn.microsoft.com/en-us/clarity/faq)
- [Google Data Studio](https://docs.cloud.google.com/data-studio/welcome)
- [Search Console](https://search.google.com/search-console/about)
- [Consent Mode](https://developers.google.com/tag-platform/security/guides/consent?consentmode=basic)
- [Enmascaramiento en Clarity](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking)
- [Conector oficial de GA4](https://docs.cloud.google.com/data-studio/connect-to-google-analytics)
- [Conector oficial de Search Console](https://docs.cloud.google.com/data-studio/connect-to-search-console)
