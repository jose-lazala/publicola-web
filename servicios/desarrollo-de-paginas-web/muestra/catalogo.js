export const paletas = {
  petroleo: ["#13475a","#efd59e"],
  bosque: ["#254b3c","#c0d9ad"],
  vino: ["#66354b","#f4cbce"],
  marino: ["#193b69","#a8d9ef"],
  grafito: ["#29343a","#ffd393"],
  arcilla: ["#663b2c","#f4d8b6"]
};

export const sectores = {
  "comercio": {
    nombre: "Comercio y distribución",
    titular: "Suministros para tu empresa.",
    catalogo: true,
    cotizar: "Cotizar mi pedido",
    encabezado: "Líneas de productos",
    invitacion: "¿Ya tienes una lista de compra?",
    solicitud: "Envíanos los productos, las cantidades y el lugar de entrega para preparar una cotización.",
    intro: "reunimos papelería, utensilios y pequeños electrodomésticos en un solo pedido. Envíanos tu lista y las cantidades que necesitas.",
    servicios: [
      ["Materiales de oficina","Papel, carpetas y artículos de escritorio para el trabajo diario."],
      ["Menaje y utensilios","Platos, recipientes y utensilios para equipar cocinas, comedores y negocios."],
      ["Pequeños electrodomésticos","Consulta las opciones de cafeteras, licuadoras y hornos de mostrador."]
    ],
    etiqueta: "Distribuidora",
    empresa: "Suministros Antillas",
    paleta: "marino",
    alias: ["comercio","distribución","distribuidor","distribuidoras","tienda surtida","suplidores","ventas al por mayor"],
    foto: "02-tienda-surtida"
  },
  "construccion": {
    nombre: "Construcción e ingeniería civil",
    titular: "Construcción y remodelación a tu medida.",
    cotizar: "Cotizar mi obra",
    encabezado: "Trabajos que puedes contratar",
    invitacion: "Cuéntanos qué quieres construir.",
    solicitud: "Indica el tipo de trabajo, la ubicación de la obra y cuándo te gustaría empezar.",
    intro: "construimos viviendas, remodelamos locales y supervisamos el trabajo en obra. Cuéntanos dónde vas a construir y qué tienes previsto.",
    servicios: [
      ["Construcción de obras","Revisamos el alcance y organizamos las etapas, materiales y trabajos que requiere el proyecto."],
      ["Remodelaciones","Te ayudamos a renovar y redistribuir espacios para adaptarlos a un nuevo uso."],
      ["Supervisión de obra","Revisamos en campo el avance de los trabajos y su correspondencia con los planos."]
    ],
    etiqueta: "Constructora",
    empresa: "Constructora Isabela",
    paleta: "grafito",
    alias: ["constructora","construcción","ingeniero","ingeniería civil","obras civiles","mantenimiento y obras"],
    foto: "16-ingenieria-civil"
  },
  "logistica": {
    nombre: "Almacén y logística",
    catalogo: false,
    encabezado: "Servicios de almacén",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Indica el volumen aproximado, las fechas y si necesitas despachos.",
    titular: "Espacio para tu inventario.",
    intro: "recibimos, almacenamos y preparamos tus mercancías para despacho.",
    cotizar: "Cotizar almacenamiento",
    servicios: [
      ["Almacenamiento","Consulta espacio por palé y tiempo de permanencia."],
      ["Recepción de mercancía","Coordina la fecha y el volumen de la próxima entrada."],
      ["Preparación de pedidos","Solicita la selección y el empaque de mercancía para despacho."]
    ],
    etiqueta: "Almacén y logística",
    empresa: "Almacenes del Puerto",
    paleta: "marino",
    alias: ["logística","distribución","depósitos","almacén","almacenaje","despacho","bodegas"],
    foto: "01-almacen"
  },
  "tecnologia": {
    nombre: "Tecnología y equipos informáticos",
    titular: "Equipa y conecta tu oficina.",
    cotizar: "Cotizar una solución",
    encabezado: "Equipos y servicios para tu oficina",
    invitacion: "¿Qué necesita tu equipo?",
    solicitud: "Dinos qué equipos buscas o qué problema necesitas resolver.",
    intro: "suministramos computadoras, instalamos redes y damos soporte a los equipos con los que trabajas.",
    servicios: [
      ["Soporte técnico","Revisamos la incidencia y te orientamos para que tu equipo pueda retomar su trabajo."],
      ["Equipos informáticos","Consulta computadoras, monitores y accesorios para tus puestos de trabajo."],
      ["Redes empresariales","Instalamos y configuramos la red que conecta los equipos de tu oficina."]
    ],
    etiqueta: "Tecnología",
    empresa: "Nexo Informática",
    paleta: "petroleo",
    alias: ["computadoras","ordenadores","impresoras","redes","soporte técnico","informática","equipos informáticos"],
    foto: "03-equipos-electronicos"
  },
  "odontologia": {
    nombre: "Centro odontológico",
    titular: "Cuida tu salud dental.",
    citas: true,
    cotizar: "Solicitar una cita",
    encabezado: "Servicios odontológicos",
    invitacion: "¿Cuándo te gustaría venir?",
    solicitud: "Dinos el servicio y el horario que prefieres. Recepción te contactará para confirmar tu cita.",
    intro: "te atendemos para tu primera evaluación, tu limpieza dental o un seguimiento de ortodoncia. Elige el motivo de tu visita.",
    servicios: [
      ["Evaluación dental","Reserva una primera visita para conversar con el odontólogo y revisar tu salud bucal."],
      ["Limpieza dental","Solicita una cita de higiene y cuidado preventivo."],
      ["Ortodoncia","Consulta los horarios para una evaluación de ortodoncia o una cita de seguimiento."]
    ],
    etiqueta: "Centro odontológico",
    empresa: "Centro Dental Coral",
    paleta: "bosque",
    alias: ["dentista","odontólogo","odontología","dientes","consultorio dental"]
  },
  "insumos": {
    nombre: "Venta de insumos médicos",
    titular: "Abastece tu centro de salud.",
    catalogo: true,
    cotizar: "Cotizar mis insumos",
    encabezado: "Insumos por categoría",
    invitacion: "Preparemos tu pedido de insumos.",
    solicitud: "Indica el artículo, la presentación y la cantidad que necesitas.",
    intro: "cotizamos los insumos de uso diario de consultorios y clínicas según la presentación y el volumen de tu pedido.",
    servicios: [
      ["Material gastable","Consulta guantes, gasas y otros consumibles por unidad de empaque."],
      ["Protección e higiene","Solicita precios de mascarillas, batas y artículos de higiene para tu centro."],
      ["Suministros de consultorio","Comparte tu lista de artículos para revisar presentaciones y disponibilidad."]
    ],
    etiqueta: "Insumos médicos",
    empresa: "Insumos del Caribe",
    paleta: "petroleo",
    alias: ["equipos médicos","material médico","insumos de salud","suministros médicos"],
    foto: "05-insumos-medicos"
  },
  "ferreteria": {
    nombre: "Ferretería",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Encuentra lo que necesitas para tu obra.",
    intro: "suministramos herramientas, fijaciones y materiales para trabajos de construcción y mantenimiento.",
    cotizar: "Cotizar materiales",
    servicios: [
      ["Herramientas","Martillos, llaves, niveles y herramientas para el trabajo diario."],
      ["Tornillería y fijaciones","Pide el tipo, la medida y la cantidad que requiere tu instalación."],
      ["Pintura y acabados","Consulta brochas, rodillos y consumibles para terminar el trabajo."]
    ],
    etiqueta: "Ferretería",
    empresa: "Ferretería La Llave",
    paleta: "grafito",
    alias: ["ferretero","herramientas","ferreterías","tornillería","materiales"],
    foto: "04-ferreteria"
  },
  "papeleria": {
    nombre: "Papelería",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Todo para tu próxima jornada.",
    intro: "preparamos pedidos de útiles y papelería para oficinas, escuelas y negocios.",
    cotizar: "Cotizar mis útiles",
    servicios: [
      ["Papel y cuadernos","Elige formatos y cantidades para imprimir, escribir o archivar."],
      ["Archivo y organización","Carpetas, separadores y archivadores para tus documentos."],
      ["Útiles de escritorio","Arma tu pedido de bolígrafos, marcadores y accesorios."]
    ],
    etiqueta: "Papelería",
    empresa: "Papel y Punto",
    paleta: "marino",
    alias: ["papel","útiles escolares","oficina","librería","cuadernos"],
    foto: "06-papeleria"
  },
  "textiles": {
    nombre: "Telas y textiles",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Telas para tu próxima confección.",
    intro: "cotizamos telas por metro o por rollo según el tejido, el color y la cantidad que necesitas.",
    cotizar: "Cotizar telas",
    servicios: [
      ["Algodón y lino","Consulta los colores y anchos disponibles para confección."],
      ["Telas para tapizar","Revisa materiales y texturas para muebles y cojines."],
      ["Pedidos por rollo","Comparte el tejido y el metraje para cotizar un pedido por volumen."]
    ],
    etiqueta: "Telas y textiles",
    empresa: "Textiles del Sol",
    paleta: "vino",
    alias: ["telas","tejidos","confección","tapicería"],
    foto: "07-textiles"
  },
  "muebles": {
    nombre: "Muebles e interiores",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Amuebla tu espacio a tu gusto.",
    intro: "te ayudamos a elegir piezas de sala, comedor y oficina según las medidas de tu espacio.",
    cotizar: "Cotizar muebles",
    servicios: [
      ["Salas y sillones","Consulta tapizados, colores y dimensiones de las piezas."],
      ["Mesas y comedores","Elige tamaño, acabado y cantidad de asientos."],
      ["Muebles de oficina","Cotiza escritorios y mobiliario auxiliar para tu equipo."]
    ],
    etiqueta: "Muebles e interiores",
    empresa: "Muebles Caoba",
    paleta: "arcilla",
    alias: ["mueblería","mobiliario","sillas","comedor","muebles de oficina"],
    foto: "08-muebles"
  },
  "vivero": {
    nombre: "Vivero",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Lleva el verde a tu espacio.",
    intro: "te ayudamos a escoger plantas y macetas para interiores, patios y jardines.",
    cotizar: "Consultar plantas",
    servicios: [
      ["Plantas de interior","Consulta opciones según la luz que recibe tu espacio."],
      ["Plantas para exterior","Palmas, arbustos y plantas de jardín por tamaño."],
      ["Macetas y sustratos","Completa tu pedido con el recipiente y el sustrato adecuados."]
    ],
    etiqueta: "Vivero",
    empresa: "Vivero Las Palmas",
    paleta: "bosque",
    alias: ["plantas","jardín","jardinería","macetas"],
    foto: "09-vivero"
  },
  "repuestos": {
    nombre: "Repuestos automotrices",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Encuentra la pieza para tu vehículo.",
    intro: "comprobamos la referencia de la pieza con la marca, el modelo y el año de tu vehículo antes de cotizar.",
    cotizar: "Consultar mi repuesto",
    servicios: [
      ["Frenos","Consulta discos y pastillas compatibles con tu vehículo."],
      ["Filtros","Solicita filtros de aire, aceite y cabina por referencia."],
      ["Correas y accesorios","Indica el modelo o el número de pieza para revisar disponibilidad."]
    ],
    etiqueta: "Repuestos automotrices",
    empresa: "Repuestos Antillanos",
    paleta: "grafito",
    alias: ["autopartes","automotriz","automóviles","piezas de vehículos"],
    foto: "10-repuestos"
  },
  "gastronomia": {
    nombre: "Gastronomía y repostería",
    titular: "Haz tu próximo encargo a tu gusto.",
    intro: "preparamos pedidos para tus reuniones y celebraciones según los sabores, las porciones y la fecha que elijas.",
    cotizar: "Cotizar mi encargo",
    encabezado: "Opciones para tu celebración",
    invitacion: "Hablemos de tu encargo.",
    solicitud: "Cuéntanos la fecha, para cuántas personas es y qué te gustaría pedir.",
    servicios: [
      ["Pasteles por encargo","Elige el sabor y el tamaño que necesitas para tu celebración."],
      ["Postres individuales","Arma una selección fácil de servir en una reunión o como regalo."],
      ["Pedidos para eventos","Consulta la cantidad de porciones y la entrega que necesitas para la fecha de tu actividad."]
    ],
    etiqueta: "Panadería y repostería",
    empresa: "Pan de la Esquina",
    paleta: "arcilla",
    alias: ["pan","repostería","pasteles","panadería","dulces","gastronomía"],
    foto: "11-panaderia"
  },
  "empaques": {
    nombre: "Empaques",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Empaca tu próximo envío.",
    intro: "cotizamos cajas, sobres y protección según el tamaño del producto y la cantidad de envíos.",
    cotizar: "Cotizar empaques",
    servicios: [
      ["Cajas de cartón","Elige una medida que se adapte a tus productos."],
      ["Sobres para envíos","Consulta tamaños y cantidades para tus despachos."],
      ["Protección y cierre","Completa tu pedido con papel de relleno y cinta de empaque."]
    ],
    etiqueta: "Empaques",
    empresa: "Empaques del Este",
    paleta: "bosque",
    alias: ["envases","empaque","embalaje","cajas","cartón"],
    foto: "12-empaques"
  },
  "carpinteria": {
    nombre: "Carpintería",
    catalogo: false,
    encabezado: "Trabajos a medida",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte las medidas aproximadas, el tipo de pieza y el acabado que buscas.",
    titular: "Muebles de madera hechos a medida.",
    intro: "fabricamos e instalamos piezas de madera a partir de tus medidas y del uso que les vas a dar.",
    cotizar: "Cotizar mi proyecto",
    servicios: [
      ["Gabinetes y cocinas","Diseñamos módulos y espacios de guardado según tus medidas."],
      ["Clósets y repisas","Aprovecha el espacio disponible con una distribución a medida."],
      ["Mobiliario comercial","Cotiza mostradores y exhibidores para tu local."]
    ],
    etiqueta: "Carpintería",
    empresa: "Taller de Cedro",
    paleta: "arcilla",
    alias: ["madera","ebanistería","gabinetes","carpintero"],
    foto: "13-carpinteria"
  },
  "colmado": {
    nombre: "Colmado",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Prepara tu compra del día.",
    intro: "reunimos víveres, frutas y abarrotes para que puedas pedir toda tu compra en una sola lista.",
    cotizar: "Consultar mi compra",
    servicios: [
      ["Frutas y víveres","Consulta qué hay fresco hoy y pide la cantidad que necesitas."],
      ["Abarrotes","Arroz, habichuelas y básicos de despensa en un solo pedido."],
      ["Compras por lista","Envíanos tu lista para confirmar existencias y preparar la compra."]
    ],
    etiqueta: "Colmado",
    empresa: "Mercado La Esquina",
    paleta: "bosque",
    alias: ["minimarket","bodega","minimercado","abarrotes"],
    foto: "14-colmado"
  },
  "iluminacion": {
    nombre: "Iluminación",
    catalogo: true,
    encabezado: "Líneas de productos",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos que buscas, las cantidades y el lugar de entrega.",
    titular: "Elige la luz de tu espacio.",
    intro: "te ayudamos a elegir luminarias según el ambiente, el tipo de instalación y el acabado que buscas.",
    cotizar: "Cotizar luminarias",
    servicios: [
      ["Lámparas colgantes","Explora piezas para mesas, barras y áreas de recepción."],
      ["Apliques y focos","Consulta opciones de pared y techo para cada ambiente."],
      ["Iluminación comercial","Arma una cotización por cantidades para tu negocio."]
    ],
    etiqueta: "Iluminación",
    empresa: "Luz de Patio",
    paleta: "grafito",
    alias: ["lámparas","luminarias","bombillas","focos"],
    foto: "15-iluminacion"
  },
  "arquitectura": {
    nombre: "Arquitectura y diseño",
    titular: "Un espacio a tu medida.",
    intro: "diseñamos tu vivienda o local y preparamos los planos para que puedas llevar el proyecto a obra.",
    cotizar: "Cotizar mi proyecto",
    encabezado: "Diseño y planos para tu proyecto",
    invitacion: "Hablemos de tu espacio.",
    solicitud: "Cuéntanos qué espacio quieres transformar y qué te gustaría hacer en él.",
    servicios: [
      ["Diseño arquitectónico","Partimos de cómo quieres usar el espacio y te presentamos una propuesta de distribución y diseño."],
      ["Diseño de interiores","Combinamos materiales, iluminación y mobiliario para que el espacio funcione en tu día a día."],
      ["Planos de obra","Preparamos los planos y detalles que necesita el equipo encargado de la obra."]
    ],
    etiqueta: "Arquitectura y diseño",
    empresa: "Estudio Patio",
    paleta: "arcilla",
    alias: ["arquitecto","arquitectónica","arquitectura","diseño de interiores","planos"]
  },
  "profesionales": {
    nombre: "Servicios profesionales",
    titular: "Da el próximo paso en tu negocio.",
    cotizar: "Consultar mi caso",
    encabezado: "Cómo podemos ayudarte",
    invitacion: "Cuéntanos qué quieres resolver.",
    solicitud: "Describe la decisión o el proceso que necesitas revisar. Así podremos proponerte un alcance de trabajo.",
    intro: "te ayudamos a ordenar tus prioridades y a convertir una necesidad de tu negocio en un plan de trabajo.",
    servicios: [
      ["Consultoría empresarial","Revisamos contigo la situación del negocio para identificar prioridades y definir los siguientes pasos."],
      ["Mejora de procesos","Analizamos cómo trabaja tu equipo y proponemos cambios concretos en las tareas que más tiempo consumen."],
      ["Acompañamiento","Damos seguimiento a las acciones acordadas y ajustamos el plan a medida que avanzas."]
    ],
    etiqueta: "Servicios profesionales",
    empresa: "Consultores Mirador",
    paleta: "marino",
    alias: ["consultores","consultoría","asesoría","servicios empresariales"]
  },
  "clinica": {
    nombre: "Clínica médica",
    titular: "Agenda tu consulta médica.",
    citas: true,
    cotizar: "Solicitar una cita",
    encabezado: "Consultas y citas",
    invitacion: "Hablemos de tu próxima cita.",
    solicitud: "Indica la consulta que te interesa y el horario que prefieres. Recepción te contactará para confirmar la disponibilidad.",
    intro: "coordinamos tu cita de medicina general, de especialidad o de seguimiento con nuestro equipo de recepción.",
    servicios: [
      ["Medicina general","Solicita una cita para una evaluación en consulta."],
      ["Consultas especializadas","Consulta las especialidades disponibles y solicita el horario que prefieras."],
      ["Citas de seguimiento","Coordina tu próxima visita con el equipo que te atendió."]
    ],
    etiqueta: "Clínica médica",
    empresa: "Clínica de la Rivera",
    paleta: "petroleo",
    alias: ["médicos","centro de salud","clínica médica","medicina","salud"]
  },
  "inmobiliaria": {
    nombre: "Servicios inmobiliarios",
    propiedades: true,
    etiqueta: "Servicios inmobiliarios",
    empresa: "Inmobiliaria Mirador",
    paleta: "petroleo",
    alias: ["inmuebles","inmobiliario","bienes raíces","bienes raices","apartamentos","casas","propiedades","alquiler","renta","terrenos","agente inmobiliario"],
    foto: "inmobiliaria",
    titular: "Encuentra un lugar para vivir o invertir.",
    intro: "te acompañamos en la búsqueda, la visita y la negociación de tu próxima propiedad.",
    cotizar: "Consultar una propiedad",
    encabezado: "Propiedades disponibles",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Cuéntanos en qué zona buscas, tu presupuesto y qué tipo de inmueble te interesa.",
    servicios: [
      ["En venta","Conoce las viviendas disponibles para comprar."],
      ["En alquiler","Conoce las viviendas disponibles para alquilar."]
    ]
  },
  "electronica": {
    nombre: "Venta de equipos electrónicos",
    etiqueta: "Venta de equipos electrónicos",
    empresa: "Electrónica Duarte",
    paleta: "grafito",
    alias: ["electrónica","electrónicos","equipo electrónico","venta de equipo electronico","televisores","audio","bocinas","pantallas","monitores","tecnología","aparatos","celulares"],
    foto: "electronica",
    titular: "Equipa tu casa o tu negocio.",
    intro: "te ayudamos a elegir equipos de sonido, pantallas y accesorios según el espacio y el uso que les darás.",
    cotizar: "Consultar un equipo",
    encabezado: "Equipos y accesorios",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Dinos qué equipo te interesa y dónde lo vas a usar.",
    servicios: [
      ["Televisores y pantallas","Compara tamaños y conexiones para tu sala o tu negocio."],
      ["Audio y bocinas","Consulta equipos para escuchar música o sonorizar un local."],
      ["Accesorios y conectividad","Encuentra cables, adaptadores y soportes compatibles con tu equipo."]
    ],
    catalogo: true
  },
  "agrimensura": {
    nombre: "Agrimensura y topografía",
    etiqueta: "Agrimensura y topografía",
    empresa: "Agrimensura Higuamo",
    paleta: "bosque",
    alias: ["agrimensor","mensura","topografia","topógrafo","deslinde","levantamiento","levantamientos","terrenos","parcelas","medida de terrenos"],
    foto: "agrimensura",
    titular: "Conoce las medidas de tu terreno.",
    intro: "medimos parcelas y preparamos los planos que necesitas para proyectar una obra o revisar sus linderos.",
    cotizar: "Consultar mi terreno",
    encabezado: "Mediciones y planos",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Indica dónde está el terreno y qué necesitas medir o verificar.",
    servicios: [
      ["Levantamiento topográfico","Medimos el relieve y los elementos del terreno para preparar el plano."],
      ["Mensura de parcelas","Consulta los trabajos de campo que necesita tu parcela."],
      ["Replanteo de obra","Trasladamos al terreno los puntos y niveles de tus planos."]
    ]
  },
  "supermercado": {
    nombre: "Supermercado",
    etiqueta: "Supermercado",
    empresa: "Supermercado El Portal",
    paleta: "bosque",
    alias: ["supermercados","mercado","víveres","abarrotes","compra","alimentos","vegetales","supermercado","comestibles"],
    foto: "supermercado",
    titular: "Tu compra, de la despensa a la mesa.",
    intro: "reunimos productos frescos, alimentos y artículos del hogar para que prepares tu compra en un solo lugar.",
    cotizar: "Consultar mi compra",
    encabezado: "Departamentos del supermercado",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Comparte los artículos y las cantidades que necesitas.",
    servicios: [
      ["Frutas y vegetales","Consulta qué hay fresco y arma tu pedido por unidad o por peso."],
      ["Despensa","Encuentra arroz, aceites, granos y otros básicos para tu cocina."],
      ["Artículos del hogar","Incluye productos de limpieza y uso diario en tu lista."]
    ],
    catalogo: true
  },
  "materiales": {
    nombre: "Venta de materiales de construcción",
    etiqueta: "Venta de materiales de construcción",
    empresa: "Materiales La Base",
    paleta: "arcilla",
    alias: ["insumos de construcción","venta de insumos de construcción","materiales de obra","cemento","blocks","bloques","varilla","arena","grava","tubos","pisos","ventanas","ferretería"],
    foto: "materiales",
    titular: "Prepara el pedido de tu obra.",
    intro: "despachamos materiales de obra gris y terminación según las medidas y cantidades de tu proyecto.",
    cotizar: "Cotizar materiales",
    encabezado: "Materiales para tu obra",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Envíanos tu lista de materiales y el lugar de entrega.",
    servicios: [
      ["Cemento y bloques","Cotiza por funda, unidad o volumen según la etapa de la obra."],
      ["Varillas y agregados","Indica diámetros y cantidades de acero, arena o grava."],
      ["Materiales de terminación","Consulta pisos, revestimientos y ventanas para completar tu pedido."]
    ],
    catalogo: true
  },
  "terminaciones": {
    nombre: "Pisos, ventanas y terminaciones",
    etiqueta: "Pisos, ventanas y terminaciones",
    empresa: "Acabados del Prado",
    paleta: "arcilla",
    alias: ["pisos","ventanas","porcelanato","cerámica","aluminio","cristales","revestimientos","acabados","puertas","terminación","materiales de construcción"],
    foto: "terminaciones",
    titular: "Elige los acabados de tu espacio.",
    intro: "te mostramos opciones de pisos, revestimientos y ventanas a partir de tus medidas y del acabado que buscas.",
    cotizar: "Cotizar mis acabados",
    encabezado: "Acabados para interiores y exteriores",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Compártenos las medidas del área o del hueco que quieres cubrir.",
    servicios: [
      ["Pisos y porcelanatos","Compara formatos, tonos y texturas según el uso del área."],
      ["Ventanas de aluminio y vidrio","Cotiza perfiles y tipos de apertura a partir de tus medidas."],
      ["Revestimientos","Consulta opciones para paredes, cocinas y baños."]
    ],
    catalogo: true
  },
  "viajes": {
    nombre: "Agencia de viajes",
    etiqueta: "Agencia de viajes",
    empresa: "Viajes Cayo Norte",
    paleta: "petroleo",
    alias: ["agencias de viaje","turismo","tours","excursiones","pasajes","boletos","vuelos","vacaciones","paquetes turísticos"],
    foto: "viajes",
    titular: "Empieza a planear tu próximo viaje.",
    intro: "organizamos vuelos, estadías y excursiones según tu destino, tus fechas y tu presupuesto.",
    cotizar: "Cotizar mi viaje",
    encabezado: "Opciones para tu viaje",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Dinos el destino, las fechas y cuántas personas viajan.",
    servicios: [
      ["Boletos aéreos","Consulta rutas y horarios de vuelo para tu fecha."],
      ["Paquetes de vacaciones","Combina el traslado y el alojamiento en una propuesta."],
      ["Excursiones","Descubre paseos y actividades para tu grupo."]
    ]
  },
  "farmacia": {
    nombre: "Farmacia",
    etiqueta: "Farmacia",
    empresa: "Farmacia Magnolia",
    paleta: "bosque",
    alias: ["farmacias","botica","medicamentos","medicinas","productos farmacéuticos","cuidado personal"],
    foto: "farmacia",
    titular: "Consulta tu producto antes de pasar.",
    intro: "te ayudamos a consultar la disponibilidad de medicamentos, productos de cuidado personal y artículos de botiquín.",
    cotizar: "Consultar disponibilidad",
    encabezado: "Productos de farmacia",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Escríbenos el nombre y la presentación del producto que buscas.",
    servicios: [
      ["Medicamentos","Consulta disponibilidad indicando el nombre y la presentación."],
      ["Cuidado personal","Encuentra productos de higiene y cuidado diario."],
      ["Artículos de botiquín","Pregunta por gasas, vendas y otros insumos de uso frecuente."]
    ],
    catalogo: true
  },
  "celulares": {
    nombre: "Venta de celulares y accesorios",
    etiqueta: "Venta de celulares y accesorios",
    empresa: "Móvil del Caribe",
    paleta: "grafito",
    alias: ["teléfonos móviles","teléfonos","celular","celulares","smartphones","móviles","telefonía","accesorios de celular","equipos electrónicos"],
    foto: "celulares",
    titular: "Encuentra tu próximo celular.",
    intro: "te ayudamos a comparar teléfonos y a elegir los accesorios compatibles con tu modelo.",
    cotizar: "Consultar un celular",
    encabezado: "Celulares y accesorios",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Indica qué modelo buscas o qué uso le darás a tu teléfono.",
    servicios: [
      ["Teléfonos inteligentes","Compara modelos por capacidad, tamaño y funciones."],
      ["Cargadores y cables","Elige un accesorio compatible con tu equipo."],
      ["Protección para tu móvil","Consulta estuches y protectores según tu modelo."]
    ],
    catalogo: true
  },
  "limpieza": {
    nombre: "Servicios de limpieza",
    etiqueta: "Servicios de limpieza",
    empresa: "Limpieza Brisa Clara",
    paleta: "petroleo",
    alias: ["servicio de limpieza","aseo","conserjería","limpieza comercial","limpieza profunda","limpieza de oficinas","higienización"],
    foto: "limpieza",
    titular: "Un espacio limpio, listo para trabajar.",
    intro: "organizamos la limpieza de oficinas, locales y espacios recién remodelados según el tamaño y el uso de cada área.",
    cotizar: "Cotizar la limpieza",
    encabezado: "Limpieza para tu espacio",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Cuéntanos el tipo de espacio, su tamaño y la frecuencia que necesitas.",
    servicios: [
      ["Limpieza de oficinas","Coordina visitas periódicas para áreas de trabajo y zonas comunes."],
      ["Limpieza profunda","Solicita una intervención puntual para las áreas que más lo necesitan."],
      ["Limpieza después de obra","Prepara tu local para su entrega o apertura."]
    ]
  },
  "transporte": {
    nombre: "Servicios de transporte",
    etiqueta: "Servicios de transporte",
    empresa: "Transporte Ruta Central",
    paleta: "marino",
    alias: ["servicio de transporte","transportista","transporte de carga","transporte de pasajeros","traslados","fletes","camión","camionetas","autobús","mudanzas","vehículos"],
    foto: "transporte",
    titular: "Lleva tu carga o tu grupo a destino.",
    intro: "coordinamos viajes de pasajeros y traslados de mercancías a partir de tu ruta y tu horario.",
    cotizar: "Cotizar un traslado",
    encabezado: "Opciones de transporte",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Indica el origen, el destino y la cantidad de pasajeros o el tipo de carga.",
    servicios: [
      ["Transporte de carga","Cotiza un viaje según el volumen y el punto de entrega."],
      ["Traslado de pasajeros","Organiza el recorrido de tu personal o grupo."],
      ["Rutas programadas","Define horarios de recogida y entrega para viajes recurrentes."]
    ]
  },
  "hoteles": {
    nombre: "Hoteles y alojamiento",
    etiqueta: "Hoteles y alojamiento",
    empresa: "Hotel Patio de Coral",
    paleta: "petroleo",
    alias: ["hotel","hoteles","alojamiento","hospedaje","hostal","habitación","habitaciones","posada","apartahotel","estadías","estancia"],
    foto: "hoteles",
    titular: "Encuentra tu próxima estadía.",
    intro: "recibimos viajeros y grupos en habitaciones que puedes consultar según las fechas de tu visita.",
    cotizar: "Consultar fechas",
    encabezado: "Opciones de alojamiento",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Dinos las fechas de entrada y salida y cuántas personas se hospedarán.",
    servicios: [
      ["Habitaciones","Consulta las categorías y la disponibilidad para tus fechas."],
      ["Estadías por trabajo","Pregunta por opciones para viajes de negocios o visitas prolongadas."],
      ["Alojamiento de grupos","Coordina varias habitaciones para tu familia o equipo."]
    ]
  },
  "industrial": {
    nombre: "Equipos y maquinaria industrial",
    etiqueta: "Equipos y maquinaria industrial",
    empresa: "Equipos Industriales Ozama",
    paleta: "grafito",
    alias: ["equipo industrial","equipos industriales","maquinaria industrial","motores","compresores","bombas","equipos de planta","máquinas de fábrica"],
    foto: "industrial",
    titular: "Equipa tu planta para seguir produciendo.",
    intro: "suministramos equipos para aire comprimido, bombeo y movimiento de maquinaria en tu planta.",
    cotizar: "Cotizar un equipo",
    encabezado: "Equipos para tu operación",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Indica el uso, la capacidad y las condiciones de trabajo del equipo.",
    servicios: [
      ["Compresores","Consulta equipos según la presión y el caudal que necesitas."],
      ["Bombas industriales","Cotiza opciones para el fluido y la capacidad de tu instalación."],
      ["Motores eléctricos","Indica potencia, voltaje y tipo de montaje para revisar opciones."]
    ],
    catalogo: true
  },
  "maquinaria": {
    nombre: "Maquinaria de construcción y tractores",
    etiqueta: "Maquinaria de construcción y tractores",
    empresa: "Maquinarias Yuna",
    paleta: "grafito",
    alias: ["maquinaria pesada","equipos pesados","tractor","tractores","excavadora","retroexcavadora","pala","cargador","alquiler de maquinaria","equipo de construcción","agrícola"],
    foto: "maquinaria",
    titular: "El equipo adecuado para mover tierra.",
    intro: "te orientamos en la selección de maquinaria para excavación, carga y preparación de terrenos.",
    cotizar: "Consultar maquinaria",
    encabezado: "Maquinaria para el terreno",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Cuéntanos qué trabajo harás, dónde y durante cuánto tiempo.",
    servicios: [
      ["Excavadoras","Consulta tamaño y alcance según la profundidad del trabajo."],
      ["Palas cargadoras","Elige capacidad de carga y tipo de terreno."],
      ["Tractores","Cotiza equipos para preparación de terreno y labores agrícolas."]
    ],
    catalogo: true
  },
  "manufactura": {
    nombre: "Industria manufacturera",
    etiqueta: "Industria manufacturera",
    empresa: "Manufacturas del Este",
    paleta: "marino",
    alias: ["fábrica","industria","fabricación","manufactura","producción","línea de producción","ensamble","maquila","manufacturera"],
    foto: "manufactura",
    titular: "Lleva tu producto a producción.",
    intro: "organizamos la fabricación, el ensamble y el empaque de piezas por lote según tus especificaciones.",
    cotizar: "Cotizar mi producción",
    encabezado: "Servicios de manufactura",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Comparte las especificaciones, el tamaño del lote y la fecha prevista.",
    servicios: [
      ["Fabricación por lotes","Revisa el alcance y los volúmenes de tu pedido."],
      ["Ensamble de componentes","Define con el equipo las piezas y el proceso de armado."],
      ["Empaque de producto","Consulta formatos de empaque para la presentación final."]
    ]
  },
  "metalurgia": {
    nombre: "Metalurgia y fabricación de metales",
    etiqueta: "Metalurgia y fabricación de metales",
    empresa: "Metales del Norte",
    paleta: "grafito",
    alias: ["metales","metalúrgica","industria del metal","metalmecánica","acero","estructuras metálicas","fabricación de metal","soldadura","herrería","talleres de metal"],
    foto: "metalurgia",
    titular: "Dale forma al metal de tu proyecto.",
    intro: "cortamos, conformamos y soldamos piezas metálicas a partir de planos o medidas.",
    cotizar: "Cotizar un trabajo en metal",
    encabezado: "Fabricación en metal",
    invitacion: "Hablemos de tu solicitud.",
    solicitud: "Indica el material, las medidas y el número de piezas.",
    servicios: [
      ["Corte y doblado","Preparamos láminas y perfiles según las medidas de tu plano."],
      ["Soldadura y ensamble","Consulta uniones y armado para tus piezas metálicas."],
      ["Estructuras metálicas","Cotiza marcos, soportes y conjuntos de acero a medida."]
    ]
  },
  "cementera": {
    nombre: "Cementera y fábrica de bloques",
    etiqueta: "Cementera y fábrica de bloques",
    empresa: "Cementos del Río",
    paleta: "arcilla",
    alias: ["cemento","cementera","bloques","block","blocks","bloquera","fábrica de blocks","blockera","concretera","hormigón","concreto","prefabricados"],
    foto: "cementera",
    titular: "Cemento y bloques para abastecer tu obra.",
    intro: "fabricamos bloques y abastecemos proyectos de construcción con cemento y productos de concreto.",
    cotizar: "Cotizar un despacho",
    encabezado: "Cemento y prefabricados",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Indica el producto, la cantidad y el lugar de descarga.",
    servicios: [
      ["Cemento","Cotiza el suministro según la cantidad y el destino."],
      ["Bloques de concreto","Consulta medidas y cantidades para tus muros."],
      ["Prefabricados","Pregunta por formatos de concreto para tu proyecto."]
    ],
    catalogo: true
  },
  "finca": {
    nombre: "Finca y producción agropecuaria",
    etiqueta: "Finca y producción agropecuaria",
    empresa: "Finca Los Almendros",
    paleta: "bosque",
    alias: ["fincas","agricultura","agrícola","agropecuaria","parcelas","cultivos","plátanos","cosecha","productos del campo","ganadería","tractores"],
    foto: "finca",
    titular: "Del campo a tu próximo pedido.",
    intro: "cultivamos y preparamos productos del campo según la temporada y el volumen que necesitas.",
    cotizar: "Consultar la cosecha",
    encabezado: "Producción de la finca",
    invitacion: "Cuéntanos qué necesitas.",
    solicitud: "Cuéntanos qué cultivo buscas, la cantidad y la fecha de entrega.",
    servicios: [
      ["Cultivos de temporada","Consulta los productos en cosecha y su disponibilidad."],
      ["Pedidos por volumen","Coordina cantidades y presentación para tu negocio."],
      ["Despacho de la finca","Acuerda una recogida o consulta opciones de entrega."]
    ],
    catalogo: true
  },
  "veterinaria": {
    nombre: "Clínica veterinaria",
    etiqueta: "Clínica veterinaria",
    empresa: "Veterinaria Buen Amigo",
    paleta: "bosque",
    alias: ["veterinario","veterinaria","veterinarios","mascotas","animales","perros","gatos","clínica animal","vacunación de mascotas"],
    foto: "veterinaria",
    titular: "Agenda la próxima visita de tu mascota.",
    intro: "atendemos perros y gatos en consulta y damos seguimiento a sus cuidados preventivos.",
    cotizar: "Solicitar una cita",
    encabezado: "Atención para tu mascota",
    invitacion: "Coordina tu próxima visita.",
    solicitud: "Cuéntanos qué mascota tienes, el motivo de la visita y cuándo puedes venir.",
    servicios: [
      ["Consulta veterinaria","Coordina una evaluación para tu perro o gato."],
      ["Prevención y vacunas","Consulta qué cuidados preventivos corresponden a tu mascota y coordina una revisión."],
      ["Controles de seguimiento","Agenda la próxima revisión indicada por el equipo veterinario."]
    ],
    citas: true
  },
  "otra": {
    nombre: "Tu actividad",
    titular: "",
    cotizar: "Solicitar una cotización",
    encabezado: "Qué puedes contratar",
    invitacion: "Cuéntanos lo que necesitas.",
    solicitud: "Elige el servicio que te interesa y dinos qué necesitas para que podamos prepararte una cotización.",
    intro: "atendemos tus consultas y preparamos una propuesta según el trabajo que necesitas.",
    servicios: [
      ["Atención personalizada","Cuéntanos qué buscas para orientarte sobre las opciones disponibles."],
      ["Cotizaciones","Envíanos los detalles de tu solicitud para revisar el alcance y preparar un precio."],
      ["Seguimiento de solicitudes","Puedes contactarnos para conocer el estado de tu solicitud y los siguientes pasos."]
    ]
  }
};

