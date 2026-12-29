"use strict";

const normalizar = (texto) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");

function menuMovil() {
  const boton = document.querySelector(".ham");
  const menu = document.querySelector("#menu-movil");
  function abrir(visible) {
    menu.hidden = !visible;
    boton.setAttribute("aria-expanded", String(visible));
  }
  boton.addEventListener("click", () => abrir(menu.hidden));
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !menu.hidden) {
      abrir(false);
      boton.focus();
    }
  });
  document.addEventListener("focusin", (evento) => {
    if (evento.target !== boton && !menu.contains(evento.target)) abrir(false);
  });
  matchMedia("(max-width: 860px)").addEventListener("change", () => abrir(false));
  window.addEventListener("pageshow", () => abrir(false));
}

function listado(seccion) {
  const consulta = new URLSearchParams(location.search).get("q")?.trim() ?? "";
  const grid = seccion.querySelector("#rejilla");
  const tarjetas = [...grid.children];
  const orden = seccion.querySelector("#ord");
  const cuenta = seccion.querySelector("#cuenta");
  const vacio = seccion.querySelector("#sin-resultados");
  const titulo = seccion.querySelector("#titulo-listado");
  const comparador = new Intl.Collator("es", { sensitivity: "base", numeric: true });
  const busqueda = normalizar(consulta);
  const comparadores = {
    n: (a, b) => comparador.compare(a.dataset.nombre, b.dataset.nombre),
    a: (a, b) => Number(a.dataset.precio) - Number(b.dataset.precio),
    z: (a, b) => Number(b.dataset.precio) - Number(a.dataset.precio),
  };
  if (consulta) {
    titulo.textContent = "Resultados de búsqueda";
    vacio.querySelector("h2").textContent = `No encontramos «${consulta}»`;
    document.title = "Resultados de búsqueda | DEZA Online Store";
    document.querySelectorAll("input[name=q]").forEach((input) => { input.value = consulta; });
  }

  function actualizar() {
    const visibles = tarjetas.filter(({ dataset: { nombre, codigo, categoria } }) =>
      normalizar(`${nombre} ${codigo} ${categoria}`).includes(busqueda));
    visibles.sort(comparadores[orden?.value] || comparadores.n);
    grid.replaceChildren(...visibles);
    cuenta.textContent = `${visibles.length} ${visibles.length === 1 ? "producto" : "productos"}`;
    cuenta.hidden = visibles.length === 0;
    vacio.hidden = visibles.length !== 0;
  }
  if (orden) {
    const actual = new URLSearchParams(location.search).get("orden");
    orden.value = Object.hasOwn(comparadores, actual) ? actual : "n";
    orden.addEventListener("change", () => {
      const url = new URL(location.href);
      if (orden.value === "n") url.searchParams.delete("orden");
      else url.searchParams.set("orden", orden.value);
      history.replaceState(null, "", url);
      actualizar();
    });
  }
  actualizar();
}

