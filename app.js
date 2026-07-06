import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyB5sHE7PK3LHWMU24Vj3D8rAZE69CeAi34",
  authDomain: "david-anna-web.firebaseapp.com",
  projectId: "david-anna-web",
  storageBucket: "david-anna-web.firebasestorage.app",
  messagingSenderId: "886465835966",
  appId: "1:886465835966:web:d31088e3af990fa4aabfef"
};

const EMAILS_PERMITIDOS = {
  "david.killerdanyados@gmail.com": "David",
  "sensadaanna@gmail.com": "Anna"
};

const COLECCIONES = {
  recuerdos: "recuerdos",
  valoraAnna: "valoraAnna",
  valoraDavid: "valoraDavid",
  secretos: "secretos",
  timeline: "lineaTemporal",
  lugares: "lugares",
  suenos: "suenos",
  viajes: "viajes",
  planesPendientes: "planesPendientes",
  ruleta: "ruleta",
  pulsoVivo: "pulsoVivo",
  estadosAnimo: "estadosAnimo"
};

const FECHA_INICIO = new Date(2024, 7, 28, 0, 0, 0);
const MS_DIA = 24 * 60 * 60 * 1000;
const COLORES_RULETA = ["#d9b56f", "#2f7d58", "#8d6f3c", "#73b88d", "#f3d998", "#4f8f6b", "#b79253", "#21553e"];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const $ = (id) => document.getElementById(id);

const refs = {
  login: $("pantalla-login"),
  zonaPrivada: $("zonaPrivada"),
  menuPrincipal: $("menuPrincipal"),
  entrarHistoria: $("entrarHistoria"),
  loginGoogle: $("loginGoogle"),
  cerrarSesion: $("cerrarSesion"),
  modoVela: $("modoVela"),
  mensajeAuth: $("mensajeAuth"),
  mensajeScrollFinal: $("mensajeScrollFinal"),
  usuarioActivo: $("usuarioActivo"),
  pulsoVivo: $("pulsoVivo"),
  pulsoTexto: $("pulsoTexto"),
  toast: $("toast"),
  destacadoTitulo: $("destacadoTitulo"),
  destacadoTexto: $("destacadoTexto"),
  destacadoAutor: $("destacadoAutor"),
  destacadoCuenta: $("destacadoCuenta"),
  celebracionAniversario: $("celebracionAniversario"),
  celebracionTitulo: $("celebracionTitulo"),
  celebracionTexto: $("celebracionTexto"),
  celebracionDetalle: $("celebracionDetalle"),
  tiempoFrase: $("tiempoFrase"),
  tiempoContador: $("tiempoContador"),
  galeriaFotos: $("galeriaFotos"),
  galeriaRapida: $("galeriaRapida"),
  galeriaRapidaVacia: $("galeriaRapidaVacia"),
  galeriaPreview: $("galeriaPreview"),
  listaEstadosAnimo: $("listaEstadosAnimo"),
  botonesEstadoAnimo: $("botonesEstadoAnimo"),
  fotosVacio: $("fotosVacio"),
  spotifyQr: $("spotifyQr"),
  qrVacio: $("qrVacio"),
  mapaViajes: $("mapaViajes"),
  mapaViajesEstado: $("mapaViajesEstado"),
  viajeLat: $("viajeLat"),
  viajeLng: $("viajeLng"),
  constelacionFondo: $("constelacionFondo"),
  secretoNosotros: $("secretoNosotros"),
  cerrarSecreto: $("cerrarSecreto"),
  fraseSecreta: $("fraseSecreta"),
  otraFraseSecreta: $("otraFraseSecreta"),
  ruletaRueda: $("ruletaRueda"),
  girarRuleta: $("girarRuleta"),
  resultadoRuleta: $("resultadoRuleta")
};

const pantallas = Array.from(document.querySelectorAll(".pantalla"));
const cache = new Map();
let bajasFirestore = [];
let intervaloTiempo = null;
let audioContext = null;
let ruletaActual = [];
let rotacionRuleta = 0;
let ruletaGirando = false;
let mapaViajes = null;
let capaPinesViajes = null;
let marcadorViajeSeleccionado = null;
let mapaViajesFallback = false;
let modoColocarPinViaje = false;
let arrastreMapaViajes = null;
let latidosSecretos = 0;
let temporizadorLatidos = null;
let codigoSecreto = "";
let temporizadorLatido = null;
let suprimirClickLatido = false;
let temporizadorModoLatido = null;
let animacionConstelacion = null;
let posicionConstelacion = { x: 0, y: 0 };
let temporizadorPulsoVivo = null;

const ESTADO_MAPA_VIAJES = {
  lat: 41.2,
  lng: 8.2,
  zoom: 4,
  minZoom: 3,
  maxZoom: 17,
  tileSize: 256
};

const FRASES_SECRETAS = [
  "Si el mundo se vuelve ruido, yo vuelvo a ti.",
  "Este rincón solo existe porque existimos nosotros.",
  "No es un secreto enorme. Es una forma pequeña de decir: sigo aquí.",
  "Cuando encuentres esto, acuérdate: te elegiría otra vez.",
  "Sorpresa. te amo carinyet.",
  "Para que veas que nuestro amor esta por todas partes"
];

const CLAVE_MODO_VELA = "davidAnnaModoVela";
const CLAVE_ULTIMA_CELEBRACION = "davidAnnaUltimaCelebracion";
const HITOS_DIAS = [100, 200, 300, 400, 500, 600, 700, 730, 800, 900, 1000, 1200, 1500, 2000];

const ESTADOS_ANIMO = [
  { id: "feliz", etiqueta: "Feliz", detalle: "Hoy estoy con luz." },
  { id: "mimosa", etiqueta: "Mimoso/a", detalle: "Hoy necesito cariño cerca." },
  { id: "sensible", etiqueta: "Sensible", detalle: "Hoy trátame suave." },
  { id: "cansada", etiqueta: "Cansado/a", detalle: "Hoy voy con poca energía." },
  { id: "enfadada", etiqueta: "Enfadada/o", detalle: "Hoy necesito calma y paciencia." },
  { id: "triste", etiqueta: "Triste", detalle: "Hoy me vendría bien ternura." },
  { id: "espacio", etiqueta: "Necesito mi espacio", detalle: "Hoy necesito respirar un poco." },
  { id: "verte", etiqueta: "Con ganas de verte", detalle: "Hoy te tendría cerca todo el rato." }
];

const CONSTELACION_ESTRELLAS = [
  { x: 9, y: 18, size: 2, delay: 0.1 },
  { x: 14, y: 26, size: 3, delay: 1.1, bright: true },
  { x: 21, y: 21, size: 2, delay: 0.6 },
  { x: 29, y: 33, size: 2, delay: 1.8 },
  { x: 37, y: 18, size: 2, delay: 0.4 },
  { x: 48, y: 27, size: 3, delay: 1.4, bright: true },
  { x: 58, y: 16, size: 2, delay: 0.9 },
  { x: 67, y: 30, size: 2, delay: 1.9 },
  { x: 78, y: 21, size: 3, delay: 0.2, bright: true },
  { x: 88, y: 34, size: 2, delay: 1.2 },
  { x: 16, y: 70, size: 2, delay: 0.8 },
  { x: 28, y: 78, size: 3, delay: 1.6, bright: true },
  { x: 43, y: 66, size: 2, delay: 0.5 },
  { x: 55, y: 76, size: 2, delay: 1.3 },
  { x: 71, y: 68, size: 3, delay: 0.7, bright: true },
  { x: 84, y: 79, size: 2, delay: 1.7 }
];

const CONSTELACION_LINEAS = [
  { x: 10, y: 19, width: 165, rotation: 14 },
  { x: 20, y: 22, width: 170, rotation: -8 },
  { x: 37, y: 19, width: 155, rotation: 12 },
  { x: 58, y: 17, width: 225, rotation: 10 },
  { x: 17, y: 71, width: 160, rotation: 18 },
  { x: 43, y: 67, width: 220, rotation: 6 }
];

const configuracionesTexto = [
  {
    clave: "recuerdos",
    coleccion: COLECCIONES.recuerdos,
    formId: "formRecuerdo",
    inputId: "recuerdoTexto",
    buttonId: "btnRecuerdo",
    listId: "listaRecuerdos",
    guardarTexto: "Guardar recuerdo",
    editarTexto: "Guardar cambios",
    vacio: "Todavía no hay recuerdos guardados.",
    titulo: () => "Recuerdo compartido"
  },
  {
    clave: "valoraAnna",
    coleccion: COLECCIONES.valoraAnna,
    formId: "formValoraAnna",
    inputId: "valorAnnaTexto",
    buttonId: "btnValoraAnna",
    listId: "listaValoraAnna",
    guardarTexto: "Guardar",
    editarTexto: "Guardar cambios",
    vacio: "David todavía no ha escrito nada aquí.",
    titulo: () => "David escribió:"
  },
  {
    clave: "valoraDavid",
    coleccion: COLECCIONES.valoraDavid,
    formId: "formValoraDavid",
    inputId: "valorDavidTexto",
    buttonId: "btnValoraDavid",
    listId: "listaValoraDavid",
    guardarTexto: "Guardar",
    editarTexto: "Guardar cambios",
    vacio: "Anna todavía no ha escrito nada aquí.",
    titulo: () => "Anna escribió:"
  },
  {
    clave: "secretos",
    coleccion: COLECCIONES.secretos,
    formId: "formSecreto",
    inputId: "secretoTexto",
    buttonId: "btnSecreto",
    listId: "listaSecretos",
    guardarTexto: "Guardar pensamiento",
    editarTexto: "Guardar cambios",
    vacio: "Todavía no hay pensamientos guardados.",
    titulo: (data) => `${nombreVisible(data)} escribió:`
  },
  {
    clave: "lugares",
    coleccion: COLECCIONES.lugares,
    formId: "formLugar",
    inputId: "lugarTexto",
    buttonId: "btnLugar",
    listId: "listaLugares",
    guardarTexto: "Guardar lugar",
    editarTexto: "Guardar cambios",
    vacio: "Todavía no hay lugares guardados.",
    titulo: () => "Lugar importante"
  }
];

refs.entrarHistoria.addEventListener("click", iniciarSesionGoogle);
refs.loginGoogle.addEventListener("click", iniciarSesionGoogle);

async function iniciarSesionGoogle() {
  limpiarMensajeAuth();
  refs.loginGoogle.disabled = true;
  refs.entrarHistoria.disabled = true;

  try {
    const resultado = await signInWithPopup(auth, provider);
    const email = resultado.user.email || "";

    if (!usuarioPermitido(email)) {
      await signOut(auth);
      mostrarMensajeAuth("Esta web es privada. Solo David y Anna pueden entrar.", true);
    }
  } catch (error) {
    mostrarMensajeAuth(mensajeErrorAuth(error), true);
  } finally {
    refs.loginGoogle.disabled = false;
    refs.entrarHistoria.disabled = false;
  }
}