export const fotos = {
  "01-almacen": {
    nombre: "Almacén de distribución",
    alt: "Un encargado con casco revisa un palé de cajas entre dos filas de estanterías.",
    src: "./imagenes/01-almacen.avif"
  },
  "02-tienda-surtida": {
    nombre: "Tienda de variedades",
    alt: "Interior despejado con mostrador de madera, menaje, papelería y pequeños electrodomésticos.",
    src: "./imagenes/02-tienda-surtida.avif"
  },
  "03-equipos-electronicos": {
    nombre: "Equipos electrónicos",
    alt: "Un router, un switch, cables de red y un portátil cerrado en una mesa.",
    src: "./imagenes/03-equipos-electronicos.avif"
  },
  "04-ferreteria": {
    nombre: "Ferretería",
    alt: "Un pasillo de ferretería con herramientas ordenadas en paneles y anaqueles.",
    src: "./imagenes/04-ferreteria.avif"
  },
  "05-insumos-medicos": {
    nombre: "Insumos médicos",
    alt: "Gasas, vendas, mascarillas y cajas de insumos dispuestas en estanterías.",
    src: "./imagenes/05-insumos-medicos.avif"
  },
  "06-papeleria": {
    nombre: "Papelería de oficina",
    alt: "Carpetas de colores, cuadernos y útiles de escritorio sobre el mostrador.",
    src: "./imagenes/06-papeleria.avif"
  },
  "07-textiles": {
    nombre: "Telas y textiles",
    alt: "Rollos de tela azul y cruda, muestrarios y cinta métrica de confección.",
    src: "./imagenes/07-textiles.avif"
  },
  "08-muebles": {
    nombre: "Muebles e interiores",
    alt: "Una sala de exposición con comedor de madera y sillones tapizados.",
    src: "./imagenes/08-muebles.avif"
  },
  "09-vivero": {
    nombre: "Vivero y jardinería",
    alt: "Una persona riega plantas en macetas bajo la malla de sombra de un vivero.",
    src: "./imagenes/09-vivero.avif"
  },
  "10-repuestos": {
    nombre: "Repuestos automotrices",
    alt: "Discos y pastillas de freno, correa y filtro sobre el mostrador de una repuestera.",
    src: "./imagenes/10-repuestos.avif"
  },
  "11-panaderia": {
    nombre: "Panadería y repostería",
    alt: "Bandejas de pan dorado y bizcocho junto a una vitrina de panadería.",
    src: "./imagenes/11-panaderia.avif"
  },
  "12-empaques": {
    nombre: "Empaques y envíos",
    alt: "Cajas de distintos tamaños, sobres, cinta y papel para preparar envíos.",
    src: "./imagenes/12-empaques.avif"
  },
  "13-carpinteria": {
    nombre: "Carpintería a medida",
    alt: "Un cajón de madera en proceso, un cepillo manual y virutas sobre el banco.",
    src: "./imagenes/13-carpinteria.avif"
  },
  "14-colmado": {
    nombre: "Alimentos y abarrotes",
    alt: "Plátanos, aguacates y cítricos junto a las estanterías de productos secos de un colmado.",
    src: "./imagenes/14-colmado.avif"
  },
  "15-iluminacion": {
    nombre: "Iluminación comercial",
    alt: "Lámparas colgantes y apliques encendidos en una sala de exposición.",
    src: "./imagenes/15-iluminacion.avif"
  },
  "16-ingenieria-civil": {
    nombre: "Ingeniería civil en obra",
    alt: "Una ingeniera y su compañero revisan un plano. Detrás, tres obreros trabajan con una carretilla, bloques y madera.",
    src: "./imagenes/16-ingenieria-civil.avif"
  },
  "inmobiliaria": {
    nombre: "Servicios inmobiliarios",
    alt: "Edificios de apartamentos con balcones frente a un patio arbolado.",
    src: "./imagenes/inmobiliaria.avif"
  },
  "electronica": {
    nombre: "Venta de equipos electrónicos",
    alt: "Exhibición de pantallas y equipos de sonido en una tienda de electrónica.",
    src: "./imagenes/electronica.avif"
  },
  "agrimensura": {
    nombre: "Agrimensura y topografía",
    alt: "Personal de agrimensura trabaja con una estación total en una parcela.",
    src: "./imagenes/agrimensura.avif"
  },
  "supermercado": {
    nombre: "Supermercado",
    alt: "Frutas, plátanos y vegetales junto a los pasillos de un supermercado.",
    src: "./imagenes/supermercado.avif"
  },
  "materiales": {
    nombre: "Venta de materiales de construcción",
    alt: "Patio de materiales con bloques, tubos y madera de construcción.",
    src: "./imagenes/materiales.avif"
  },
  "terminaciones": {
    nombre: "Pisos, ventanas y terminaciones",
    alt: "Muestrario de pisos y porcelanatos junto a perfiles de ventanas.",
    src: "./imagenes/terminaciones.avif"
  },
  "viajes": {
    nombre: "Agencia de viajes",
    alt: "Catamarán frente a una costa dominicana de palmas y aguas turquesas.",
    src: "./imagenes/viajes.avif"
  },
  "farmacia": {
    nombre: "Farmacia",
    alt: "Mostrador de una farmacia con estanterías de productos al fondo.",
    src: "./imagenes/farmacia.avif"
  },
  "celulares": {
    nombre: "Venta de celulares y accesorios",
    alt: "Teléfonos inteligentes y accesorios exhibidos en una tienda de celulares.",
    src: "./imagenes/celulares.avif"
  },
  "limpieza": {
    nombre: "Servicios de limpieza",
    alt: "Personal de limpieza utiliza una máquina de pisos en un vestíbulo.",
    src: "./imagenes/limpieza.avif"
  },
  "transporte": {
    nombre: "Servicios de transporte",
    alt: "Camión de carga y minibús de pasajeros en un patio de transporte.",
    src: "./imagenes/transporte.avif"
  },
  "hoteles": {
    nombre: "Hoteles y alojamiento",
    alt: "Terraza y patio de un hotel caribeño con piscina y palmas.",
    src: "./imagenes/hoteles.avif"
  },
  "industrial": {
    nombre: "Equipos y maquinaria industrial",
    alt: "Bombas, motores y compresores en un almacén de equipos industriales.",
    src: "./imagenes/industrial.avif"
  },
  "maquinaria": {
    nombre: "Maquinaria de construcción y tractores",
    alt: "Excavadora y pala cargadora en un patio de maquinaria pesada.",
    src: "./imagenes/maquinaria.avif"
  },
  "manufactura": {
    nombre: "Industria manufacturera",
    alt: "Línea de producción con cajas y personal de planta.",
    src: "./imagenes/manufactura.avif"
  },
  "metalurgia": {
    nombre: "Metalurgia y fabricación de metales",
    alt: "Trabajo de soldadura en un taller con perfiles de acero.",
    src: "./imagenes/metalurgia.avif"
  },
  "cementera": {
    nombre: "Cementera y fábrica de bloques",
    alt: "Bloques de concreto en un patio de fabricación con silos de cemento.",
    src: "./imagenes/cementera.avif"
  },
  "finca": {
    nombre: "Finca y producción agropecuaria",
    alt: "Cultivo de plátanos en una finca dominicana con colinas al fondo.",
    src: "./imagenes/finca.avif"
  },
  "veterinaria": {
    nombre: "Clínica veterinaria",
    alt: "Profesional de veterinaria examina a un perro en una mesa de consulta.",
    src: "./imagenes/veterinaria.avif"
  }
};

