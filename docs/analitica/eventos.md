# Diccionario de eventos de Publicola

Los nombres coinciden en la capa de datos y GA4. Clarity recibe un subconjunto de eventos comerciales cuando tiene el permiso correspondiente. Los identificadores se pueden consultar en [el inventario](inventario.csv).

| Evento | Cuándo se genera |
| --- | --- |
| page_view | Visualización pública elegible después de permitir estadísticas. La restauración desde la caché de navegación cuenta como otra visualización. |
| scroll_depth | Hito de profundidad de 10, 25, 50, 75, 90 o 100 %, una vez por visualización. |
| active_time | Hito de 10, 30, 60, 120, 180, 300 o 600 segundos activos, una vez por visualización. |
| section_view | Primera visualización de una sección identificada. |
| click_whatsapp, click_phone, click_email | Clic en el canal correspondiente. Conserva el control, su ubicación y el servicio asociado cuando existe. |
| click_contact, click_quote, click_schedule, click_hire | Clic en un control de contacto, cotización, agenda o contratación. Los tres últimos requieren el control de esa función. |
| click_pricing | Visita a planes o apertura de una pregunta identificada sobre precio. |
| view_service, click_service | Visualización de una ficha de servicio y clic en su enlace. |
| service_details | Apertura de información adicional en la ficha. |
| service_interest | Se alcanzan 30 segundos activos y al menos 50 % de profundidad en una ficha. |
| service_contact | Acción de contacto en un servicio o tras consultar un servicio durante la misma sesión de pestaña. |
| service_return | Consulta de un servicio observado en una sesión de pestaña anterior, dentro de la ventana local. |
| menu_click, footer_click, link_click, button_click | Acciones de navegación identificadas. Un clic comercial también puede aparecer en el desglose del menú o el pie. |
| card_click, image_click | Interacción con una tarjeta o una imagen enlazada. |
| faq_open | Apertura de una pregunta frecuente. Una pregunta sobre precios también puede indicar click_pricing. |
| external_link_click, social_click | Clic en un enlace externo o red social. |
| file_download | Clic en un documento descargable. Indica intención de descarga. |
| video_start, video_complete | Inicio y fin de un video HTML público identificado con reproducción manual. |
| internal_search, search_no_results | Búsqueda en portada o guías y resultado vacío cuando corresponde. Se registra la categoría del resultado. |
| form_view, form_start | El formulario entra en la vista y la persona interactúa con un campo o intenta enviarlo con validación superada. |
| form_progress | Interacción con 25, 50, 75 o 100 % de los campos medibles. La posición expresa el hito. |
| form_error | Validación, límite de frecuencia, red o servidor. Solo se registra la categoría. |
| form_submit | Intento validado que se envía al servidor. |
| form_abandon | Estimación al salir con un formulario iniciado, sin aceptación ni solicitud en curso. Depende de lo que el navegador pueda transmitir al salir. |
| form_success | La API de solicitudes responde con éxito. |
| generate_lead | El servidor acepta una solicitud de contacto o participación de la vitrina. Es el evento clave principal de GA4. |
| quote_confirmed, appointment_booked | Preparados para un flujo con confirmación verificable. Se anotan en el registro comercial agregado hasta que exista ese flujo. |
| intent_level | Primera categoría observada y cambios de categoría durante la visualización. |

| Parámetro | Significado |
| --- | --- |
| element_id, element_category, element_location | Identificador, categoría y ubicación. Los controles repetidos en una plantilla se pueden desglosar por page_path. |
| service_name | Identificador del servicio actual o consultado en la sesión cuando corresponde. |
| page_path, page_location, page_referrer, origin_page | Ruta pública, URL saneada, procedencia saneada y página pública anterior cuando se conoce. |
| position, interaction_type | Posición en la zona o hito de formulario y tipo de interacción. |
| scroll_depth, engagement_seconds, elapsed_seconds | Mayor profundidad vista o hito del evento, segundos activos y segundos transcurridos. Para informes de lectura se usan hitos y tasas. |
| session_page_count | Visualizaciones medidas en la pestaña, con reinicio por 30 minutos sin actividad. |
| utm_source, utm_medium, utm_campaign, utm_content, utm_term | Valores de campaña expresamente permitidos. |
| first_source, last_source | Primera y última procedencia conocida en la ventana local. GA4 mantiene dimensiones nativas de atribución separadas. |
| outcome, stage | Resultado categórico y etapa comercial. |
| lead_band, lead_score | Nivel y puntuación estimada de 0 a 100. |

Las dimensiones de dispositivo, navegador, sistema operativo, resolución y geografía son las nativas de GA4. Los eventos de formularios transmiten la etapa y la categoría de resultado. El puntaje dura hasta 30 días y deduplica las interacciones por regla y, para vistas, por servicio. Los pesos iniciales están en [modelo.js](../../analitica/modelo.js).