refs.cerrarSesion.addEventListener("click", async () => {
  await signOut(auth);
});

document.querySelectorAll("[data-open]").forEach((boton) => {
  boton.addEventListener("click", () => abrirPantalla(boton.dataset.open));
});

document.querySelectorAll(".volver-menu").forEach((boton) => {
  boton.addEventListener("click", mostrarMenu);
});

onAuthStateChanged(auth, (user) => {
  detenerSuscripciones();

  if (!user || !usuarioPermitido(user.email || "")) {
    if (user) signOut(auth);
    mostrarLogin();
    return;
  }

  mostrarZonaPrivada(user);
  iniciarSuscripciones();
});

configurarFormulariosTexto();
configurarTimeline();
configurarSuenos();
configurarViajes();
configurarPlanesPendientes();
configurarRuleta();
configurarEasterEgg();
configurarModoLatido();
configurarMensajeScrollFinal();
configurarModoVela();
configurarConstelacion();
configurarAniversariosAutomaticos();
configurarEstadosAnimo();
iniciarContador();

function usuarioPermitido(email) {
  return Object.prototype.hasOwnProperty.call(EMAILS_PERMITIDOS, email);
}

function nombreActual() {
  const email = auth.currentUser?.email || "";
  return EMAILS_PERMITIDOS[email] || "Alguien";
}

function nombreVisible(data) {
  if (data.autorNombre) return data.autorNombre;
  if (data.autorEmail && EMAILS_PERMITIDOS[data.autorEmail]) return EMAILS_PERMITIDOS[data.autorEmail];
  return "Alguien";
}

function mostrarLogin() {
  refs.zonaPrivada.classList.add("oculta");
  refs.login.classList.remove("oculta");
  ocultarMensajeScrollFinal();
  ocultarCelebracionAutomatica();
  mostrarMenu();
}

function mostrarZonaPrivada(user) {
  refs.login.classList.add("oculta");
  refs.zonaPrivada.classList.remove("oculta");
  refs.usuarioActivo.textContent = `${EMAILS_PERMITIDOS[user.email]} conectado/a`;
  mostrarMenu();
  prepararImagenesLocales();
  actualizarCelebracionAutomatica();
}

function abrirPantalla(idPantalla) {
  const pantalla = $(idPantalla);

  if (!pantalla) {
    mostrarToast(`No existe la pantalla ${idPantalla}.`);
    return;
  }

  refs.menuPrincipal.classList.add("oculta");
  pantallas.forEach((seccion) => seccion.classList.add("oculta"));
  pantalla.classList.remove("oculta");

  if (idPantalla === "pantalla-viajes") {
    window.setTimeout(prepararMapaViajes, 120);
  }

  ocultarMensajeScrollFinal();
  actualizarCelebracionAutomatica();
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.setTimeout(actualizarMensajeScrollFinal, 450);
}

function mostrarMenu() {
  pantallas.forEach((seccion) => seccion.classList.add("oculta"));
  refs.menuPrincipal.classList.remove("oculta");
  ocultarMensajeScrollFinal();
  actualizarCelebracionAutomatica();
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.setTimeout(actualizarMensajeScrollFinal, 450);
}

function mostrarMensajeAuth(mensaje, esError = false) {
  refs.mensajeAuth.textContent = mensaje;
  refs.mensajeAuth.classList.toggle("error", esError);
}

function limpiarMensajeAuth() {
  refs.mensajeAuth.textContent = "";
  refs.mensajeAuth.classList.remove("error");
}

function mostrarToast(mensaje) {
  refs.toast.textContent = mensaje;
  refs.toast.classList.remove("oculta");
  window.clearTimeout(mostrarToast.timer);
  mostrarToast.timer = window.setTimeout(() => refs.toast.classList.add("oculta"), 3200);
}

function configurarMensajeScrollFinal() {
  if (!refs.mensajeScrollFinal) return;

  window.addEventListener("scroll", actualizarMensajeScrollFinal, { passive: true });
  window.addEventListener("resize", actualizarMensajeScrollFinal);
  actualizarMensajeScrollFinal();
}

function actualizarMensajeScrollFinal() {
  if (!refs.mensajeScrollFinal) return;

  const zonaVisible = !refs.zonaPrivada.classList.contains("oculta");
  const alturaTotal = Math.max(
    document.body.scrollHeight,
    document.documentElement.scrollHeight
  );
  const puedeBajar = alturaTotal > window.innerHeight + 120;
  const estaAlFinal = window.scrollY + window.innerHeight >= alturaTotal - 32;
  const mostrar = zonaVisible && puedeBajar && estaAlFinal && !document.body.classList.contains("secret-open");

  refs.mensajeScrollFinal.classList.toggle("oculta", !mostrar);
}

function ocultarMensajeScrollFinal() {
  refs.mensajeScrollFinal?.classList.add("oculta");
}

function configurarModoVela() {
  if (!refs.modoVela) return;

  aplicarModoVela(leerModoVelaGuardado());

  refs.modoVela.addEventListener("click", () => {
    const activo = !document.body.classList.contains("candle-mode");
    aplicarModoVela(activo);
    guardarModoVela(activo);
    mostrarToast(activo ? "Modo vela encendido." : "Modo vela apagado.");
  });
}

function leerModoVelaGuardado() {
  try {
    return localStorage.getItem(CLAVE_MODO_VELA) === "true";
  } catch {
    return false;
  }
}

function guardarModoVela(activo) {
  try {
    localStorage.setItem(CLAVE_MODO_VELA, activo ? "true" : "false");
  } catch {
    return;
  }
}

function aplicarModoVela(activo) {
  document.body.classList.toggle("candle-mode", activo);
  refs.modoVela?.classList.toggle("activo", activo);
  refs.modoVela?.setAttribute("aria-pressed", String(activo));
}

function configurarConstelacion() {
  if (!refs.constelacionFondo) return;

  const fragmento = document.createDocumentFragment();

  CONSTELACION_LINEAS.forEach((linea) => {
    const trazo = document.createElement("span");
    trazo.className = "constellation-line";
    trazo.style.setProperty("--x", `${linea.x}%`);
    trazo.style.setProperty("--y", `${linea.y}%`);
    trazo.style.setProperty("--width", `${linea.width}px`);
    trazo.style.setProperty("--rotation", `${linea.rotation}deg`);
    fragmento.append(trazo);
  });

  CONSTELACION_ESTRELLAS.forEach((estrella) => {
    const punto = document.createElement("span");
    punto.className = `constellation-star${estrella.bright ? " is-bright" : ""}`;
    punto.style.setProperty("--x", `${estrella.x}%`);
    punto.style.setProperty("--y", `${estrella.y}%`);
    punto.style.setProperty("--size", `${estrella.size}px`);
    punto.style.setProperty("--delay", `${estrella.delay}s`);
    fragmento.append(punto);
  });

  refs.constelacionFondo.replaceChildren(fragmento);
  window.addEventListener("pointermove", moverConstelacion, { passive: true });
  document.addEventListener("mouseleave", reiniciarConstelacion);
}

function moverConstelacion(event) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  posicionConstelacion = {
    x: ((event.clientX / window.innerWidth) - 0.5) * 18,
    y: ((event.clientY / window.innerHeight) - 0.5) * 14
  };

  if (animacionConstelacion) return;

  animacionConstelacion = window.requestAnimationFrame(() => {
    refs.constelacionFondo?.style.setProperty("--constellation-x", `${posicionConstelacion.x}px`);
    refs.constelacionFondo?.style.setProperty("--constellation-y", `${posicionConstelacion.y}px`);
    animacionConstelacion = null;
  });
}

function reiniciarConstelacion() {
  refs.constelacionFondo?.style.setProperty("--constellation-x", "0px");
  refs.constelacionFondo?.style.setProperty("--constellation-y", "0px");
}

function configurarAniversariosAutomaticos() {
  actualizarCelebracionAutomatica();
  window.addEventListener("focus", actualizarCelebracionAutomatica);
}

function actualizarCelebracionAutomatica() {
  if (!refs.celebracionAniversario) return;

  const privadaVisible = !refs.zonaPrivada.classList.contains("oculta");
  const celebracion = obtenerCelebracionDeHoy(new Date());

  if (!privadaVisible || !celebracion) {
    ocultarCelebracionAutomatica();
    return;
  }

  refs.celebracionTitulo.textContent = celebracion.titulo;
  refs.celebracionTexto.textContent = celebracion.texto;
  refs.celebracionDetalle.textContent = celebracion.detalle;
  refs.celebracionAniversario.classList.remove("oculta");

  if (leerUltimaCelebracion() === celebracion.id) return;

  guardarUltimaCelebracion(celebracion.id);
  window.setTimeout(() => {
    lanzarLluviaCorazones(42);
    sonidoVictoria();
  }, 700);
}

function ocultarCelebracionAutomatica() {
  refs.celebracionAniversario?.classList.add("oculta");
}

function obtenerCelebracionDeHoy(fecha) {
  const hoy = fechaLocal(fecha);
  const inicio = fechaLocal(FECHA_INICIO);
  if (hoy < inicio) return null;

  const dias = Math.floor((hoy.getTime() - inicio.getTime()) / MS_DIA);
  const meses = mesesDesdeInicio(hoy);
  const esDiaDeMes = hoy.getDate() === FECHA_INICIO.getDate();
  const esAniversarioAnual = esDiaDeMes && hoy.getMonth() === FECHA_INICIO.getMonth();
  const anos = hoy.getFullYear() - FECHA_INICIO.getFullYear();
  const fechaId = claveFecha(hoy);

  if (esAniversarioAnual && anos > 0) {
    return {
      id: `anos-${anos}-${fechaId}`,
      titulo: anos === 1 ? "Hoy cumplimos 1 año" : `Hoy cumplimos ${anos} años`,
      texto: anos === 1
        ? "Un año entero desde aquel 28/08/2024. Y aun así, esto acaba de empezar."
        : `${anos} años desde aquel 28/08/2024. Seguimos eligiéndonos, día a día.`,
      detalle: `${dias} días de David & Anna.`
    };
  }

  if (HITOS_DIAS.includes(dias)) {
    return {
      id: `dias-${dias}-${fechaId}`,
      titulo: `Hoy son ${dias} días de nosotros`,
      texto: "Un número redondo para recordar que todo esto también se construye en días pequeños.",
      detalle: "Desde el 28/08/2024."
    };
  }

  if (esDiaDeMes && meses > 0) {
    return {
      id: `meses-${meses}-${fechaId}`,
      titulo: meses === 1 ? "Hoy cumplimos 1 mes" : `Hoy cumplimos ${meses} meses`,
      texto: "Otro día 28 para mirar atrás, sonreír un poco, y seguir hacia delante juntos.",
      detalle: `${dias} días desde que empezó nuestra historia.`
    };
  }

  return null;
}