export const consultasDeCompra = [
  [
    "Disponibilidad de un producto",
    "Indica el artículo o la referencia que buscas para consultar las opciones disponibles."
  ],
  [
    "Pedido con varios productos",
    "Reúne los artículos y las cantidades que necesitas en una misma solicitud."
  ],
  [
    "Compras por volumen",
    "Indica cuántas unidades necesitas y dónde quieres recibirlas para pedir una cotización."
  ]
];

export const textosDeOferta = {
  "pedidos": {
    nombre: "Pedidos",
    enlace: "Ver las opciones de compra",
    pregunta: "¿Qué necesitas consultar?",
    interes: "Tipo de pedido",
    introduccion: "Elige el tipo de pedido y envíanos tu lista para consultar precios y disponibilidad."
  },
  "catalogo": {
    nombre: "Catálogo",
    enlace: "Ver el catálogo",
    pregunta: "¿Qué productos buscas?",
    interes: "Línea de productos",
    introduccion: "Explora las líneas de productos y pide precios para las cantidades que necesitas."
  },
  "citas": {
    nombre: "Servicios",
    enlace: "Ver los servicios",
    pregunta: "¿Cuál es el motivo de tu visita?",
    interes: "Motivo de la visita",
    introduccion: "Elige el motivo de tu visita para ver los detalles y solicitar una cita."
  },
  "servicios": {
    nombre: "Servicios",
    titulo: "Catálogo de servicios",
    enlace: "Ver los servicios",
    pregunta: "¿Qué servicio te interesa?",
    interes: "Servicio de interés",
    introduccion: "Explora los servicios y solicita una propuesta para lo que necesitas."
  },
  "propiedades": {
    nombre: "Propiedades",
    titulo: "Propiedades disponibles",
    enlace: "Ver propiedades disponibles",
    pregunta: "¿Qué propiedad te interesa?",
    interes: "Propiedad de interés",
    introduccion: "Explora las casas en venta y alquiler. Estas dos fichas son ejemplos de publicación."
  }
};
