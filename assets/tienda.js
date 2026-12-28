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

function publicidad(seccion) {
  const anuncios = [...seccion.querySelectorAll("[data-anuncio]")];
  const dialogo = seccion.querySelector("dialog");
  if (dialogo) {
    anuncios.filter((anuncio) => anuncio.dataset.mensaje).forEach((anuncio) => anuncio.addEventListener("click", () => {
      dialogo.querySelector("[data-texto-anuncio]").textContent = anuncio.dataset.mensaje;
      dialogo.showModal();
    }));
  }
  if (anuncios.length < 2) return;

  const pausa = seccion.querySelector("[data-pausa]");
  const movimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const clave = "deza-anuncio-inicial";
  let indice;
  function elegirInicio() {
    const previo = indice;
    indice = Math.floor(Math.random() * anuncios.length);
    try {
      const guardado = sessionStorage.getItem(clave);
      if (String(indice) === guardado) {
        indice = (indice + 1 + Math.floor(Math.random() * (anuncios.length - 1))) % anuncios.length;
      }
      sessionStorage.setItem(clave, String(indice));
    } catch {
      if (previo === indice) indice = (indice + 1) % anuncios.length;
    }
    mostrar();
  }
  let pausado = false;
  let cursor = false;
  let temporizador;

  function mostrar() {
    anuncios.forEach((anuncio, i) => { anuncio.hidden = i !== indice; });
    seccion.querySelector("[data-posicion]").textContent = `${indice + 1} de ${anuncios.length}`;
  }
  function programar() {
    clearTimeout(temporizador);
    if (pausado || cursor || seccion.contains(document.activeElement) || movimiento.matches || document.hidden) return;
    temporizador = setTimeout(() => avanzar(1), 6000);
  }
  function avanzar(paso) {
    indice = (indice + paso + anuncios.length) % anuncios.length;
    mostrar();
    programar();
  }
  function actualizarPausa() {
    const detenido = pausado || movimiento.matches;
    const texto = movimiento.matches ? "Rotación desactivada por movimiento reducido" :
      pausado ? "Reanudar anuncios" : "Pausar anuncios";
    pausa.disabled = movimiento.matches;
    pausa.title = texto;
    pausa.setAttribute("aria-label", texto);
    pausa.querySelector("[data-icono-pausa]").hidden = detenido;
    pausa.querySelector("[data-icono-reanudar]").hidden = !detenido;
    programar();
  }
  seccion.querySelector("[data-anterior]").addEventListener("click", () => avanzar(-1));
  seccion.querySelector("[data-siguiente]").addEventListener("click", () => avanzar(1));
  pausa.addEventListener("click", () => {
    pausado = !pausado;
    actualizarPausa();
  });
  seccion.addEventListener("pointerenter", (evento) => {
    if (evento.pointerType !== "touch") cursor = true;
    programar();
  });
  seccion.addEventListener("pointerleave", () => {
    cursor = false;
    programar();
  });
  seccion.addEventListener("focusin", programar);
  seccion.addEventListener("focusout", () => queueMicrotask(programar));
  movimiento.addEventListener("change", actualizarPausa);
  document.addEventListener("visibilitychange", programar);
  window.addEventListener("pagehide", () => clearTimeout(temporizador));
  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) elegirInicio();
    programar();
  });
  elegirInicio();
  actualizarPausa();
}

menuMovil();
const seccionListado = document.querySelector("[data-listado]");
const seccionFicha = document.querySelector("[data-ficha]");
const seccionPublicidad = document.querySelector("[data-publicidad]");
if (seccionListado) listado(seccionListado);
if (seccionFicha) ficha(seccionFicha);
if (seccionPublicidad) publicidad(seccionPublicidad);