function fechaLocal(fecha) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

function claveFecha(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function mesesDesdeInicio(fecha) {
  return ((fecha.getFullYear() - FECHA_INICIO.getFullYear()) * 12) +
    (fecha.getMonth() - FECHA_INICIO.getMonth());
}

function leerUltimaCelebracion() {
  try {
    return localStorage.getItem(CLAVE_ULTIMA_CELEBRACION);
  } catch {
    return null;
  }
}

function guardarUltimaCelebracion(id) {
  try {
    localStorage.setItem(CLAVE_ULTIMA_CELEBRACION, id);
  } catch {
    return;
  }
}

function configurarEstadosAnimo() {
  if (!refs.botonesEstadoAnimo) return;

  refs.botonesEstadoAnimo.replaceChildren();
  ESTADOS_ANIMO.forEach((estado) => {
    const boton = document.createElement("button");
    boton.className = "mood-button";
    boton.type = "button";
    boton.dataset.mood = estado.id;

    const etiqueta = document.createElement("span");
    etiqueta.textContent = estado.etiqueta;

    const detalle = document.createElement("small");
    detalle.textContent = estado.detalle;

    boton.append(etiqueta, detalle);
    refs.botonesEstadoAnimo.append(boton);
  });

  refs.botonesEstadoAnimo.addEventListener("click", async (event) => {
    const boton = event.target.closest("button[data-mood]");
    if (!boton) return;

    const estado = obtenerEstadoAnimo(boton.dataset.mood);
    if (!estado) return;

    await guardarEstadoAnimo(estado);
  });
}

async function guardarEstadoAnimo(estado) {
  if (!auth.currentUser) return;

  try {
    await setDoc(doc(db, COLECCIONES.estadosAnimo, nombreActual()), {
      estado: estado.id,
      etiqueta: estado.etiqueta,
      detalle: estado.detalle,
      fecha: claveFecha(new Date()),
      autorEmail: auth.currentUser.email,
      autorNombre: nombreActual(),
      actualizadoEn: serverTimestamp()
    }, { merge: true });
    mostrarToast(`Estado actualizado: ${estado.etiqueta}.`);
    registrarPulsoVivo(`cambió su estado a ${estado.etiqueta}`);
  } catch (error) {
    mostrarToast("No se pudo guardar el estado de ánimo.");
  }
}

function escucharEstadosAnimo() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.estadosAnimo),
    (snapshot) => {
      const estados = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      cache.set("estadosAnimo", estados);
      pintarEstadosAnimo(estados);
    },
    () => mostrarToast("No se pudo cargar el estado de ánimo.")
  );
  bajasFirestore.push(baja);
}

function pintarEstadosAnimo(estados) {
  if (!refs.listaEstadosAnimo) return;

  const hoy = claveFecha(new Date());
  const porNombre = new Map();
  estados.forEach((item) => {
    const nombre = nombreVisible(item.data);
    if (nombre === "David" || nombre === "Anna") porNombre.set(nombre, item.data);
  });

  refs.listaEstadosAnimo.replaceChildren(
    crearTarjetaEstadoAnimo("David", porNombre.get("David"), hoy),
    crearTarjetaEstadoAnimo("Anna", porNombre.get("Anna"), hoy)
  );

  const propio = porNombre.get(nombreActual());
  const estadoActivo = propio?.fecha === hoy ? propio.estado : "";
  marcarEstadoAnimoActivo(estadoActivo);
}

function crearTarjetaEstadoAnimo(nombre, data, hoy) {
  const article = document.createElement("article");
  article.className = "mood-card";

  const cabecera = document.createElement("div");
  cabecera.className = "mood-card-top";

  const persona = document.createElement("strong");
  persona.textContent = nombre;

  const fecha = document.createElement("span");
  fecha.textContent = data?.fecha === hoy ? "Hoy" : "Sin estado";

  cabecera.append(persona, fecha);

  const estado = document.createElement("p");
  estado.textContent = data?.fecha === hoy ? data.etiqueta || "Estado guardado" : "Aún no ha elegido cómo está hoy.";

  const detalle = document.createElement("small");
  detalle.textContent = data?.fecha === hoy
    ? data.detalle || textoTiempoRelativo(data.actualizadoEn)
    : "Cuando lo elija, aparecerá aquí.";

  article.append(cabecera, estado, detalle);
  return article;
}

function marcarEstadoAnimoActivo(estadoId) {
  refs.botonesEstadoAnimo?.querySelectorAll("[data-mood]").forEach((boton) => {
    boton.classList.toggle("activo", boton.dataset.mood === estadoId);
  });
}

function obtenerEstadoAnimo(id) {
  return ESTADOS_ANIMO.find((estado) => estado.id === id);
}

function escucharPulsoVivo() {
  const baja = onSnapshot(
    doc(db, COLECCIONES.pulsoVivo, "actual"),
    (snapshot) => pintarPulsoVivo(snapshot.exists() ? snapshot.data() : null),
    () => reiniciarPulsoVivo()
  );
  bajasFirestore.push(baja);
}

function pintarPulsoVivo(data) {
  if (!refs.pulsoVivo || !refs.pulsoTexto) return;

  if (!data) {
    reiniciarPulsoVivo();
    return;
  }

  const fecha = fechaDesdeFirestore(data.actualizadoEn);
  const reciente = !fecha || Date.now() - fecha.getTime() < 90000;
  const nombre = nombreVisible(data);
  const accion = data.accion || "dejó una señal";

  refs.pulsoTexto.textContent = `${nombre} ${accion}`;
  refs.pulsoVivo.classList.remove("idle");
  refs.pulsoVivo.classList.toggle("active", reciente);

  window.clearTimeout(temporizadorPulsoVivo);
  if (reciente) {
    temporizadorPulsoVivo = window.setTimeout(() => {
      refs.pulsoVivo?.classList.remove("active");
    }, 8500);
  }
}

function reiniciarPulsoVivo() {
  if (!refs.pulsoVivo || !refs.pulsoTexto) return;

  window.clearTimeout(temporizadorPulsoVivo);
  refs.pulsoTexto.textContent = "Esperando señales";
  refs.pulsoVivo.classList.add("idle");
  refs.pulsoVivo.classList.remove("active");
}

async function registrarPulsoVivo(accion) {
  if (!auth.currentUser) return;

  try {
    await setDoc(doc(db, COLECCIONES.pulsoVivo, "actual"), {
      accion,
      autorEmail: auth.currentUser.email,
      autorNombre: nombreActual(),
      actualizadoEn: serverTimestamp()
    }, { merge: true });
  } catch {
    return;
  }
}

function fechaDesdeFirestore(valor) {
  if (!valor) return null;
  if (typeof valor.toDate === "function") return valor.toDate();
  if (typeof valor.toMillis === "function") return new Date(valor.toMillis());
  if (typeof valor.seconds === "number") return new Date(valor.seconds * 1000);
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function textoTiempoRelativo(valor) {
  const fecha = fechaDesdeFirestore(valor);
  if (!fecha) return "Ahora mismo.";

  const minutos = Math.max(0, Math.round((Date.now() - fecha.getTime()) / 60000));
  if (minutos < 1) return "Ahora mismo.";
  if (minutos === 1) return "Hace 1 minuto.";
  if (minutos < 60) return `Hace ${minutos} minutos.`;

  const horas = Math.round(minutos / 60);
  if (horas === 1) return "Hace 1 hora.";
  return `Hace ${horas} horas.`;
}

function accionPulsoPorClave(clave, verbo) {
  const nombres = {
    recuerdos: "un recuerdo",
    valoraAnna: "algo que valora de Anna",
    valoraDavid: "algo que valora de David",
    secretos: "un pensamiento sincero",
    lugares: "un lugar importante"
  };
  return `${verbo} ${nombres[clave] || "algo en la web"}`;
}

function configurarEasterEgg() {
  const disparador = document.querySelector(".app-topbar h2");
  if (!disparador || !refs.secretoNosotros) return;

  disparador.classList.add("secret-trigger");
  disparador.setAttribute("role", "button");
  disparador.setAttribute("tabindex", "0");
  disparador.setAttribute("aria-label", "Abrir secreto de David y Anna");
  disparador.addEventListener("click", contarLatidoSecreto);
  disparador.addEventListener("dblclick", activarLluviaTitulo);
  disparador.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    contarLatidoSecreto();
  });

  refs.cerrarSecreto?.addEventListener("click", cerrarEasterEgg);
  refs.otraFraseSecreta?.addEventListener("click", mostrarFraseSecreta);
  refs.secretoNosotros.addEventListener("click", (event) => {
    if (event.target === refs.secretoNosotros) cerrarEasterEgg();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !refs.secretoNosotros.classList.contains("oculta")) {
      cerrarEasterEgg();
      return;
    }

    if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) return;
    codigoSecreto = (codigoSecreto + event.key.toLowerCase()).slice(-5);
    if (codigoSecreto.endsWith("anna")) abrirEasterEgg();
  });
}

function contarLatidoSecreto() {
  latidosSecretos += 1;
  window.clearTimeout(temporizadorLatidos);
  temporizadorLatidos = window.setTimeout(() => {
    latidosSecretos = 0;
  }, 1600);

  if (latidosSecretos < 5) return;

  latidosSecretos = 0;
  abrirEasterEgg();
}

function activarLluviaTitulo(event) {
  event.preventDefault();
  latidosSecretos = 0;
  window.clearTimeout(temporizadorLatidos);
  lanzarLluviaCorazones(54);
  mostrarToast("Lluvia de corazones.");
  sonido(523, 0.08, "sine", 0.025);
  window.setTimeout(() => sonido(659, 0.1, "sine", 0.025), 120);
}

function abrirEasterEgg() {
  mostrarFraseSecreta();
  refs.secretoNosotros.classList.remove("oculta");
  document.body.classList.add("secret-open");
  refs.cerrarSecreto?.focus();
  lanzarLatidosSecretos();
}

function cerrarEasterEgg() {
  refs.secretoNosotros.classList.add("oculta");
  document.body.classList.remove("secret-open");
}

function mostrarFraseSecreta() {
  if (!refs.fraseSecreta) return;
  const fraseActual = refs.fraseSecreta.textContent;
  const candidatas = FRASES_SECRETAS.filter((frase) => frase !== fraseActual);
  const frase = candidatas[Math.floor(Math.random() * candidatas.length)] || FRASES_SECRETAS[0];
  refs.fraseSecreta.textContent = frase;
}

