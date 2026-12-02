// ============================================================
// DIPLOMAS: un diploma A4 apaisado con 5 diseños (A–E). Los textos viven en un solo objeto
// (dip.textos), NO en el HTML de cada diseño: así se puede cambiar de diseño en el medio sin
// perder lo escrito. Cada diseño es una plantilla que solo dice DÓNDE va cada campo; al cambiar,
// se vuelve a armar la hoja y se rellenan los campos desde dip.textos. Ver README, decisión #11.
// ============================================================

// Texto de ejemplo: el nombre es un chiste (Messi) para que salte a la vista que hay que
// cambiarlo; el resto tiene el tono de un diploma real y la firma es la de la presidenta real.
// La fecha y el año NO van fijos: salen de la fecha de hoy, así el año que viene no queda
// "2026" escondido en la leyenda (ver también dipAniosViejos, que avisa antes de descargar).
function dipEjemplo() {
  const hoy = new Date();
  return {
    titulo: 'Diploma',
    motivo: 'de reconocimiento',
    otorga: 'otorgado a',
    nombre: 'Lionel Andrés Messi',
    cuerpo: 'por su participación activa y constante en la Federazione CAVA en representación de la Asociación Véneta de Mendoza, por su aporte a los proyectos de este año y con el deseo de que siga construyendo puentes entre el Véneto y la Argentina.',
    ciudadFecha: 'Buenos Aires, ' + hoy.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }),
    sede: 'Sede de la Federazione CAVA',
    firmaNombre: 'Silvana Alicia Brazzolotto',
    firmaCargo: 'Presidente del CAVA',
    // Segunda firma (opcional, ver dip.firmas): el nombre va vacío a propósito, así en
    // pantalla se ve "Nombre de quien firma" en gris y no se inventa a nadie.
    firma2Nombre: '',
    firma2Cargo: 'Secretario del CAVA',
    leyenda: 'Federazione CAVA · ' + hoy.getFullYear(),
  };
}

// Lo que se ve (gris, solo en pantalla) cuando un campo queda vacío
const DIP_PLACEHOLDERS = {
  titulo: 'Diploma', motivo: 'de…', otorga: 'otorgado a', nombre: 'Nombre y apellido',
  cuerpo: 'Motivo del reconocimiento', ciudadFecha: 'Ciudad, fecha', sede: 'Lugar',
  firmaNombre: 'Nombre de quien firma', firmaCargo: 'Cargo',
  firma2Nombre: 'Nombre de quien firma', firma2Cargo: 'Cargo', leyenda: 'Leyenda',
};

// Campos de una sola línea: Enter no hace nada (en el cuerpo sí, para cortar renglones)
const DIP_MULTILINEA = ['cuerpo'];

// ---------- Logo (desde los mismos vectores que el Mediakit, js/logo-vectores.js) ----------
const DIP_COLORES_LOGO = { leon: '#D56F3C', letras: '#196D4A', azul: '#09A3E0', rojo: '#EA2A30', texto: '#196D4A' };

function dipCajaDePath(d) {
  const n = d.match(/-?\d+(?:\.\d+)?/g).map(Number);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
  }
  return [x0, y0, x1, y1];
}

