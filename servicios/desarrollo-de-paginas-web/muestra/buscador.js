export const normalizar = valor => valor.toLocaleLowerCase("es").normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
const relleno = new Set(["de", "del", "en", "el", "la", "los", "las", "y", "para", "con"]);
const orden = new Intl.Collator("es", {sensitivity:"base"});
export const mismoNombre = (a, b) => orden.compare(a, b) === 0;

function errorDeUnaLetra(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0;
  while (i < a.length && j < b.length && a[i] === b[j]) { i++; j++; }
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(j + 1)) return true;
    return a[i] === b[j + 1] && a[i + 1] === b[j] && a.slice(i + 2) === b.slice(j + 2);
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(j) : a.slice(i) === b.slice(j + 1);
}

function coincidencia(consulta, palabra) {
  if (consulta === palabra) return 14;
  if (palabra.startsWith(consulta)) return 10;
  if (consulta.length >= 4 && palabra.includes(consulta)) return 6;
  if (consulta.length >= 4 && errorDeUnaLetra(consulta, palabra)) return 4;
  return 0;
}

export function indexar(opciones) {
  return opciones.map(item => {
    const etiquetas = [item.label, ...(item.alias || [])].map(normalizar);
    return {...item, etiquetas, palabras:[...new Set(etiquetas.flatMap(e => e.split(" ")))]};
  });
}

export function sugerencias(opciones, texto) {
  const q = normalizar(texto);
  if (!q) return opciones;
  const partes = q.split(" ").filter(p => !relleno.has(p));
  if (!partes.length) partes.push(q);
  const resultados = [];
  for (const opcion of opciones) {
    const puntos = partes.map(p => Math.max(...opcion.palabras.map(s => coincidencia(p,s))));
    if (puntos.includes(0)) continue;
    const [nombre, ...alias] = opcion.etiquetas;
    let prioridad = 0;
    if (nombre === q) prioridad = 95;
    else if (nombre.split(" ").includes(q)) prioridad = 85;
    else if (alias.includes(q)) prioridad = 75;
    else if (nombre.startsWith(q)) prioridad = 55;
    else if (nombre.split(" ").some(p => p.startsWith(q))) prioridad = 38;
    else if (alias.some(s => s.startsWith(q))) prioridad = 22;
    resultados.push({opcion, puntos:prioridad + puntos.reduce((a,b) => a+b,0)});
  }
  return resultados.sort((a,b) => b.puntos-a.puntos || orden.compare(a.opcion.label,b.opcion.label)).map(m => m.opcion);
}