function lanzarLatidosSecretos() {
  const total = 14;

  for (let index = 0; index < total; index += 1) {
    const latido = document.createElement("span");
    latido.className = "secret-heart";
    latido.textContent = "♥";
    latido.style.left = `${12 + Math.random() * 76}%`;
    latido.style.animationDelay = `${Math.random() * 0.55}s`;
    latido.style.animationDuration = `${2.2 + Math.random() * 1.2}s`;
    refs.secretoNosotros.append(latido);
    window.setTimeout(() => latido.remove(), 4200);
  }
}

function configurarModoLatido() {
  const disparadores = [
    ...document.querySelectorAll(".hero-heart, .outline-heart, .menu-card, .menu-wide-card")
  ];

  disparadores.forEach((elemento) => {
    elemento.addEventListener("pointerdown", iniciarPulsacionLatido);
    elemento.addEventListener("pointerup", cancelarPulsacionLatido);
    elemento.addEventListener("pointercancel", cancelarPulsacionLatido);
    elemento.addEventListener("pointerleave", cancelarPulsacionLatido);
  });

  document.addEventListener("click", (event) => {
    if (!suprimirClickLatido) return;
    if (event.target.closest(".menu-card, .menu-wide-card, .story-button")) {
      event.preventDefault();
      event.stopPropagation();
    }
    suprimirClickLatido = false;
  }, true);
}

function iniciarPulsacionLatido(event) {
  if (event.pointerType === "mouse" && event.button !== 0) return;

  window.clearTimeout(temporizadorLatido);
  temporizadorLatido = window.setTimeout(() => {
    suprimirClickLatido = true;
    activarModoLatido();
  }, 720);
}

function cancelarPulsacionLatido() {
  window.clearTimeout(temporizadorLatido);
}

function activarModoLatido() {
  document.body.classList.add("heart-mode");
  mostrarToast("Latido activado.");
  lanzarCorazonesCelebracion(18, "heartbeat-spark");
  sonido(392, 0.08, "sine", 0.025);
  window.setTimeout(() => sonido(523, 0.1, "sine", 0.025), 130);

  window.clearTimeout(temporizadorModoLatido);
  temporizadorModoLatido = window.setTimeout(() => {
    document.body.classList.remove("heart-mode");
  }, 4300);
}

function celebrarSuenoCumplido() {
  lanzarCorazonesCelebracion(34, "celebration-heart");
  sonidoVictoria();
}

function lanzarCorazonesCelebracion(total = 28, clase = "celebration-heart") {
  for (let index = 0; index < total; index += 1) {
    const corazon = document.createElement("span");
    corazon.className = clase;
    corazon.textContent = index % 3 === 0 ? "♡" : "♥";
    corazon.style.left = `${6 + Math.random() * 88}%`;
    corazon.style.setProperty("--drift", `${-34 + Math.random() * 68}px`);
    corazon.style.animationDelay = `${Math.random() * 0.42}s`;
    corazon.style.animationDuration = `${2.4 + Math.random() * 1.3}s`;
    document.body.append(corazon);
    window.setTimeout(() => corazon.remove(), 4300);
  }
}

function lanzarLluviaCorazones(total = 46) {
  for (let index = 0; index < total; index += 1) {
    const corazon = document.createElement("span");
    corazon.className = "rain-heart";
    corazon.textContent = index % 4 === 0 ? "\u2661" : "\u2665";
    corazon.style.left = `${4 + Math.random() * 92}%`;
    corazon.style.setProperty("--drift", `${-46 + Math.random() * 92}px`);
    corazon.style.setProperty("--spin", `${-24 + Math.random() * 48}deg`);
    corazon.style.animationDelay = `${Math.random() * 0.8}s`;
    corazon.style.animationDuration = `${3.1 + Math.random() * 1.8}s`;
    document.body.append(corazon);
    window.setTimeout(() => corazon.remove(), 5600);
  }
}

function mensajeErrorAuth(error) {
  if (error?.code === "auth/popup-closed-by-user") {
    return "La ventana de Google se cerró antes de terminar.";
  }

  if (error?.code === "auth/unauthorized-domain") {
    return "Este dominio todavía no está autorizado en Firebase Authentication.";
  }

  return "No se pudo iniciar sesión con Google. Inténtalo de nuevo.";
}

function iniciarContador() {
  actualizarContador();
  intervaloTiempo = window.setInterval(actualizarContador, 1000);
}

function actualizarContador() {
  const diferencia = Math.max(0, Date.now() - FECHA_INICIO.getTime());
  const segundosTotales = Math.floor(diferencia / 1000);
  const dias = Math.floor(segundosTotales / 86400);
  const horas = Math.floor((segundosTotales % 86400) / 3600);
  const minutos = Math.floor((segundosTotales % 3600) / 60);
  const segundos = segundosTotales % 60;

  refs.tiempoFrase.textContent = `Llevamos ${dias.toLocaleString("es-ES")} días eligiéndonos.`;
  refs.tiempoContador.replaceChildren(
    crearCeldaTiempo(dias, "días"),
    crearCeldaTiempo(horas, "horas"),
    crearCeldaTiempo(minutos, "minutos"),
    crearCeldaTiempo(segundos, "segundos")
  );
  actualizarRecuerdoDestacado();
}

function crearCeldaTiempo(valor, etiqueta) {
  const celda = document.createElement("div");
  celda.className = "time-cell";

  const numero = document.createElement("strong");
  numero.textContent = valor.toLocaleString("es-ES");

  const texto = document.createElement("span");
  texto.textContent = etiqueta;

  celda.append(numero, texto);
  return celda;
}

function actualizarRecuerdoDestacado() {
  const recuerdos = cache.get("recuerdos") || [];
  const diaActual = calcularDiaDestacado();
  const restante = calcularTiempoHastaSiguienteDia(diaActual);

  refs.destacadoCuenta.textContent = `Cambia en ${formatearCuentaAtras(restante)}`;

  if (!recuerdos.length) {
    refs.destacadoTitulo.textContent = "Esperando recuerdos";
    refs.destacadoTexto.textContent = "Cuando guardéis recuerdos, aquí aparecerá uno distinto cada día.";
    refs.destacadoAutor.textContent = "David & Anna";
    return;
  }

  const index = diaActual % recuerdos.length;
  const recuerdo = recuerdos[index];
  refs.destacadoTitulo.textContent = recuerdo.data.titulo || `Recuerdo ${index + 1} de ${recuerdos.length}`;
  refs.destacadoTexto.textContent = textoPrincipal(recuerdo.data);
  refs.destacadoAutor.textContent = textoMeta(recuerdo.data) || "David & Anna";
}

function calcularDiaDestacado() {
  return Math.floor(Math.max(0, Date.now() - FECHA_INICIO.getTime()) / MS_DIA);
}

function calcularTiempoHastaSiguienteDia(diaActual) {
  const siguienteCambio = FECHA_INICIO.getTime() + ((diaActual + 1) * MS_DIA);
  return Math.max(0, siguienteCambio - Date.now());
}

function formatearCuentaAtras(ms) {
  const segundosTotales = Math.floor(ms / 1000);
  const horas = Math.floor(segundosTotales / 3600);
  const minutos = Math.floor((segundosTotales % 3600) / 60);
  const segundos = segundosTotales % 60;
  return [horas, minutos, segundos].map((valor) => String(valor).padStart(2, "0")).join(":");
}

function configurarFormulariosTexto() {
  configuracionesTexto.forEach((config) => {
    const form = $(config.formId);
    const input = $(config.inputId);
    const boton = $(config.buttonId);
    const lista = $(config.listId);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const texto = input.value.trim();
      if (!texto) return;

      const idEditando = form.dataset.editando;
      const payload = {
        texto,
        actualizadoEn: serverTimestamp()
      };

      try {
        if (idEditando) {
          await updateDoc(doc(db, config.coleccion, idEditando), payload);
          mostrarToast("Cambios guardados.");
        } else {
          await addDoc(collection(db, config.coleccion), {
            ...payload,
            autorEmail: auth.currentUser.email,
            autorNombre: nombreActual(),
            creadoEn: serverTimestamp()
          });
          mostrarToast("Guardado con cariño.");
        }

        registrarPulsoVivo(accionPulsoPorClave(config.clave, idEditando ? "actualizó" : "guardó"));
        form.reset();
        delete form.dataset.editando;
        boton.textContent = config.guardarTexto;
      } catch (error) {
        mostrarToast("No se pudo guardar. Revisa Firebase y las reglas.");
      }
    });

    lista.addEventListener("click", async (event) => {
      const botonAccion = event.target.closest("button[data-action]");
      if (!botonAccion) return;

      const id = botonAccion.dataset.id;
      const item = obtenerItem(config.clave, id);
      if (!item) return;

      if (botonAccion.dataset.action === "edit") {
        input.value = textoPrincipal(item.data);
        form.dataset.editando = id;
        boton.textContent = config.editarTexto;
        input.focus();
      }

      if (botonAccion.dataset.action === "delete") {
        const confirmado = window.confirm("¿Seguro que queréis borrar esto?");
        if (!confirmado) return;

        try {
          await deleteDoc(doc(db, config.coleccion, id));
          registrarPulsoVivo(accionPulsoPorClave(config.clave, "borró"));
          mostrarToast("Borrado.");
        } catch (error) {
          mostrarToast("No se pudo borrar.");
        }
      }
    });
  });
}

function iniciarSuscripciones() {
  configuracionesTexto.forEach((config) => {
    const baja = onSnapshot(
      collection(db, config.coleccion),
      (snapshot) => {
        const items = snapshot.docs.map((documento) => ({
          id: documento.id,
          data: documento.data()
        }));
        items.sort(ordenarPorCreacionDesc);
        cache.set(config.clave, items);
        pintarItemsTexto(config, items);
        if (config.clave === "recuerdos") actualizarRecuerdoDestacado();
      },
      () => mostrarToast(`No se pudo cargar ${config.coleccion}.`)
    );
    bajasFirestore.push(baja);
  });

  escucharTimeline();
  escucharSuenos();
  escucharViajes();
  escucharPlanesPendientes();
  escucharRuleta();
  escucharPulsoVivo();
  escucharEstadosAnimo();
}

function detenerSuscripciones() {
  bajasFirestore.forEach((baja) => baja());
  bajasFirestore = [];
  cache.clear();
  reiniciarPulsoVivo();
  pintarEstadosAnimo([]);
}

function pintarItemsTexto(config, items) {
  const lista = $(config.listId);
  lista.replaceChildren();

  if (!items.length) {
    lista.append(crearVacio(config.vacio));
    return;
  }

  items.forEach((item) => {
    const article = document.createElement("article");
    article.className = "memory-item";

    const titulo = document.createElement("h3");
    titulo.textContent = config.titulo(item.data);

    const texto = document.createElement("p");
    texto.textContent = textoPrincipal(item.data);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = textoMeta(item.data);

    const acciones = crearAcciones(item.id);
    article.append(titulo, texto, meta, acciones);
    lista.append(article);
  });
}