function ficha(seccion) {
  const foto = seccion.querySelector(".big img");
  const dialogo = seccion.querySelector("dialog");
  const miniaturas = seccion.querySelectorAll("[data-foto]");

  miniaturas.forEach((boton) => boton.addEventListener("click", () => {
    foto.src = boton.dataset.foto;
    miniaturas.forEach((miniatura) => {
      miniatura.classList.toggle("on", miniatura === boton);
      miniatura.setAttribute("aria-pressed", String(miniatura === boton));
    });
  }));
  seccion.querySelector(".big").addEventListener("click", () => {
    dialogo.querySelector("img").src = foto.currentSrc || foto.src;
    dialogo.showModal();
  });
  dialogo.addEventListener("click", (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
}

// Franja de publicidad. El sitio es estático: las fechas se vuelven a comprobar aquí con la hora de Ecuador.
// Solo se recuerda el índice inicial para alternarlo en la visita siguiente.
function hoyEcuador() {
  return new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString().slice(0, 10); // UTC-5, sin horario de verano
}

function publicidad(seccion) {
  const marco = seccion.querySelector("[data-marco]");
  const hoy = hoyEcuador();
  const todas = [...seccion.querySelectorAll("[data-anuncio]")];
  const todosPuntos = [...seccion.querySelectorAll("[data-punto]")];
  todas.forEach((diapo, i) => {
    const { inicio, fin } = diapo.dataset;
    if (inicio > hoy || (fin && fin < hoy)) {
      diapo.remove();
      todosPuntos[i]?.remove();
    }
  });
  const diapos = todas.filter((d) => d.isConnected);
  const puntos = todosPuntos.filter((p) => p.isConnected);
  if (!diapos.length) {
    seccion.hidden = true;
    return;
  }
  seccion.hidden = false;
  diapos.forEach((diapo, i) => {
    const etiqueta = diapo.getAttribute("aria-label").replace(/^Anuncio \d+ de \d+/, `Anuncio ${i + 1} de ${diapos.length}`);
    diapo.setAttribute("aria-label", etiqueta);
  });
  if (diapos.length === 1) { // un solo anuncio: quieto y sin controles
    seccion.querySelectorAll("[data-anterior], [data-siguiente], [data-controles]").forEach((c) => c.remove());
    diapos[0].hidden = false;
    diapos[0].querySelector("img").loading = "eager";
    return;
  }

  const pausa = seccion.querySelector("[data-pausa]");
  const movimiento = matchMedia("(prefers-reduced-motion: reduce)");
  let indice = Math.floor(Math.random() * diapos.length);
  try {
    const anterior = sessionStorage.getItem("deza.inicio");
    if (anterior !== null) indice = (Number(anterior) + 1) % diapos.length || 0;
    sessionStorage.setItem("deza.inicio", String(indice));
  } catch { /* almacenamiento bloqueado */ }
  let pausado = false;
  let cursor = false;
  let temporizador;

  function mostrar(nuevo, direccion = 0) {
    indice = (nuevo + diapos.length) % diapos.length;
    diapos.forEach((diapo, i) => {
      const visible = i === indice;
      diapo.hidden = !visible;
      diapo.classList.remove("fr-izq", "fr-der");
      if (visible) {
        diapo.querySelector("img").loading = "eager";
        if (direccion && !movimiento.matches) {
          void diapo.offsetWidth;
          diapo.classList.add(direccion > 0 ? "fr-der" : "fr-izq");
        }
      }
    });
    puntos.forEach((punto, i) => {
      if (i === indice) punto.setAttribute("aria-current", "true");
      else punto.removeAttribute("aria-current");
    });
  }
  function detenido() {
    return pausado || cursor || movimiento.matches || document.hidden || seccion.contains(document.activeElement);
  }
  function programar() {
    clearTimeout(temporizador);
    marco.setAttribute("aria-live", detenido() ? "polite" : "off");
    if (!detenido()) temporizador = setTimeout(() => { mostrar(indice + 1, 1); programar(); }, 6000);
  }
  function ir(nuevo, direccion) {
    mostrar(nuevo, direccion);
    programar();
  }
  function actualizarPausa() {
    const texto = movimiento.matches ? "Rotación desactivada por movimiento reducido"
      : pausado ? "Reanudar anuncios" : "Pausar anuncios";
    pausa.disabled = movimiento.matches;
    pausa.setAttribute("aria-label", texto);
    pausa.title = texto;
    pausa.querySelector("[data-icono-pausa]").hidden = pausado || movimiento.matches;
    pausa.querySelector("[data-icono-reanudar]").hidden = !(pausado || movimiento.matches);
    programar();
  }

  seccion.querySelector("[data-anterior]").addEventListener("click", () => ir(indice - 1, -1));
  seccion.querySelector("[data-siguiente]").addEventListener("click", () => ir(indice + 1, 1));
  puntos.forEach((punto, i) => punto.addEventListener("click", () => ir(i, Math.sign(i - indice))));
  pausa.addEventListener("click", () => { pausado = !pausado; actualizarPausa(); });
  seccion.addEventListener("keydown", (evento) => {
    if (evento.key === "ArrowLeft" || evento.key === "ArrowRight") {
      evento.preventDefault();
      ir(indice + (evento.key === "ArrowRight" ? 1 : -1), evento.key === "ArrowRight" ? 1 : -1);
    }
  });
  // Deslizar con el dedo: cambia de anuncio sin abrir el enlace.
  let toque = null;
  let anularClic = false;
  marco.addEventListener("touchstart", (e) => { toque = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  marco.addEventListener("touchend", (e) => {
    if (!toque) return;
    const dx = e.changedTouches[0].clientX - toque.x;
    const dy = e.changedTouches[0].clientY - toque.y;
    toque = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      anularClic = true;
      setTimeout(() => { anularClic = false; }, 400);
      ir(indice + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
  }, { passive: true });
  marco.addEventListener("click", (e) => {
    if (anularClic && e.target.closest("a")) { e.preventDefault(); anularClic = false; }
  }, true);
  seccion.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { cursor = true; programar(); } });
  seccion.addEventListener("pointerleave", () => { cursor = false; programar(); });
  seccion.addEventListener("focusin", programar);
  seccion.addEventListener("focusout", () => queueMicrotask(programar));
  movimiento.addEventListener("change", actualizarPausa);
  document.addEventListener("visibilitychange", programar);
  window.addEventListener("pagehide", () => clearTimeout(temporizador));
  window.addEventListener("pageshow", (e) => { if (e.persisted) mostrar(Math.floor(Math.random() * diapos.length)); programar(); });
  mostrar(indice);
  actualizarPausa();
}

menuMovil();
const seccionListado = document.querySelector("[data-listado]");
const seccionFicha = document.querySelector("[data-ficha]");
const seccionPublicidad = document.querySelector("[data-publicidad]");
if (seccionListado) listado(seccionListado);
if (seccionFicha) ficha(seccionFicha);
async function cargarAnuncios(seccion) {
  const marco = seccion.querySelector("[data-marco]");
  const propio = marco.querySelector(".fr-propio");
  const controles = seccion.querySelector("[data-controles]");
  const puntos = controles.querySelector(".fr-puntos");
  const hoy = hoyEcuador();
  const dia = s => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) &&
    !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s;
  const imagen = s => typeof s === "string" && /^publicidad\/[a-f0-9]{64}(?:-s)?\.jpg$/.test(s);
  const dias = [];
  try {
    const respuesta = await fetch("publicidad/anuncios.json", {cache:"no-cache",signal:AbortSignal.timeout(5500)});
    if (!respuesta.ok) throw Error();
    const {anuncios,version} = await respuesta.json();
    if (!version || !Array.isArray(anuncios) || anuncios.length > 6) throw Error();
    for (const a of anuncios) {
      if (typeof a.whatsapp !== "string" || !/^5939\d{8}$/.test(a.whatsapp) ||
          ![a.nombre,a.textoAlternativo,a.mensaje].every(s=>typeof s==="string" && s.trim()) ||
          ![a.computadora,a.computadoraMenor,a.celular,a.celularMenor].every(imagen) ||
          !dia(a.inicio) || (a.fin !== null && (!dia(a.fin) || a.fin < a.inicio))) throw Error();
      if (a.inicio > hoy || (a.fin && a.fin < hoy)) continue;
      const diaAnuncio = document.createElement("div");
      diaAnuncio.className = "fr-dia";
      diaAnuncio.hidden = true;
      diaAnuncio.dataset.anuncio = String(dias.length+1);
      diaAnuncio.dataset.inicio = a.inicio;
      diaAnuncio.dataset.fin = a.fin || "";
      diaAnuncio.setAttribute("role","group");
      diaAnuncio.setAttribute("aria-roledescription","anuncio");
      diaAnuncio.setAttribute("aria-label",`Anuncio 1 de 1: ${a.nombre}`);
      const enlace = document.createElement("a");
      enlace.href = new URL(a.whatsapp, "https://wa.me").href + "?text=" + encodeURIComponent(a.mensaje).replace(/[!'()*]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
      enlace.target = "_blank";
      enlace.rel = "noopener noreferrer nofollow sponsored";
      const picture = propio.querySelector("picture").cloneNode(true);
      picture.querySelector("source").srcset = `${a.celularMenor} 540w, ${a.celular} 1080w`;
      const img = picture.querySelector("img");
      img.alt = a.textoAlternativo;
      img.srcset = `${a.computadoraMenor} 1600w, ${a.computadora} 3200w`;
      img.src = a.computadoraMenor;
      enlace.append(picture);
      diaAnuncio.append(enlace);
      dias.push(diaAnuncio);
    }
  } catch { dias.length = 0; }
  if (dias.length < 6) dias.push(propio);
  marco.replaceChildren(...dias);
  puntos.replaceChildren(...dias.map((d,i)=>{
    const boton=document.createElement("button");
    boton.type="button";
    boton.className="fr-punto";
    boton.dataset.punto="";
    boton.setAttribute("aria-label",`Ver anuncio ${i+1}: ${d.querySelector("img").alt}`);
    return boton;
  }));
  controles.style.visibility="";
  publicidad(seccion);
  const comprobarDia = () => { if (hoyEcuador() !== hoy) location.reload(); };
  setInterval(comprobarDia, 30000);
  document.addEventListener("visibilitychange", comprobarDia);
}
if (seccionPublicidad) cargarAnuncios(seccionPublicidad);
