// Ejemplos de presentación. El catálogo y sus categorías se muestran en su propia sección.
const perfiles = {
  comercio: [
    "ayudamos a comercios y oficinas a organizar sus compras.",
    "Reunimos lo que tu equipo necesita en un solo pedido y revisamos contigo las cantidades antes de cotizar."
  ],
  construccion: [
    "trabajamos con quienes quieren construir o renovar un espacio.",
    "Partimos de tus planos y de las condiciones del lugar para definir el alcance de la obra y organizar cada etapa."
  ],
  logistica: [
    "cuidamos la mercancía de tu negocio desde que llega al almacén hasta que sale a reparto.",
    "Organizamos la recepción, la ubicación de cada producto y la preparación de los pedidos."
  ],
  tecnologia: [
    "ayudamos a pequeñas empresas a mantener sus equipos y redes en funcionamiento.",
    "Conocemos primero cómo trabaja tu equipo para recomendar una configuración y resolver las incidencias del día a día."
  ],
  odontologia: [
    "acompañamos a nuestros pacientes en el cuidado de su salud bucal.",
    "Empezamos por escuchar el motivo de tu visita. Durante la consulta te explicamos las opciones y los próximos pasos."
  ],
  insumos: [
    "abastecemos a consultorios y clínicas con los insumos que utilizan a diario.",
    "Revisamos contigo las presentaciones y las cantidades que necesita cada área para facilitar la reposición."
  ],
  ferreteria: [
    "atendemos a quienes trabajan en obra y a quienes hacen reparaciones en casa.",
    "Nos explicas qué estás haciendo y te ayudamos a elegir herramientas, comparar materiales y confirmar medidas."
  ],
  papeleria: [
    "preparamos los útiles que necesitan estudiantes, oficinas y centros educativos.",
    "Trabajamos con tu lista para comprobar formatos, cantidades y alternativas antes de armar el pedido."
  ],
  textiles: [
    "trabajamos con personas y talleres que confeccionan prendas o renuevan muebles.",
    "Te ayudamos a comparar tejidos, colores y anchos para calcular cuánta tela necesita tu proyecto."
  ],
  muebles: [
    "te ayudamos a amueblar espacios donde puedas vivir o trabajar a gusto.",
    "Partimos de las medidas del lugar y de cómo lo usas para elegir piezas que encajen en la distribución."
  ],
  vivero: [
    "ayudamos a crear espacios verdes en casas, patios y oficinas.",
    "Tomamos en cuenta la luz, el espacio y el tiempo que tienes para cuidar tus plantas antes de recomendar una variedad."
  ],
  repuestos: [
    "ayudamos a conductores y talleres a identificar el repuesto que necesitan.",
    "Comprobamos la referencia con la marca, el modelo y el año del vehículo antes de preparar la cotización."
  ],
  gastronomia: [
    "preparamos pasteles y postres para compartir en reuniones y celebraciones.",
    "Acordamos contigo los sabores, el tamaño y la presentación según la ocasión y el número de invitados."
  ],
  empaques: [
    "ayudamos a negocios a preparar sus productos para la entrega.",
    "Revisamos las medidas, el peso y la forma de transporte para elegir el empaque y la protección adecuados."
  ],
  carpinteria: [
    "diseñamos y fabricamos muebles de madera para hogares y comercios.",
    "Antes de cortar la primera pieza revisamos las medidas, el uso del espacio y los acabados que prefieres."
  ],
  colmado: [
    "atendemos las compras cotidianas de las familias de la zona.",
    "Preparamos tu lista de víveres y abarrotes y te consultamos si hace falta sustituir algún producto."
  ],
  iluminacion: [
    "ayudamos a elegir la luz adecuada para cada ambiente de tu casa o negocio.",
    "Nos fijamos en la distribución, la altura y las actividades que realizas en el espacio para comparar luminarias."
  ],
  arquitectura: [
    "diseñamos viviendas y locales pensando en cómo se usan cada día.",
    "Estudiamos el espacio y conversamos sobre tus prioridades antes de definir la distribución y preparar los planos."
  ],
  profesionales: [
    "trabajamos con empresas que quieren mejorar su forma de organizarse.",
    "Revisamos contigo los procesos, identificamos dónde se detiene el trabajo y acordamos qué cambiar primero."
  ],
  clinica: [
    "atendemos a personas y familias que necesitan una consulta médica o una cita de seguimiento.",
    "Nuestro equipo de recepción te orienta sobre las especialidades y coordina la fecha de tu visita."
  ],
  inmobiliaria: [
    "te ayudamos a encontrar tu próximo hogar.",
    "Comparamos opciones según tu zona y presupuesto, coordinamos las visitas y te acompañamos en la compra o el alquiler."
  ],
  electronica: [
    "ayudamos a equipar hogares y negocios con soluciones de audio y video.",
    "Antes de recomendar un equipo revisamos el tamaño del espacio y las conexiones que ya tienes."
  ],
  agrimensura: [
    "acompañamos a propietarios y constructores que necesitan conocer las medidas de un terreno.",
    "Organizamos el trabajo de campo y preparamos los planos según el propósito del levantamiento."
  ],
  supermercado: [
    "reunimos alimentos frescos y productos para las compras de cada semana.",
    "Ayudamos a las familias a organizar su lista y a comparar las presentaciones disponibles."
  ],
  materiales: [
    "suministramos materiales a constructores y familias que levantan o remodelan una vivienda.",
    "Organizamos la cotización por etapa de obra y revisamos contigo las cantidades y el lugar de entrega."
  ],
  terminaciones: [
    "ayudamos a propietarios y contratistas a elegir acabados para interiores y exteriores.",
    "Comparamos materiales, formatos y medidas según el uso de cada ambiente y el estilo que buscas."
  ],
  viajes: [
    "planificamos viajes para personas, familias y grupos.",
    "Nos cuentas qué te gustaría conocer y cuánto quieres gastar. A partir de ahí coordinamos vuelos, alojamiento y excursiones."
  ],
  farmacia: [
    "atendemos las consultas de la comunidad sobre productos de farmacia y cuidado personal.",
    "Nuestro equipo te ayuda a comprobar la presentación y la disponibilidad de lo que buscas antes de tu visita."
  ],
  celulares: [
    "te ayudamos a elegir un teléfono según lo que haces con él cada día.",
    "Comparamos modelos dentro de tu presupuesto y comprobamos qué accesorios son compatibles con tu equipo."
  ],
  limpieza: [
    "cuidamos oficinas, locales y espacios que acaban de renovarse.",
    "Revisamos contigo las áreas de mayor uso y organizamos las tareas y los horarios según la actividad del lugar."
  ],
  transporte: [
    "coordinamos el traslado de personas y mercancías.",
    "Planificamos el recorrido según el punto de salida, las paradas y la hora a la que necesitas llegar."
  ],
  hoteles: [
    "recibimos a personas que viajan por trabajo, en familia o en grupo.",
    "Te orientamos sobre las habitaciones disponibles según las fechas de tu estancia y el número de huéspedes."
  ],
  industrial: [
    "trabajamos con equipos de mantenimiento y producción industrial.",
    "Revisamos la aplicación y las especificaciones de la planta para identificar los equipos que necesita cada proceso."
  ],
  maquinaria: [
    "ayudamos a constructores y operadores a elegir maquinaria para sus proyectos.",
    "Tomamos en cuenta el terreno, el acceso al lugar y el volumen de trabajo para comparar los equipos disponibles."
  ],
  manufactura: [
    "fabricamos y ensamblamos productos por lotes para otras empresas.",
    "Revisamos las especificaciones de cada pieza y acordamos las cantidades, la presentación y el empaque."
  ],
  metalurgia: [
    "fabricamos piezas y estructuras metálicas para proyectos de construcción e industria.",
    "Trabajamos a partir de tus planos y medidas para definir los materiales, los cortes y el ensamble."
  ],
  cementera: [
    "suministramos cemento y productos de concreto para obras de distintos tamaños.",
    "Preparamos los pedidos según las medidas, el volumen y la etapa de construcción de cada proyecto."
  ],
  finca: [
    "cultivamos productos de temporada para familias y comercios.",
    "Organizamos la cosecha y el despacho desde la finca según la disponibilidad y las cantidades de cada pedido."
  ],
  veterinaria: [
    "acompañamos a las familias en el cuidado de sus perros y gatos.",
    "Escuchamos lo que has observado en casa y coordinamos la consulta y las visitas de seguimiento de tu mascota."
  ],
  otra: [
    "trabajamos contigo desde la primera consulta.",
    "Escuchamos qué necesitas, revisamos las opciones y preparamos una propuesta con los próximos pasos."
  ]
};

export function perfilDeEmpresa(actividad, datos) {
  const [presentacion, detalle] = perfiles[actividad] || perfiles.otra;
  return ["En " + datos.nombre + " " + presentacion, detalle];
}