function configurarTimeline() {
  const form = $("formTimeline");
  const fecha = $("timelineFecha");
  const texto = $("timelineTexto");
  const boton = $("btnTimeline");
  const lista = $("listaTimeline");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fechaValor = fecha.value;
    const textoValor = texto.value.trim();
    if (!fechaValor || !textoValor) return;

    const idEditando = form.dataset.editando;
    const payload = {
      fecha: fechaValor,
      texto: textoValor,
      actualizadoEn: serverTimestamp()
    };

    try {
      if (idEditando) {
        await updateDoc(doc(db, COLECCIONES.timeline, idEditando), payload);
        mostrarToast("Evento actualizado.");
      } else {
        await addDoc(collection(db, COLECCIONES.timeline), {
          ...payload,
          autorEmail: auth.currentUser.email,
          autorNombre: nombreActual(),
          creadoEn: serverTimestamp()
        });
        mostrarToast("Evento guardado.");
      }

      registrarPulsoVivo(idEditando ? "actualizó un evento" : "guardó un evento");
      form.reset();
      delete form.dataset.editando;
      boton.textContent = "Guardar evento";
    } catch (error) {
      mostrarToast("No se pudo guardar el evento.");
    }
  });

  lista.addEventListener("click", async (event) => {
    const botonAccion = event.target.closest("button[data-action]");
    if (!botonAccion) return;

    const id = botonAccion.dataset.id;
    const item = obtenerItem("timeline", id);
    if (!item) return;

    if (botonAccion.dataset.action === "edit") {
      fecha.value = item.data.fecha || "";
      texto.value = textoPrincipal(item.data);
      form.dataset.editando = id;
      boton.textContent = "Guardar cambios";
      fecha.focus();
    }

    if (botonAccion.dataset.action === "delete") {
      const confirmado = window.confirm("¿Seguro que queréis borrar este evento?");
      if (!confirmado) return;

      try {
        await deleteDoc(doc(db, COLECCIONES.timeline, id));
        registrarPulsoVivo("borró un evento");
        mostrarToast("Evento borrado.");
      } catch (error) {
        mostrarToast("No se pudo borrar el evento.");
      }
    }
  });
}

function escucharTimeline() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.timeline),
    (snapshot) => {
      const eventos = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      eventos.sort((a, b) => (a.data.fecha || "").localeCompare(b.data.fecha || ""));
      cache.set("timeline", eventos);
      pintarTimeline(eventos);
    },
    () => mostrarToast("No se pudo cargar la línea temporal.")
  );
  bajasFirestore.push(baja);
}

function pintarTimeline(eventos) {
  const lista = $("listaTimeline");
  lista.replaceChildren();

  if (!eventos.length) {
    lista.append(crearVacio("Todavía no hay eventos en la línea temporal."));
    return;
  }

  eventos.forEach((item) => {
    const article = document.createElement("article");
    article.className = "timeline-item";

    const fecha = document.createElement("span");
    fecha.className = "timeline-date";
    fecha.textContent = formatearFecha(item.data.fecha);

    const texto = document.createElement("p");
    texto.textContent = textoPrincipal(item.data);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = textoMeta(item.data);

    const acciones = crearAcciones(item.id);
    article.append(fecha, texto, meta, acciones);
    lista.append(article);
  });
}

function configurarSuenos() {
  const form = $("formSueno");
  const titulo = $("suenoTitulo");
  const texto = $("suenoTexto");
  const estado = $("suenoEstado");
  const progreso = $("suenoProgreso");
  const boton = $("btnSueno");
  const lista = $("listaSuenos");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const tituloValor = titulo.value.trim();
    const textoValor = texto.value.trim();
    if (!tituloValor || !textoValor) return;

    let progresoValor = normalizarProgreso(progreso.value);
    let estadoValor = estado.value;
    if (estadoValor === "Cumplido") progresoValor = 100;
    if (progresoValor === 100) estadoValor = "Cumplido";

    const idEditando = form.dataset.editando;
    const payload = {
      titulo: tituloValor,
      texto: textoValor,
      estado: estadoValor,
      progreso: progresoValor,
      actualizadoEn: serverTimestamp()
    };

    try {
      if (idEditando) {
        await updateDoc(doc(db, COLECCIONES.suenos, idEditando), payload);
        mostrarToast("Sueño actualizado.");
      } else {
        await addDoc(collection(db, COLECCIONES.suenos), {
          ...payload,
          autorEmail: auth.currentUser.email,
          autorNombre: nombreActual(),
          creadoEn: serverTimestamp()
        });
        mostrarToast("Sueño guardado.");
      }

      if (estadoValor === "Cumplido") {
        celebrarSuenoCumplido();
      }

      registrarPulsoVivo(idEditando ? "actualizó un sueño" : "guardó un sueño");
      form.reset();
      progreso.value = 0;
      estado.value = "Pendiente";
      delete form.dataset.editando;
      boton.textContent = "Guardar sueño";
    } catch (error) {
      mostrarToast("No se pudo guardar el sueño.");
    }
  });

  lista.addEventListener("click", async (event) => {
    const botonAccion = event.target.closest("button[data-action]");
    if (!botonAccion) return;

    const id = botonAccion.dataset.id;
    const item = obtenerItem("suenos", id);
    if (!item) return;

    if (botonAccion.dataset.action === "edit") {
      titulo.value = item.data.titulo || "";
      texto.value = textoPrincipal(item.data);
      estado.value = item.data.estado || "Pendiente";
      progreso.value = normalizarProgreso(item.data.progreso);
      form.dataset.editando = id;
      boton.textContent = "Guardar cambios";
      titulo.focus();
    }

    if (botonAccion.dataset.action === "complete") {
      try {
        await updateDoc(doc(db, COLECCIONES.suenos, id), {
          estado: "Cumplido",
          progreso: 100,
          cumplidoEn: serverTimestamp(),
          actualizadoEn: serverTimestamp()
        });
        registrarPulsoVivo("cumplió un sueño");
        mostrarToast("Sueño cumplido. Qué bonito.");
        celebrarSuenoCumplido();
      } catch (error) {
        mostrarToast("No se pudo actualizar el sueño.");
      }
    }

    if (botonAccion.dataset.action === "delete") {
      const confirmado = window.confirm("¿Seguro que queréis borrar este sueño?");
      if (!confirmado) return;

      try {
        await deleteDoc(doc(db, COLECCIONES.suenos, id));
        registrarPulsoVivo("borró un sueño");
        mostrarToast("Sueño borrado.");
      } catch (error) {
        mostrarToast("No se pudo borrar el sueño.");
      }
    }
  });
}

function escucharSuenos() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.suenos),
    (snapshot) => {
      const suenos = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      suenos.sort(ordenarPorCreacionDesc);
      cache.set("suenos", suenos);
      pintarSuenos(suenos);
    },
    () => mostrarToast("No se pudieron cargar los sueños.")
  );
  bajasFirestore.push(baja);
}

function pintarSuenos(suenos) {
  const lista = $("listaSuenos");
  lista.replaceChildren();

  if (!suenos.length) {
    lista.append(crearVacio("Todavía no hay sueños guardados."));
    return;
  }

  suenos.forEach((item) => {
    const progreso = normalizarProgreso(item.data.progreso);
    const article = document.createElement("article");
    article.className = "dream-card";

    const titulo = document.createElement("h4");
    titulo.textContent = item.data.titulo || "Sueño sin título";

    const texto = document.createElement("p");
    texto.textContent = textoPrincipal(item.data);

    const estado = document.createElement("div");
    estado.className = "status-row";

    const estadoTexto = document.createElement("span");
    estadoTexto.className = "status-pill";
    estadoTexto.textContent = item.data.estado || "Pendiente";

    const meta = document.createElement("span");
    meta.className = "item-meta";
    meta.textContent = textoMeta(item.data);
    estado.append(estadoTexto, meta);

    const barra = document.createElement("div");
    barra.className = "progress-track";

    const relleno = document.createElement("div");
    relleno.className = "progress-fill";
    relleno.style.width = `${progreso}%`;
    barra.append(relleno);

    const progresoTexto = document.createElement("div");
    progresoTexto.className = "progress-label";
    progresoTexto.textContent = `${progreso}% construido`;

    const acciones = crearAcciones(item.id);
    if (progreso < 100) acciones.prepend(crearBotonAccion("Cumplido", "complete", item.id));

    article.append(titulo, texto, estado, barra, progresoTexto, acciones);
    lista.append(article);
  });
}

function configurarViajes() {
  const form = $("formViaje");
  const lugar = $("viajeLugar");
  const nota = $("viajeNota");
  const estado = $("viajeEstado");
  const lat = $("viajeLat");
  const lng = $("viajeLng");
  const boton = $("btnViaje");
  const lista = $("listaViajes");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const lugarValor = lugar.value.trim();
    const notaValor = nota.value.trim();
    if (!lugarValor || !notaValor) return;

    const latValor = Number(lat.value);
    const lngValor = Number(lng.value);
    if (!Number.isFinite(latValor) || !Number.isFinite(lngValor)) {
      mostrarToast("Pulsa en el mapa para colocar el pin del viaje.");
      return;
    }

    const idEditando = form.dataset.editando;
    const payload = {
      lugar: lugarValor,
      texto: notaValor,
      estado: estado.value,
      lat: latValor,
      lng: lngValor,
      actualizadoEn: serverTimestamp()
    };

    try {
      if (idEditando) {
        await updateDoc(doc(db, COLECCIONES.viajes, idEditando), payload);
        mostrarToast("Viaje actualizado.");
      } else {
        await addDoc(collection(db, COLECCIONES.viajes), {
          ...payload,
          autorEmail: auth.currentUser.email,
          autorNombre: nombreActual(),
          creadoEn: serverTimestamp()
        });
        mostrarToast("Viaje guardado.");
      }

      form.reset();
      estado.value = "Soñado";
      registrarPulsoVivo(idEditando ? "actualizó un viaje" : "guardó un viaje");
      limpiarPinSeleccionado();
      delete form.dataset.editando;
      boton.textContent = "Guardar viaje";
    } catch (error) {
      mostrarToast("No se pudo guardar el viaje.");
    }
  });

  lista.addEventListener("click", async (event) => {
    const botonAccion = event.target.closest("button[data-action]");
    if (!botonAccion) return;

    const id = botonAccion.dataset.id;
    const item = obtenerItem("viajes", id);
    if (!item) return;

    if (botonAccion.dataset.action === "edit") {
      lugar.value = item.data.lugar || "";
      nota.value = textoPrincipal(item.data);
      estado.value = item.data.estado || "Soñado";
      if (tieneCoordenadas(item.data)) {
        seleccionarPinViaje(Number(item.data.lat), Number(item.data.lng), item.data.lugar || "Viaje");
      } else {
        limpiarPinSeleccionado();
      }
      form.dataset.editando = id;
      boton.textContent = "Guardar cambios";
      lugar.focus();
    }

    if (botonAccion.dataset.action === "visited") {
      try {
        await updateDoc(doc(db, COLECCIONES.viajes, id), {
          estado: "Visitado",
          visitadoEn: serverTimestamp(),
          actualizadoEn: serverTimestamp()
        });
        registrarPulsoVivo("marcó un viaje como visitado");
        mostrarToast("Viaje marcado como visitado.");
      } catch (error) {
        mostrarToast("No se pudo actualizar el viaje.");
      }
    }

    if (botonAccion.dataset.action === "delete") {
      const confirmado = window.confirm("¿Seguro que queréis borrar este viaje?");
      if (!confirmado) return;

      try {
        await deleteDoc(doc(db, COLECCIONES.viajes, id));
        registrarPulsoVivo("borró un viaje");
        mostrarToast("Viaje borrado.");
      } catch (error) {
        mostrarToast("No se pudo borrar el viaje.");
      }
    }
  });
}