export function crearBuscador(raiz, {opciones, alElegir, alEscribir}) {
  const entrada = raiz.querySelector("input");
  const boton = raiz.querySelector("button");
  const lista = raiz.querySelector('[role="listbox"]');
  const estado = raiz.querySelector('[role="status"]');
  let seleccion = {key:"", label:""};
  let filas = [];
  let activo = -1;
  let escribiendo = false;

  function cerrar() {
    lista.hidden = true;
    entrada.setAttribute("aria-expanded","false");
    entrada.removeAttribute("aria-activedescendant");
    activo = -1;
  }
  function fijar(valor) {
    seleccion = valor || {key:"",label:""};
    entrada.value = seleccion.label;
    entrada.setCustomValidity("");
    escribiendo = false;
    cerrar();
  }
  function resaltar(i, desplazar) {
    activo = i;
    Array.from(lista.children).forEach((li,indice) => li.setAttribute("aria-selected",String(i === indice)));
    const fila = lista.children[i];
    if (fila) {
      entrada.setAttribute("aria-activedescendant",fila.id);
      if (desplazar) {
        const abajo = fila.offsetTop + fila.offsetHeight;
        const margen = fila === lista.lastElementChild ? 0 : lista.lastElementChild.offsetHeight;
        if (fila.offsetTop < lista.scrollTop) lista.scrollTop = fila.offsetTop;
        else if (abajo > lista.scrollTop + lista.clientHeight - margen) lista.scrollTop = abajo - lista.clientHeight + margen;
      }
    } else entrada.removeAttribute("aria-activedescendant");
  }
  function abrir(filtrar = escribiendo) {
    const texto = filtrar ? entrada.value.trim() : "";
    const posibles = sugerencias(opciones(),texto);
    const visibles = texto ? posibles.slice(0,8) : posibles;
    const propia = texto ? {key:"otra",label:texto,titulo:"Usar «"+texto+"» como mi actividad"} :
      {key:"escribir",label:"",titulo:"Escribir otra actividad…"};
    filas = [...visibles, propia];
    const elementos = filas.map((item, i) => {
      const li = document.createElement("li");
      li.id = entrada.id + "-opcion-" + i;
      li.setAttribute("role","option");
      li.dataset.indice = String(i);
      li.textContent = item.titulo || item.label;
      if (item === propia) li.className = "pw-opcion-propia";
      return li;
    });
    lista.replaceChildren(...elementos);
    lista.scrollTop = 0;
    lista.hidden = false;
    entrada.setAttribute("aria-expanded","true");
    estado.textContent = texto ? (visibles.length === 1 ? "Una sugerencia." : visibles.length+" sugerencias.") + " También puedes usar tu propio texto." : "";
    resaltar(texto ? 0 : -1,false);
  }
  function elegir(item) {
    if (!item) return;
    if (item.key === "escribir") {
      entrada.focus({preventScroll:true});
      entrada.value = "";
      escribiendo = true;
      entrada.setCustomValidity("");
      cerrar();
      alEscribir?.("");
      estado.textContent = "Escribe el nombre de tu actividad.";
      return;
    }
    fijar(item);
    alElegir(item);
  }
  function confirmar() {
    if (!escribiendo) { cerrar(); return; }
    const texto = entrada.value.trim();
    if (!texto) {
      fijar(null);
      alElegir({key:"",label:""});
      return;
    }
    const q = normalizar(texto);
    const exacta = sugerencias(opciones(),texto).find(opcion => opcion.etiquetas.includes(q) || opcion.etiquetas[0].split(" ").includes(q));
    elegir(exacta || {key:"otra",label:texto});
  }
  entrada.addEventListener("focus",() => {
    if (entrada.value && !escribiendo) entrada.select();
    abrir();
  });
  entrada.addEventListener("click",()=>{if(lista.hidden) abrir();});
  entrada.addEventListener("input",()=>{
    escribiendo = true;
    entrada.setCustomValidity("");
    alEscribir?.(entrada.value);
    abrir(true);
  });
  entrada.addEventListener("blur",confirmar);
  entrada.addEventListener("keydown",e=>{
    if (e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (lista.hidden) abrir();
      const paso = e.key === "ArrowDown" ? 1 : -1;
      const nuevo = activo < 0 ? (paso === 1 ? 0 : filas.length-1) : (activo+paso+filas.length)%filas.length;
      resaltar(nuevo,true);
    } else if (e.key === "Enter" && (!lista.hidden || escribiendo)) {
      e.preventDefault();
      if (!lista.hidden && activo >= 0) elegir(filas[activo]);
      else confirmar();
    } else if (e.key === "Escape" && !lista.hidden) {
      e.preventDefault();
      fijar(seleccion);
      alEscribir?.(seleccion.label,seleccion.key);
    }
  });
  boton.addEventListener("mousedown",e=>e.preventDefault());
  boton.addEventListener("click",()=>{
    const estabaAbierta = !lista.hidden;
    entrada.focus({preventScroll:true});
    if (estabaAbierta) cerrar(); else abrir();
  });
  lista.addEventListener("mousedown",e=>e.preventDefault());
  lista.addEventListener("click",e=>{
    const li = e.target.closest('[role="option"]');
    if (li) elegir(filas[Number(li.dataset.indice)]);
  });
  return {fijar, confirmar, entrada};
}