// SVG como data: URL en un <img> (y no un <svg> inline repetido 6 veces): html2canvas lo dibuja
// sin taintear el canvas, también bajo file:// (mismo motivo que el Mediakit, decisión #10).
// width/height grandes para que al rasterizar el PDF el logo no salga borroso.
function dipLogoURL(capas, caja, colorUnico) {
  const [x0, y0, x1, y1] = caja;
  const w = x1 - x0, h = y1 - y0;
  const paths = capas.map((c) => `<path fill="${colorUnico || DIP_COLORES_LOGO[c]}" d="${LOGO_CAVA_VECTORES[c]}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.round(w * 2)}" height="${Math.round(h * 2)}" fill-rule="evenodd">${paths}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const DIP_LOGO = dipLogoURL(['leon', 'letras', 'azul', 'rojo', 'texto'], LOGO_CAVA_VECTORES.cajaCompleto);
const DIP_LEON = dipLogoURL(['leon'], dipCajaDePath(LOGO_CAVA_VECTORES.leon), '#D5703C');

// ---------- Plantillas ----------
// dipC(campo, clase): bloque editable. dipS(campo): pedacito editable dentro de una línea.
// dipSep(a, b): el "·" entre dos campos de la misma línea (se oculta si alguno está vacío).
// (Todo con prefijo "dip": los scripts comparten el scope global y mediakit.js ya usa C, TIPOS…)
function dipC(campo, clase, ajustar) { return `<div class="${clase}" data-campo="${campo}"${ajustar ? ' data-ajustar' : ''}></div>`; }
function dipS(campo) { return `<span data-campo="${campo}"></span>`; }
function dipSep(a, b) { return `<span class="sep" data-sep="${a},${b}">&nbsp;·&nbsp;</span>`; }

// Las firmas van en un contenedor (.sigs) que es el que se posiciona en cada diseño: con una
// sola firma se ve igual que los originales; con dos, quedan una al lado de la otra. Sin firma
// (dip.firmas = 0) no se dibuja nada: hay instituciones que no quieren firmar el diploma.
function dipFirmas() {
  if (!dip.firmas) return '';
  const firma = (n, c) => `<div class="sig"><div class="sigspace"></div><div class="sigline"></div>${dipC(n, 'signame')}${dipC(c, 'sigrole')}</div>`;
  const dos = dip.firmas === 2;
  return `<div class="sigs${dos ? ' dos' : ''}">${firma('firmaNombre', 'firmaCargo')}${dos ? firma('firma2Nombre', 'firma2Cargo') : ''}</div>`;
}
const DIP_LUGAR = `<div class="place">${dipS('ciudadFecha')}${dipSep('ciudadFecha', 'sede')}${dipS('sede')}</div>`;
const DIP_TITULO_LINEA = (clase) => `<div class="${clase}" data-ajustar>${dipS('titulo')} ${dipS('motivo')}</div>`;

const DIP_DISENOS = {
  A: {
    nombre: 'Clásico', ayuda: 'Marco dorado',
    html: () => `
      <div class="frame1"></div><div class="frame2"></div><div class="frame3"></div>
      <div class="cd" style="left:36pt;top:36pt"></div>
      <div class="cd" style="right:36pt;top:36pt;transform:translate(50%,-50%) rotate(45deg)"></div>
      <div class="cd" style="left:36pt;bottom:36pt;transform:translate(-50%,50%) rotate(45deg)"></div>
      <div class="cd" style="right:36pt;bottom:36pt;transform:translate(50%,50%) rotate(45deg)"></div>
      <div class="center">
        <img class="logo" src="${DIP_LOGO}" alt="">
        ${DIP_TITULO_LINEA('title')}
        <div class="orn"><i></i><div class="diamond"></div><i></i></div>
        ${dipC('otorga', 'conf')}
        ${dipC('nombre', 'name', true)}
        ${dipC('cuerpo', 'body')}
        ${DIP_LUGAR}
        ${dipFirmas()}
      </div>`,
  },
  B: {
    nombre: 'Lateral', ayuda: 'Logo al costado',
    html: () => `
      <div class="panel"><img class="logo" src="${DIP_LOGO}" alt="">${dipC('leyenda', 'foot')}</div>
      <div class="bars"><i style="width:10pt;background:var(--d-green)"></i><i style="width:4pt;background:var(--d-blue)"></i><i style="width:4pt;background:var(--d-red)"></i></div>
      <div class="content">
        ${dipC('titulo', 'title', true)}
        ${dipC('motivo', 'sub', true)}
        <div class="rule"></div>
        ${dipC('otorga', 'conf')}
        ${dipC('nombre', 'name', true)}
        ${dipC('cuerpo', 'body')}
        ${DIP_LUGAR}
        ${dipFirmas()}
      </div>`,
  },
  C: {
    nombre: 'Bandas', ayuda: 'Franjas verdes y león',
    html: () => `
      <img class="lion" src="${DIP_LEON}" alt="">
      <div class="band" style="top:0;height:18pt"></div><div class="line" style="top:18pt;background:var(--d-blue)"></div><div class="line" style="top:21pt;background:var(--d-red)"></div>
      <div class="band" style="bottom:0;height:46pt"></div><div class="line" style="bottom:46pt;background:var(--d-blue)"></div><div class="line" style="bottom:49pt;background:var(--d-red)"></div>
      <img class="logo" src="${DIP_LOGO}" alt="">
      <div class="center">
        ${dipC('titulo', 'pre', true)}
        ${dipC('motivo', 'title', true)}
        ${dipC('otorga', 'conf')}
        ${dipC('nombre', 'name', true)}
        ${dipC('cuerpo', 'body')}
        ${DIP_LUGAR}
        ${dipFirmas()}
      </div>
      ${dipC('leyenda', 'foot')}`,
  },
  D: {
    nombre: 'Esquinas', ayuda: 'Filete verde y dorado',
    html: () => {
      const esquina = (pos, grados) => `<div class="corner" style="${pos};transform:rotate(${grados}deg)"><b></b><b></b><s></s><s></s></div>`;
      return `
      <div class="frame"></div>
      ${esquina('left:44pt;top:44pt', 0)}${esquina('right:44pt;top:44pt', 90)}${esquina('right:44pt;bottom:44pt', 180)}${esquina('left:44pt;bottom:44pt', 270)}
      <div class="center">
        <img class="logo" src="${DIP_LOGO}" alt="">
        ${DIP_TITULO_LINEA('title')}
        ${dipC('otorga', 'conf')}
        ${dipC('nombre', 'name', true)}
        <div class="orn"><i></i><div class="diamond"></div><i></i></div>
        ${dipC('cuerpo', 'body')}
        ${DIP_LUGAR}
        ${dipFirmas()}
      </div>`;
    },
  },
  E: {
    nombre: 'Moderno', ayuda: 'Encabezado y tricolor',
    html: () => {
      const tri = (pos) => `<div class="tri" style="${pos}"><i style="height:2.2pt;background:var(--d-green)"></i><i style="height:1.2pt;background:var(--d-blue)"></i><i style="height:1.2pt;background:var(--d-red)"></i></div>`;
      return `
      <div class="head"><img class="logo" src="${DIP_LOGO}" alt="">${dipC('ciudadFecha', 'date')}</div>
      ${tri('top:150pt')}
      <div class="center">
        ${DIP_TITULO_LINEA('title')}
        ${dipC('otorga', 'conf')}
        ${dipC('nombre', 'name', true)}
        ${dipC('cuerpo', 'body')}
        <div class="place">${dipS('sede')}</div>
        ${dipFirmas()}
      </div>
      ${tri('bottom:48pt')}`;
    },
  },
};

// ---------- Estado (se guarda en el navegador: si recargás la página, sigue ahí) ----------
// Si cambia el texto de ejemplo, subir el número: si no, el que ya entró ve el ejemplo viejo guardado
const DIP_CLAVE = 'cava-diploma-v4';
// firmas: 0 (sin firma), 1 o 2
const dip = { diseno: 'A', firmas: 1, textos: dipEjemplo() };
try {
  const guardado = JSON.parse(localStorage.getItem(DIP_CLAVE) || 'null');
  if (guardado && DIP_DISENOS[guardado.diseno]) dip.diseno = guardado.diseno;
  if (guardado && [0, 1, 2].includes(guardado.firmas)) dip.firmas = guardado.firmas;
  else if (guardado && guardado.dosFirmas === true) dip.firmas = 2; // guardado con la versión vieja (interruptor)
  // Lo escrito se recupera solo si es de este mismo año: un diploma a medio hacer del año
  // pasado arrastraría fechas viejas, así que en ese caso se arranca del ejemplo (con el año nuevo).
  if (guardado && guardado.textos && guardado.anio === new Date().getFullYear()) {
    Object.keys(dip.textos).forEach((k) => { if (typeof guardado.textos[k] === 'string') dip.textos[k] = guardado.textos[k]; });
  }
} catch (e) { /* sin localStorage (modo privado, etc.): arranca con el ejemplo */ }

function dipGuardar() {
  try { localStorage.setItem(DIP_CLAVE, JSON.stringify({ ...dip, anio: new Date().getFullYear() })); } catch (e) { /* no pasa nada */ }
}

// Años distintos del actual en la fecha o en la leyenda (ej. "2026" en enero de 2027). En el
// cuerpo no se mira: ahí puede ir un año viejo a propósito ("por su labor desde 1998").
function dipAniosViejos() {
  const actual = new Date().getFullYear();
  const anios = ['ciudadFecha', 'leyenda']
    .flatMap((k) => (dip.textos[k] || '').match(/\b(19|20)\d{2}\b/g) || [])
    .map(Number)
    .filter((a) => a !== actual);
  return [...new Set(anios)];
}

const DIP_PLAINTEXT = (() => {
  const d = document.createElement('div');
  try { d.contentEditable = 'plaintext-only'; } catch (e) { return false; }
  return d.contentEditable === 'plaintext-only';
})();

// ---------- Armado de una hoja ----------
// Rellena cada campo con dip.textos. "editable" solo en la hoja grande (las miniaturas no).
function dipRellenar(hoja) {
  hoja.querySelectorAll('[data-campo]').forEach((el) => {
    if (document.activeElement === el) return; // no pisar lo que se está escribiendo (y el cursor)
    const valor = dip.textos[el.dataset.campo] || '';
    if (el.textContent !== valor) el.textContent = valor;
  });
  hoja.querySelectorAll('[data-sep]').forEach((sep) => {
    const vacio = sep.dataset.sep.split(',').some((k) => !(dip.textos[k] || '').trim());
    sep.style.display = vacio ? 'none' : '';
  });
}

function dipArmarHoja(hoja, diseno, editable) {
  hoja.className = 'diploma dip-' + diseno;
  hoja.innerHTML = DIP_DISENOS[diseno].html();
  hoja.querySelectorAll('[data-campo]').forEach((el) => {
    el.dataset.ph = DIP_PLACEHOLDERS[el.dataset.campo] || '';
    if (!editable) return;
    el.contentEditable = DIP_PLAINTEXT ? 'plaintext-only' : 'true';
    el.spellcheck = false;
  });
  dipRellenar(hoja);
}

// Achica la letra de lo que no entra: nombres/títulos largos (en una línea) y, si el texto del
// cuerpo crece hasta pisar la firma, el cuerpo. Mide en el layout real, así funciona igual en
// los 5 diseños sin tener números mágicos por diseño.
function dipAjustarTextos(hoja) {
  if (!hoja.offsetWidth) return; // vista oculta: no hay nada que medir (se reajusta al mostrarse)
  hoja.querySelectorAll('[data-ajustar]').forEach((el) => {
    el.style.fontSize = '';
    let tam = parseFloat(getComputedStyle(el).fontSize);
    const minimo = tam * 0.45;
    for (let i = 0; i < 6 && el.scrollWidth > el.clientWidth + 1 && tam > minimo; i++) {
      tam = Math.max(minimo, tam * (el.clientWidth / el.scrollWidth) * 0.98);
      el.style.fontSize = tam + 'px';
    }
  });

  const cuerpo = hoja.querySelector('.body');
  const lugar = hoja.querySelector('.place');
  const firma = hoja.querySelector('.sigs');
  if (!cuerpo || !lugar || !firma) return;
  cuerpo.style.fontSize = '';
  let tam = parseFloat(getComputedStyle(cuerpo).fontSize);
  const minimo = tam * 0.6;
  const escala = hoja.getBoundingClientRect().width / hoja.offsetWidth || 1;
  const pisa = () => lugar.getBoundingClientRect().bottom > firma.getBoundingClientRect().top - 6 * escala;
  while (pisa() && tam > minimo) {
    tam -= 0.5;
    cuerpo.style.fontSize = tam + 'px';
  }
  hoja.classList.toggle('dip-no-entra', pisa());
}

// ---------- Vista ----------
const dipHoja = document.getElementById('diploma');
const dipEscenario = document.getElementById('diploma-escenario');
const dipMiniaturas = document.getElementById('dip-disenos');

// La hoja mide siempre 297x210mm reales; en pantalla se achica con transform para entrar en el
// lugar que haya (mismo criterio que la hoja A4 en tablet, decisión #6): el PDF no se entera.
function dipEscalar(contenedor, hoja) {
  if (!contenedor.clientWidth || !hoja.offsetWidth) return;
  hoja.style.transform = `scale(${contenedor.clientWidth / hoja.offsetWidth})`;
}

function dipEscalarTodo() {
  dipEscalar(dipEscenario, dipHoja);
  dipMiniaturas.querySelectorAll('.dip-mini-hoja').forEach((caja) => dipEscalar(caja, caja.firstElementChild));
}

function dipRefrescarMiniaturas() {
  dipMiniaturas.querySelectorAll('.dip-mini-hoja > .diploma').forEach((hoja) => {
    dipRellenar(hoja);
    dipAjustarTextos(hoja);
  });
}

function elegirDiseno(diseno) {
  dip.diseno = diseno;
  dipGuardar();
  dipArmarHoja(dipHoja, diseno, true);
  dipMiniaturas.querySelectorAll('.dip-mini').forEach((b) => b.classList.toggle('activo', b.dataset.diseno === diseno));
  dipEscalarTodo();
  dipAjustarTextos(dipHoja);
}

// Sin firma / una / dos: cambia la estructura de las 5 plantillas, así que se rearman la hoja y
// las miniaturas (los textos no se pierden: viven en dip.textos, también los de las firmas ocultas).
function dipMarcarFirmas() {
  document.querySelectorAll('#dip-firmas .mk-seg-btn').forEach((b) => b.classList.toggle('activo', Number(b.dataset.firmas) === dip.firmas));
}

function cambiarFirmas(cantidad) {
  dip.firmas = cantidad;
  dipGuardar();
  dipMarcarFirmas();
  dipMiniaturas.querySelectorAll('.dip-mini').forEach((b) => dipArmarHoja(b.querySelector('.diploma'), b.dataset.diseno, false));
  elegirDiseno(dip.diseno);
  dipRefrescarMiniaturas();
}

function nuevoDiploma() {
  if (!confirm('¿Empezar un diploma nuevo? Se van a borrar los textos actuales y vuelve el ejemplo.')) return;
  dip.textos = dipEjemplo();
  dipGuardar();
  if (document.activeElement && dipHoja.contains(document.activeElement)) document.activeElement.blur();
  dipRellenar(dipHoja);
  dipAjustarTextos(dipHoja);
  dipRefrescarMiniaturas();
}

// Miniaturas de los 5 diseños, con los textos de verdad (se actualizan mientras escribís)
Object.keys(DIP_DISENOS).forEach((id) => {
  const boton = document.createElement('button');
  boton.className = 'dip-mini';
  boton.dataset.diseno = id;
  boton.title = `Diseño ${id}: ${DIP_DISENOS[id].ayuda}`;
  boton.innerHTML = `<span class="dip-mini-hoja"><span class="diploma"></span></span><span class="dip-mini-nombre"><b>${id}</b> ${DIP_DISENOS[id].nombre}</span>`;
  boton.onclick = () => elegirDiseno(id);
  dipMiniaturas.appendChild(boton);
  dipArmarHoja(boton.querySelector('.diploma'), id, false);
});

// Texto de un campo tal cual se escribió. NO se usa innerText: devuelve el texto con el
// text-transform aplicado (el nombre se guardaba en MAYÚSCULAS). Los <br>/<div> que mete el
// navegador al apretar Enter se leen como saltos de línea.
function dipLeerTexto(nodo) {
  let texto = '';
  nodo.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) texto += n.data;
    else if (n.nodeName === 'BR') texto += '\n';
    else if (n.nodeType === Node.ELEMENT_NODE) {
      const bloque = n.nodeName === 'DIV' || n.nodeName === 'P';
      if (bloque && texto && !texto.endsWith('\n')) texto += '\n';
      texto += dipLeerTexto(n);
    }
  });
  return texto;
}

// Escribir en la hoja: se guarda en dip.textos (y de ahí sale para cualquier otro diseño)
let dipTimeoutMinis = null;
dipHoja.addEventListener('input', (e) => {
  const el = e.target.closest('[data-campo]');
  if (!el) return;
  let valor = dipLeerTexto(el).replace(/ /g, ' ');
  if (!DIP_MULTILINEA.includes(el.dataset.campo)) valor = valor.replace(/\s*\n\s*/g, ' ');
  valor = valor.replace(/\n+$/, '');
  if (!valor.trim() && el.innerHTML !== '') { valor = ''; el.textContent = ''; } // que aparezca el placeholder
  dip.textos[el.dataset.campo] = valor;
  dipGuardar();
  // Mismo campo repetido en la hoja (no pasa hoy, pero por las dudas) y separadores "·"
  dipRellenar(dipHoja);
  dipAjustarTextos(dipHoja);
  clearTimeout(dipTimeoutMinis);
  dipTimeoutMinis = setTimeout(dipRefrescarMiniaturas, 250);
});

dipHoja.addEventListener('keydown', (e) => {
  const el = e.target.closest('[data-campo]');
  if (el && e.key === 'Enter' && !DIP_MULTILINEA.includes(el.dataset.campo)) e.preventDefault();
});

// Pegar siempre como texto plano (si el navegador no soporta contenteditable="plaintext-only")
dipHoja.addEventListener('paste', (e) => {
  if (DIP_PLAINTEXT || !e.target.closest('[data-campo]')) return;
  e.preventDefault();
  document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text'));
});

// Si se borró todo el texto, que al salir no quede un <br> suelto que tape el placeholder
dipHoja.addEventListener('focusout', (e) => {
  const el = e.target.closest && e.target.closest('[data-campo]');
  if (el && !el.textContent.trim()) el.textContent = '';
});

// Al cambiar el tamaño (o al mostrarse la vista, que estaba oculta) se reescala y se reajusta
const dipObservador = new ResizeObserver(() => requestAnimationFrame(() => {
  dipEscalarTodo();
  dipAjustarTextos(dipHoja);
  dipRefrescarMiniaturas();
}));
dipObservador.observe(dipEscenario);
dipObservador.observe(dipMiniaturas);
// Cuando terminan de cargar las tipografías cambian las medidas: se reajusta todo
document.fonts.ready.then(() => { dipAjustarTextos(dipHoja); dipRefrescarMiniaturas(); });

dipMarcarFirmas();
elegirDiseno(dip.diseno);
dipRefrescarMiniaturas();

// ---------- Descargas ----------
// html2canvas (como las tarjetas): el diploma es más "imagen" que documento de texto, y la
// tipografía Cormorant viene solo en woff2 (jsPDF necesita .ttf para incrustarla como texto).
// A escala 3 sale a ~290 dpi en A4: de sobra para imprimir.
async function capturarDiploma(escala) {
  if (document.activeElement && dipHoja.contains(document.activeElement)) document.activeElement.blur();
  await document.fonts.ready;
  return html2canvas(dipHoja, {
    scale: escala, useCORS: true, backgroundColor: '#ffffff', logging: false,
    onclone: (doc) => {
      const hoja = doc.getElementById('diploma');
      hoja.style.transform = 'none';
      hoja.classList.add('exportando');
      doc.getElementById('diploma-escenario').style.overflow = 'visible';
    },
  });
}

function dipNombreArchivo(ext) {
  const nombre = (dip.textos.nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `diploma-cava${nombre ? '-' + nombre : ''}.${ext}`;
}

async function conBotonOcupado(boton, tarea) {
  const viejos = dipAniosViejos();
  if (viejos.length) {
    const ok = confirm(`Ojo: el diploma dice ${viejos.join(' y ')} (en la fecha o en la leyenda de abajo) y estamos en ${new Date().getFullYear()}.\n\n¿Descargar igual?`);
    if (!ok) return;
  }
  if (dip.firmas === 2 && !(dip.textos.firma2Nombre || '').trim()) {
    if (!confirm('La segunda firma no tiene nombre: va a salir solo la línea y el cargo.\n\n¿Descargar igual?')) return;
  }
  const texto = boton.innerHTML;
  boton.disabled = true;
  boton.innerHTML = '⏳ Generando…';
  try { await tarea(); }
  catch (e) { console.error(e); alert('No se pudo generar el archivo. Probá de nuevo.'); }
  finally { boton.disabled = false; boton.innerHTML = texto; }
}

function descargarDiplomaPDF(boton) {
  return conBotonOcupado(boton, async () => {
    const canvas = await capturarDiploma(3);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 297, 210);
    pdf.save(dipNombreArchivo('pdf'));
  });
}

function descargarDiplomaPNG(boton) {
  return conBotonOcupado(boton, async () => {
    const canvas = await capturarDiploma(2);
    const link = document.createElement('a');
    link.download = dipNombreArchivo('png');
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}