function escucharViajes() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.viajes),
    (snapshot) => {
      const viajes = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      viajes.sort(ordenarPorCreacionDesc);
      cache.set("viajes", viajes);
      pintarViajes(viajes);
      pintarPinesViajes(viajes);
    },
    () => mostrarToast("No se pudieron cargar los viajes.")
  );
  bajasFirestore.push(baja);
}

function pintarViajes(viajes) {
  const lista = $("listaViajes");
  lista.replaceChildren();

  if (!viajes.length) {
    lista.append(crearVacio("Todavía no hay viajes soñados."));
    return;
  }

  viajes.forEach((item) => {
    const article = document.createElement("article");
    article.className = "travel-card";

    const titulo = document.createElement("h4");
    titulo.textContent = item.data.lugar || "Lugar pendiente";

    const texto = document.createElement("p");
    texto.textContent = textoPrincipal(item.data);

    const estado = document.createElement("div");
    estado.className = "status-row";

    const estadoTexto = document.createElement("span");
    estadoTexto.className = "status-pill";
    estadoTexto.textContent = item.data.estado || "Soñado";

    const pin = document.createElement("span");
    pin.className = "status-pill pin-pill";
    pin.textContent = tieneCoordenadas(item.data) ? "Pin guardado" : "Sin pin";

    const meta = document.createElement("span");
    meta.className = "item-meta";
    meta.textContent = textoMeta(item.data);
    estado.append(estadoTexto, pin, meta);

    const acciones = crearAcciones(item.id);
    if (item.data.estado !== "Visitado") acciones.prepend(crearBotonAccion("Visitado", "visited", item.id));

    article.append(titulo, texto, estado, acciones);
    lista.append(article);
  });
}

function prepararMapaViajes() {
  if (!refs.mapaViajes) return;
  iniciarMapaAlternativo();
  pintarPinesViajes(cache.get("viajes") || []);
}

function seleccionarPinViaje(lat, lng, nombre = "Nuevo viaje") {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

  refs.viajeLat.value = lat.toFixed(6);
  refs.viajeLng.value = lng.toFixed(6);
  refs.mapaViajesEstado.textContent = `Pin seleccionado: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  if (mapaViajesFallback) {
    pintarPinSeleccionadoAlternativo(lat, lng, nombre);
    return;
  }

  if (!window.L || !mapaViajes) return;

  const L = window.L;
  if (!marcadorViajeSeleccionado) {
    marcadorViajeSeleccionado = L.marker([lat, lng], {
      icon: crearIconoViaje("travel-pin-selected"),
      zIndexOffset: 800
    }).addTo(mapaViajes);
  }

  marcadorViajeSeleccionado
    .setLatLng([lat, lng])
    .bindPopup(escaparHtml(nombre));

  mapaViajes.setView([lat, lng], Math.max(mapaViajes.getZoom(), 6));
}

function limpiarPinSeleccionado() {
  refs.viajeLat.value = "";
  refs.viajeLng.value = "";
  refs.mapaViajesEstado.textContent = "Pulsa en el mapa para colocar el pin del viaje.";

  if (mapaViajesFallback) {
    refs.mapaViajes.querySelector(".fallback-pin-selected")?.remove();
    return;
  }

  if (marcadorViajeSeleccionado && mapaViajes) {
    marcadorViajeSeleccionado.removeFrom(mapaViajes);
  }

  marcadorViajeSeleccionado = null;
}

function pintarPinesViajes(viajes) {
  if (mapaViajesFallback) {
    pintarPinesViajesAlternativo(viajes);
    return;
  }

  if (!window.L || !mapaViajes || !capaPinesViajes) return;

  const L = window.L;
  capaPinesViajes.clearLayers();

  const puntos = viajes.filter((item) => tieneCoordenadas(item.data));
  puntos.forEach((item) => {
    const lat = Number(item.data.lat);
    const lng = Number(item.data.lng);
    const titulo = escaparHtml(item.data.lugar || "Viaje");
    const estado = escaparHtml(item.data.estado || "Soñado");
    const texto = escaparHtml(textoPrincipal(item.data));

    L.marker([lat, lng], {
      icon: crearIconoViaje("travel-pin-saved")
    })
      .addTo(capaPinesViajes)
      .bindPopup(`<strong>${titulo}</strong><span>${estado}</span><p>${texto}</p>`);
  });

  if (!puntos.length) return;

  const limites = L.latLngBounds(puntos.map((item) => [Number(item.data.lat), Number(item.data.lng)]));
  mapaViajes.fitBounds(limites.pad(0.22), {
    animate: false,
    maxZoom: 6
  });
}

function tieneCoordenadas(data) {
  return Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lng));
}

function iniciarMapaAlternativo() {
  if (!refs.mapaViajes || mapaViajesFallback) return;

  mapaViajesFallback = true;
  refs.mapaViajes.classList.add("tile-map");
  refs.mapaViajes.innerHTML = `
    <div class="travel-tile-layer" aria-hidden="true"></div>
    <div class="fallback-map-layer" aria-hidden="true"></div>
    <div class="travel-map-controls" aria-label="Controles del mapa">
      <button type="button" data-map-action="zoom-in" aria-label="Ampliar mapa">+</button>
      <button type="button" data-map-action="zoom-out" aria-label="Reducir mapa">-</button>
    </div>
    <button class="pin-mode-button" type="button" data-map-action="pin-mode">Colocar pin</button>
    <div class="map-attribution" aria-hidden="true">© OpenStreetMap</div>
  `;
  refs.mapaViajes.addEventListener("click", manejarClickMapaAlternativo);
  refs.mapaViajes.addEventListener("pointerdown", iniciarArrastreMapaViajes);
  refs.mapaViajes.addEventListener("pointermove", moverArrastreMapaViajes);
  refs.mapaViajes.addEventListener("pointerup", terminarArrastreMapaViajes);
  refs.mapaViajes.addEventListener("pointercancel", terminarArrastreMapaViajes);
  refs.mapaViajesEstado.textContent = "Puedes ampliar, reducir y arrastrar el mapa. Pulsa Colocar pin para guardar un sitio.";
  renderizarMapaViajes();
  pintarPinesViajes(cache.get("viajes") || []);
}

function manejarClickMapaAlternativo(event) {
  const accion = event.target.closest("[data-map-action]")?.dataset.mapAction;
  if (accion) {
    manejarAccionMapaViajes(accion);
    return;
  }

  if (event.target.closest(".fallback-pin")) return;
  if (arrastreMapaViajes?.movido) return;
  if (!modoColocarPinViaje) return;

  const rect = refs.mapaViajes.getBoundingClientRect();
  const { lat, lng } = coordenadasDesdePixel(event.clientX - rect.left, event.clientY - rect.top);
  modoColocarPinViaje = false;
  refs.mapaViajes.classList.remove("placing-pin");
  seleccionarPinViaje(lat, lng);
}

function pintarPinSeleccionadoAlternativo(lat, lng, nombre = "Nuevo viaje") {
  refs.mapaViajes.querySelector(".fallback-pin-selected")?.remove();
  refs.mapaViajes.querySelector(".fallback-map-layer")?.append(
    crearPinAlternativo(lat, lng, nombre, "fallback-pin-selected")
  );
}

function pintarPinesViajesAlternativo(viajes) {
  const capa = refs.mapaViajes.querySelector(".fallback-map-layer");
  if (!capa) return;

  capa.querySelectorAll(".fallback-pin-saved").forEach((pin) => pin.remove());

  viajes
    .filter((item) => tieneCoordenadas(item.data))
    .forEach((item) => {
      capa.append(crearPinAlternativo(
        Number(item.data.lat),
        Number(item.data.lng),
        item.data.lugar || "Viaje",
        "fallback-pin-saved"
      ));
    });
}

function manejarAccionMapaViajes(accion) {
  if (accion === "zoom-in") {
    cambiarZoomMapaViajes(1);
  }

  if (accion === "zoom-out") {
    cambiarZoomMapaViajes(-1);
  }

  if (accion === "pin-mode") {
    modoColocarPinViaje = !modoColocarPinViaje;
    refs.mapaViajes.classList.toggle("placing-pin", modoColocarPinViaje);
    refs.mapaViajesEstado.textContent = modoColocarPinViaje
      ? "Ahora pulsa el punto exacto del mapa donde queréis guardar el viaje."
      : "Puedes ampliar, reducir y arrastrar el mapa. Pulsa Colocar pin para guardar un sitio.";
  }
}

function cambiarZoomMapaViajes(delta) {
  const nuevoZoom = Math.min(
    ESTADO_MAPA_VIAJES.maxZoom,
    Math.max(ESTADO_MAPA_VIAJES.minZoom, ESTADO_MAPA_VIAJES.zoom + delta)
  );

  if (nuevoZoom === ESTADO_MAPA_VIAJES.zoom) return;

  ESTADO_MAPA_VIAJES.zoom = nuevoZoom;
  renderizarMapaViajes();
}

function iniciarArrastreMapaViajes(event) {
  if (event.target.closest("[data-map-action], .fallback-pin")) return;

  arrastreMapaViajes = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    movido: false,
    centro: proyectarCoordenadas(ESTADO_MAPA_VIAJES.lat, ESTADO_MAPA_VIAJES.lng)
  };
  refs.mapaViajes.setPointerCapture?.(event.pointerId);
}

function moverArrastreMapaViajes(event) {
  if (!arrastreMapaViajes || arrastreMapaViajes.id !== event.pointerId) return;

  const dx = event.clientX - arrastreMapaViajes.x;
  const dy = event.clientY - arrastreMapaViajes.y;
  if (Math.abs(dx) + Math.abs(dy) < 4) return;

  arrastreMapaViajes.movido = true;
  const nuevoCentro = coordenadasDesdeMundo(
    arrastreMapaViajes.centro.x - dx,
    arrastreMapaViajes.centro.y - dy
  );
  ESTADO_MAPA_VIAJES.lat = nuevoCentro.lat;
  ESTADO_MAPA_VIAJES.lng = nuevoCentro.lng;
  renderizarMapaViajes();
}

function terminarArrastreMapaViajes(event) {
  if (!arrastreMapaViajes || arrastreMapaViajes.id !== event.pointerId) return;
  refs.mapaViajes.releasePointerCapture?.(event.pointerId);
  window.setTimeout(() => {
    arrastreMapaViajes = null;
  }, 0);
}

function renderizarMapaViajes() {
  const capa = refs.mapaViajes.querySelector(".travel-tile-layer");
  if (!capa) return;

  const rect = refs.mapaViajes.getBoundingClientRect();
  const ancho = Math.max(1, rect.width);
  const alto = Math.max(1, rect.height);
  const centro = proyectarCoordenadas(ESTADO_MAPA_VIAJES.lat, ESTADO_MAPA_VIAJES.lng);
  const origen = {
    x: centro.x - ancho / 2,
    y: centro.y - alto / 2
  };
  const tileSize = ESTADO_MAPA_VIAJES.tileSize;
  const cantidadTiles = 2 ** ESTADO_MAPA_VIAJES.zoom;
  const inicioX = Math.floor(origen.x / tileSize);
  const finX = Math.floor((origen.x + ancho) / tileSize);
  const inicioY = Math.max(0, Math.floor(origen.y / tileSize));
  const finY = Math.min(cantidadTiles - 1, Math.floor((origen.y + alto) / tileSize));

  capa.replaceChildren();

  for (let tileX = inicioX; tileX <= finX; tileX += 1) {
    for (let tileY = inicioY; tileY <= finY; tileY += 1) {
      const imagen = document.createElement("img");
      const tileXNormalizado = ((tileX % cantidadTiles) + cantidadTiles) % cantidadTiles;
      imagen.className = "travel-tile";
      imagen.alt = "";
      imagen.draggable = false;
      imagen.src = `https://tile.openstreetmap.org/${ESTADO_MAPA_VIAJES.zoom}/${tileXNormalizado}/${tileY}.png`;
      imagen.style.left = `${Math.round(tileX * tileSize - origen.x)}px`;
      imagen.style.top = `${Math.round(tileY * tileSize - origen.y)}px`;
      capa.append(imagen);
    }
  }

  pintarPinesViajesAlternativo(cache.get("viajes") || []);

  const latSeleccionada = Number(refs.viajeLat.value);
  const lngSeleccionada = Number(refs.viajeLng.value);
  if (Number.isFinite(latSeleccionada) && Number.isFinite(lngSeleccionada)) {
    pintarPinSeleccionadoAlternativo(latSeleccionada, lngSeleccionada);
  }
}

function crearPinAlternativo(lat, lng, titulo, clase) {
  const { x, y } = pixelDesdeCoordenadas(lat, lng);
  const pin = document.createElement("span");
  pin.className = `fallback-pin ${clase}`;
  pin.style.left = `${x}px`;
  pin.style.top = `${y}px`;
  pin.title = titulo;
  pin.textContent = " ";
  return pin;
}

function pixelDesdeCoordenadas(lat, lng) {
  const rect = refs.mapaViajes.getBoundingClientRect();
  const centro = proyectarCoordenadas(ESTADO_MAPA_VIAJES.lat, ESTADO_MAPA_VIAJES.lng);
  const punto = proyectarCoordenadas(lat, lng);
  return {
    x: punto.x - centro.x + rect.width / 2,
    y: punto.y - centro.y + rect.height / 2
  };
}

function coordenadasDesdePixel(x, y) {
  const rect = refs.mapaViajes.getBoundingClientRect();
  const centro = proyectarCoordenadas(ESTADO_MAPA_VIAJES.lat, ESTADO_MAPA_VIAJES.lng);
  return coordenadasDesdeMundo(
    centro.x - rect.width / 2 + x,
    centro.y - rect.height / 2 + y
  );
}

function proyectarCoordenadas(lat, lng) {
  const escala = ESTADO_MAPA_VIAJES.tileSize * (2 ** ESTADO_MAPA_VIAJES.zoom);
  const latLimitada = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const seno = Math.sin(latLimitada * Math.PI / 180);
  return {
    x: ((lng + 180) / 360) * escala,
    y: (0.5 - Math.log((1 + seno) / (1 - seno)) / (4 * Math.PI)) * escala
  };
}

function coordenadasDesdeMundo(x, y) {
  const escala = ESTADO_MAPA_VIAJES.tileSize * (2 ** ESTADO_MAPA_VIAJES.zoom);
  const lng = (x / escala) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / escala;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return {
    lat: Math.max(-85.05112878, Math.min(85.05112878, lat)),
    lng: ((lng + 540) % 360) - 180
  };
}

function crearIconoViaje(clase) {
  return window.L.divIcon({
    className: `travel-pin ${clase}`,
    html: "<span></span>",
    iconSize: [34, 42],
    iconAnchor: [17, 38],
    popupAnchor: [0, -34]
  });
}

function configurarPlanesPendientes() {
  const form = $("formPlanPendiente");
  const titulo = $("planPendienteTitulo");
  const texto = $("planPendienteTexto");
  const prioridad = $("planPendientePrioridad");
  const estado = $("planPendienteEstado");
  const boton = $("btnPlanPendiente");
  const lista = $("listaPlanesPendientes");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const tituloValor = titulo.value.trim();
    const textoValor = texto.value.trim();
    if (!tituloValor || !textoValor) return;

    const idEditando = form.dataset.editando;
    const payload = {
      titulo: tituloValor,
      texto: textoValor,
      prioridad: prioridad.value,
      estado: estado.value,
      actualizadoEn: serverTimestamp()
    };

    try {
      if (idEditando) {
        await updateDoc(doc(db, COLECCIONES.planesPendientes, idEditando), payload);
        mostrarToast("Plan pendiente actualizado.");
      } else {
        await addDoc(collection(db, COLECCIONES.planesPendientes), {
          ...payload,
          autorEmail: auth.currentUser.email,
          autorNombre: nombreActual(),
          creadoEn: serverTimestamp()
        });
        mostrarToast("Plan pendiente guardado.");
      }

      registrarPulsoVivo(idEditando ? "actualizo un plan pendiente" : "guardo un plan pendiente");
      form.reset();
      prioridad.value = "Media";
      estado.value = "Pendiente";
      delete form.dataset.editando;
      boton.textContent = "Guardar plan pendiente";
    } catch (error) {
      mostrarToast("No se pudo guardar el plan pendiente.");
    }
  });

  lista.addEventListener("click", async (event) => {
    const botonAccion = event.target.closest("button[data-action]");
    if (!botonAccion) return;

    const id = botonAccion.dataset.id;
    const item = obtenerItem("planesPendientes", id);
    if (!item) return;

    if (botonAccion.dataset.action === "edit") {
      titulo.value = item.data.titulo || "";
      texto.value = textoPrincipal(item.data);
      prioridad.value = item.data.prioridad || "Media";
      estado.value = item.data.estado || "Pendiente";
      form.dataset.editando = id;
      boton.textContent = "Guardar cambios";
      titulo.focus();
    }

    if (botonAccion.dataset.action === "done") {
      try {
        await updateDoc(doc(db, COLECCIONES.planesPendientes, id), {
          estado: "Hecho",
          completadoEn: serverTimestamp(),
          actualizadoEn: serverTimestamp()
        });
        registrarPulsoVivo("marco un plan pendiente como hecho");
        mostrarToast("Plan marcado como hecho.");
      } catch (error) {
        mostrarToast("No se pudo actualizar el plan.");
      }
    }

    if (botonAccion.dataset.action === "delete") {
      const confirmado = window.confirm("Seguro que quereis borrar este plan pendiente?");
      if (!confirmado) return;

      try {
        await deleteDoc(doc(db, COLECCIONES.planesPendientes, id));
        registrarPulsoVivo("borro un plan pendiente");
        mostrarToast("Plan pendiente borrado.");
      } catch (error) {
        mostrarToast("No se pudo borrar el plan pendiente.");
      }
    }
  });
}

function escucharPlanesPendientes() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.planesPendientes),
    (snapshot) => {
      const planes = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      planes.sort(ordenarPlanesPendientes);
      cache.set("planesPendientes", planes);
      pintarPlanesPendientes(planes);
    },
    () => mostrarToast("No se pudieron cargar los planes pendientes.")
  );
  bajasFirestore.push(baja);
}

function pintarPlanesPendientes(planes) {
  const lista = $("listaPlanesPendientes");
  lista.replaceChildren();

  if (!planes.length) {
    lista.append(crearVacio("Todavia no hay planes pendientes."));
    return;
  }

  planes.forEach((item) => {
    const article = document.createElement("article");
    article.className = `pending-item ${item.data.estado === "Hecho" ? "is-done" : ""}`;

    const cabecera = document.createElement("div");
    cabecera.className = "pending-top";

    const titulo = document.createElement("h3");
    titulo.textContent = item.data.titulo || "Plan pendiente";

    const etiquetas = document.createElement("div");
    etiquetas.className = "pending-tags";
    etiquetas.append(
      crearEtiquetaPlan(item.data.prioridad || "Media", "priority"),
      crearEtiquetaPlan(item.data.estado || "Pendiente", "status")
    );

    cabecera.append(titulo, etiquetas);

    const texto = document.createElement("p");
    texto.textContent = textoPrincipal(item.data);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = textoMeta(item.data);

    const acciones = crearAcciones(item.id);
    if (item.data.estado !== "Hecho") {
      acciones.prepend(crearBotonAccion("Hecho", "done", item.id));
    }

    article.append(cabecera, texto, meta, acciones);
    lista.append(article);
  });
}

function crearEtiquetaPlan(texto, tipo) {
  const etiqueta = document.createElement("span");
  etiqueta.className = `pending-tag ${tipo}`;
  etiqueta.textContent = texto;
  return etiqueta;
}

function ordenarPlanesPendientes(a, b) {
  const estadoA = a.data.estado === "Hecho" ? 1 : 0;
  const estadoB = b.data.estado === "Hecho" ? 1 : 0;
  if (estadoA !== estadoB) return estadoA - estadoB;

  const prioridad = { Alta: 0, Media: 1, Baja: 2 };
  const prioridadA = prioridad[a.data.prioridad] ?? 1;
  const prioridadB = prioridad[b.data.prioridad] ?? 1;
  if (prioridadA !== prioridadB) return prioridadA - prioridadB;

  return ordenarPorCreacionDesc(a, b);
}

function configurarRuleta() {
  const form = $("formRuleta");
  const input = $("planTexto");
  const boton = $("btnRuletaGuardar");
  const lista = $("listaRuleta");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const texto = input.value.trim();
    if (!texto) return;

    const idEditando = form.dataset.editando;
    const payload = {
      texto,
      actualizadoEn: serverTimestamp()
    };

    try {
      if (idEditando) {
        await updateDoc(doc(db, COLECCIONES.ruleta, idEditando), payload);
        mostrarToast("Plan actualizado.");
      } else {
        await addDoc(collection(db, COLECCIONES.ruleta), {
          ...payload,
          autorEmail: auth.currentUser.email,
          autorNombre: nombreActual(),
          creadoEn: serverTimestamp()
        });
        mostrarToast("Plan añadido.");
      }

      registrarPulsoVivo(idEditando ? "actualizó un plan" : "guardó un plan");
      form.reset();
      delete form.dataset.editando;
      boton.textContent = "Guardar plan";
    } catch (error) {
      mostrarToast("No se pudo guardar el plan.");
    }
  });

  lista.addEventListener("click", async (event) => {
    const botonAccion = event.target.closest("button[data-action]");
    if (!botonAccion) return;

    const id = botonAccion.dataset.id;
    const item = obtenerItem("ruleta", id);
    if (!item) return;

    if (botonAccion.dataset.action === "edit") {
      input.value = textoPrincipal(item.data);
      form.dataset.editando = id;
      boton.textContent = "Guardar cambios";
      input.focus();
    }

    if (botonAccion.dataset.action === "delete") {
      const confirmado = window.confirm("¿Seguro que queréis borrar este plan?");
      if (!confirmado) return;

      try {
        await deleteDoc(doc(db, COLECCIONES.ruleta, id));
        registrarPulsoVivo("borró un plan");
        mostrarToast("Plan borrado.");
      } catch (error) {
        mostrarToast("No se pudo borrar el plan.");
      }
    }
  });

  refs.girarRuleta.addEventListener("click", girarRuleta);
}

function escucharRuleta() {
  const baja = onSnapshot(
    collection(db, COLECCIONES.ruleta),
    (snapshot) => {
      const planes = snapshot.docs.map((documento) => ({
        id: documento.id,
        data: documento.data()
      }));
      planes.sort(ordenarPorCreacionDesc);
      cache.set("ruleta", planes);
      ruletaActual = planes;
      pintarRuleta(planes);
    },
    () => mostrarToast("No se pudieron cargar los planes.")
  );
  bajasFirestore.push(baja);
}

function pintarRuleta(planes) {
  const lista = $("listaRuleta");
  lista.replaceChildren();

  if (!planes.length) {
    refs.ruletaRueda.style.background = "conic-gradient(#d9b56f 0deg 180deg, #2f7d58 180deg 360deg)";
    refs.resultadoRuleta.textContent = "Añadid planes y girad la ruleta.";
    lista.append(crearVacio("Todavía no hay planes en la ruleta."));
    return;
  }

  const grados = 360 / planes.length;
  const partes = planes.map((_, index) => {
    const inicio = index * grados;
    const fin = (index + 1) * grados;
    return `${COLORES_RULETA[index % COLORES_RULETA.length]} ${inicio}deg ${fin}deg`;
  });
  refs.ruletaRueda.style.background = `conic-gradient(${partes.join(", ")})`;

  planes.forEach((item, index) => {
    const fila = document.createElement("article");
    fila.className = "legend-item";

    const color = document.createElement("span");
    color.className = "legend-color";
    color.style.background = COLORES_RULETA[index % COLORES_RULETA.length];

    const texto = document.createElement("span");
    texto.textContent = textoPrincipal(item.data);

    const acciones = crearAcciones(item.id);
    fila.append(color, texto, acciones);
    lista.append(fila);
  });
}

function girarRuleta() {
  if (ruletaGirando || !ruletaActual.length) {
    if (!ruletaActual.length) mostrarToast("Añadid algún plan antes de girar.");
    return;
  }

  const ganadorIndex = Math.floor(Math.random() * ruletaActual.length);
  const gradosPorPlan = 360 / ruletaActual.length;
  const centroGanador = ganadorIndex * gradosPorPlan + gradosPorPlan / 2;
  const normalActual = ((rotacionRuleta % 360) + 360) % 360;
  const normalObjetivo = (360 - centroGanador) % 360;
  const avance = (normalObjetivo - normalActual + 360) % 360;
  const vueltas = 5 + Math.floor(Math.random() * 3);
  const rotacionFinal = rotacionRuleta + vueltas * 360 + avance;
  const ganador = textoPrincipal(ruletaActual[ganadorIndex].data);

  ruletaGirando = true;
  refs.girarRuleta.disabled = true;
  refs.resultadoRuleta.textContent = "Girando...";
  reproducirTics();

  refs.ruletaRueda.style.transform = `rotate(${rotacionFinal}deg)`;
  rotacionRuleta = rotacionFinal;

  window.setTimeout(() => {
    ruletaGirando = false;
    refs.girarRuleta.disabled = false;
    refs.resultadoRuleta.textContent = `Plan ganador: ${ganador}`;
    sonidoVictoria();
  }, 4300);
}

function reproducirTics() {
  let ticks = 0;
  const intervalo = window.setInterval(() => {
    sonido(740, 0.035, "square", 0.025);
    ticks += 1;
    if (ticks > 36) window.clearInterval(intervalo);
  }, 105);
}

function sonidoVictoria() {
  sonido(523, 0.12, "sine", 0.05);
  window.setTimeout(() => sonido(659, 0.12, "sine", 0.05), 130);
  window.setTimeout(() => sonido(784, 0.18, "sine", 0.05), 260);
}

function sonido(frecuencia, duracion, tipo, volumen) {
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscilador = audioContext.createOscillator();
    const ganancia = audioContext.createGain();
    oscilador.type = tipo;
    oscilador.frequency.value = frecuencia;
    ganancia.gain.value = volumen;
    oscilador.connect(ganancia);
    ganancia.connect(audioContext.destination);
    oscilador.start();
    ganancia.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duracion);
    oscilador.stop(audioContext.currentTime + duracion);
  } catch (error) {
    // El sonido es decorativo: si el navegador lo bloquea, la ruleta sigue funcionando.
  }
}

function prepararImagenesLocales() {
  prepararImagenesDeGaleria();
  prepararGaleriaRapida();
  prepararQrPlaylist();
}

async function prepararImagenesDeGaleria() {
  const figuras = Array.from(refs.galeriaFotos.querySelectorAll(".polaroid"));
  let visibles = 0;

  await Promise.all(figuras.map(async (figura) => {
    const imagen = figura.querySelector("img");
    const ruta = imagen.dataset.src;

    if (ruta && await archivoDisponible(ruta)) {
      imagen.src = ruta;
      visibles += 1;
    } else {
      figura.remove();
    }
  }));

  if (visibles === 0) {
    refs.fotosVacio.classList.remove("oculta");
  }
}

async function prepararGaleriaRapida() {
  if (!refs.galeriaRapida) return;

  const imagenes = Array.from(refs.galeriaRapida.querySelectorAll("img"));
  let visibles = 0;

  await Promise.all(imagenes.map(async (imagen) => {
    const ruta = imagen.dataset.src;

    if (ruta && await archivoDisponible(ruta)) {
      imagen.src = ruta;
      visibles += 1;
    } else {
      imagen.remove();
    }
  }));

  if (visibles === 0 && refs.galeriaRapidaVacia) {
    refs.galeriaRapidaVacia.classList.remove("oculta");
    return;
  }

  if (visibles > 0) {
    refs.galeriaRapida.classList.remove("oculta");
    refs.galeriaPreview?.classList.add("oculta");
  }
}

async function prepararQrPlaylist() {
  const ruta = refs.spotifyQr.dataset.src;

  if (ruta && await archivoDisponible(ruta)) {
    refs.spotifyQr.src = ruta;
  } else {
    refs.spotifyQr.classList.add("oculta");
    refs.qrVacio.classList.remove("oculta");
  }
}

async function archivoDisponible(ruta) {
  try {
    let respuesta = await fetch(ruta, { method: "HEAD", cache: "no-store" });
    if (respuesta.status === 405) {
      respuesta = await fetch(ruta, { method: "GET", cache: "no-store" });
    }
    return respuesta.ok;
  } catch (error) {
    return false;
  }
}

function textoPrincipal(data) {
  return data.texto || data.mensaje || data.contenido || data.carta || "";
}

function textoMeta(data) {
  const autor = nombreVisible(data);
  const fecha = fechaDesdeTimestamp(data.creadoEn);
  return fecha ? `${autor} · ${fecha}` : autor;
}

function fechaDesdeTimestamp(timestamp) {
  if (!timestamp?.toDate) return "";
  return timestamp.toDate().toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function formatearFecha(valor) {
  if (!valor) return "Sin fecha";
  const [year, month, day] = valor.split("-").map(Number);
  const fecha = new Date(year, month - 1, day);
  return fecha.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function ordenarPorCreacionDesc(a, b) {
  const fechaA = a.data.creadoEn?.toMillis?.() || 0;
  const fechaB = b.data.creadoEn?.toMillis?.() || 0;
  return fechaB - fechaA;
}

function normalizarProgreso(valor) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return 0;
  return Math.min(100, Math.max(0, Math.round(numero)));
}

function escaparHtml(valor) {
  return String(valor)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function crearBotonAccion(texto, accion, id) {
  const boton = document.createElement("button");
  boton.className = "mini-button";
  boton.type = "button";
  boton.dataset.action = accion;
  boton.dataset.id = id;
  boton.textContent = texto;
  return boton;
}

function crearAcciones(id) {
  const acciones = document.createElement("div");
  acciones.className = "actions";

  const editar = document.createElement("button");
  editar.className = "mini-button";
  editar.type = "button";
  editar.dataset.action = "edit";
  editar.dataset.id = id;
  editar.textContent = "Editar";

  const borrar = document.createElement("button");
  borrar.className = "mini-button danger";
  borrar.type = "button";
  borrar.dataset.action = "delete";
  borrar.dataset.id = id;
  borrar.textContent = "Borrar";

  acciones.append(editar, borrar);
  return acciones;
}

function crearVacio(texto) {
  const vacio = document.createElement("div");
  vacio.className = "empty-state";
  vacio.textContent = texto;
  return vacio;
}

function obtenerItem(clave, id) {
  return (cache.get(clave) || []).find((item) => item.id === id);
}

window.addEventListener("beforeunload", () => {
  detenerSuscripciones();
  if (intervaloTiempo) window.clearInterval(intervaloTiempo);
});
