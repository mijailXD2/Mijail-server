"use strict";
const CONFIG_URLS = [
  "./config.json",
  "https://raw.githubusercontent.com/mijailXD2/Mijail-server/main/Config.json",
  "https://cdn.jsdelivr.net/gh/mijailXD2/Mijail-server@main/Config.json"
];
const LS_SERVER = "liwa_server_url";
let SERVER_URL = "";
let CONFIG_ACTUAL = null;
let deferredInstallPrompt = null;
let alFallarServidor = null;

function prefiereMovimientoReducido() {
  try {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) {
    return false;
  }
}

function apiUrl(path) {
  return SERVER_URL + path;
}

function mediaUrl(path) {
  let limpio = String(path == null ? "" : path).replace(/^\/+/, "");
  return SERVER_URL + "/" + encodeURI(limpio).replace(/#/g, "%23");
}

async function descargarConfig(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const sep = url.indexOf("?") >= 0 ? "&" : "?";
    const r = await fetch(url + sep + "t=" + Date.now(), { cache: "no-store", signal: ctrl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const cfg = await r.json();
    const server = String((cfg && cfg.server_url) || "").trim().replace(/\/+$/, "");
    if (!/^https?:\/\//i.test(server)) throw new Error("server_url no válida");
    const ts = Date.parse(String((cfg && cfg.actualizado) || "")) || 0;
    return { server: server, cfg: cfg, ts: ts };
  } finally {
    clearTimeout(timer);
  }
}

function obtenerConfigRemota() {
  return new Promise((resolve, reject) => {
    let mejor = null;
    let fallos = 0;
    let cerrado = false;
    let espera = null;
    const cerrar = () => {
      if (cerrado || !mejor) return;
      cerrado = true;
      clearTimeout(espera);
      resolve(mejor);
    };
    CONFIG_URLS.forEach((url) => {
      descargarConfig(url).then((res) => {
        if (cerrado) return;
        if (!mejor || res.ts > mejor.ts) mejor = res;
        if (!espera) espera = setTimeout(cerrar, 250);
      }).catch(() => {
        fallos++;
        if (!mejor && fallos === CONFIG_URLS.length) {
          cerrado = true;
          reject(new Error("No se pudo cargar Config.json"));
        }
      });
    });
  });
}

function pintarEstadoChip(texto, clase) {
  const chip = document.getElementById("estadoChip");
  if (!chip) return;
  chip.textContent = texto;
  chip.className = "pwa-chip" + (clase ? " " + clase : "");
}

async function comprobarServidor() {
  const info = document.getElementById("estadoServidor");
  try {
    const r = await fetch(apiUrl("/api/salud"), { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    pintarEstadoChip("Servidor conectado", "verde");
    if (info) {
      const cfg = CONFIG_ACTUAL || {};
      const extra = cfg.actualizado ? " · config " + String(cfg.actualizado).replace("T", " ").slice(0, 16) : "";
      info.textContent = SERVER_URL.replace(/^https?:\/\//, "") + " · v" + (d.version || "?")
        + " · salas " + (d.salas || 0) + " · usuarios " + (d.usuarios || 0) + extra;
    }
    return d;
  } catch (e) {
    pintarEstadoChip("Servidor no responde", "rojo");
    if (info) info.textContent = SERVER_URL.replace(/^https?:\/\//, "") + " · reintentando cada 15 s…";
    if (typeof alFallarServidor === "function") alFallarServidor();
    return null;
  }
}

window.addEventListener("beforeinstallprompt", (ev) => {
  ev.preventDefault();
  deferredInstallPrompt = ev;
  const btn = document.getElementById("btnInstalar");
  if (btn) btn.hidden = false;
});

async function main() {
  const overlay = document.getElementById("bootOverlay");
  const bootText = document.getElementById("bootText");
  const bootRetry = document.getElementById("bootRetry");
  let config = null;
  try {
    config = await obtenerConfigRemota();
    SERVER_URL = config.server;
    CONFIG_ACTUAL = config.cfg;
    localStorage.setItem(LS_SERVER, SERVER_URL);
    localStorage.setItem("liwa_config_ts", String(Date.now()));
  } catch (e) {
    const cache = localStorage.getItem(LS_SERVER) || "";
    if (/^https?:\/\//i.test(cache)) {
      SERVER_URL = cache.replace(/\/+$/, "");
      CONFIG_ACTUAL = null;
    } else {
      if (bootText) bootText.textContent = "No se pudo leer Config.json y no hay servidor guardado. Comprueba tu conexión y reintenta.";
      if (bootRetry) {
        bootRetry.hidden = false;
        bootRetry.addEventListener("click", () => location.reload());
      }
      return;
    }
  }
  if (overlay) overlay.hidden = true;
  document.documentElement.classList.add("app-ready");
  pintarEstadoChip("Conectando…", "");
  comprobarServidor();
  setInterval(comprobarServidor, 15000);

  const btnInstalar = document.getElementById("btnInstalar");
  if (btnInstalar) {
    btnInstalar.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) {}
      deferredInstallPrompt = null;
      btnInstalar.hidden = true;
    });
  }
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js?v=5").catch(() => {});
    });
  }

  const CAPITULOS = [
    { temporada: 1, cap: 1, archivo: "cap 1.mp4", titulo: "Te haré invitarme al cine" },
    { temporada: 1, cap: 2, archivo: "cap 2.mp4", titulo: "Kaguya quiere intercambiar" },
    { temporada: 1, cap: 3, archivo: "cap 3.mp4", titulo: "Miyuki aún no lo ha hecho" },
    { temporada: 1, cap: 4, archivo: "cap 4.mp4", titulo: "Kaguya quiere ser amada" },
    { temporada: 1, cap: 5, archivo: "cap 5.mp4", titulo: "Kaguya quiere manejarlo" },
    { temporada: 1, cap: 6, archivo: "cap 6.mp4", titulo: "Miyuki no quiere leer" },
    { temporada: 1, cap: 7, archivo: "cap 7.mp4", titulo: "Miyuki quiere trabajar" },
    { temporada: 1, cap: 8, archivo: "cap 8.mp4", titulo: "Kaguya quiere que la llamen" },
    { temporada: 1, cap: 9, archivo: "cap 9.mp4", titulo: "Kaguya quiere llevarlo" },
    { temporada: 1, cap: 10, archivo: "cap. 10.mp4", titulo: "Kaguya no lo perdonará" },
    { temporada: 1, cap: 11, archivo: "cap. 11.mp4", titulo: "Ai Hayasaka quiere empaparse" },
    { temporada: 1, cap: 12, archivo: "cap. 12.mp4", titulo: "No puedo escuchar los fuegos artificiales (Parte 2)" },
    { temporada: 2, cap: 1, archivo: "KS-T2-01HDL4T[by The Ult.  Ackerman].mp4", titulo: "Ai Hayasaka quiere frenarlos" },
    { temporada: 2, cap: 2, archivo: "KS-T2-02HDL4T[by The Ult.  Ackerman].mp4", titulo: "Kaguya quiere enterarse" },
    { temporada: 2, cap: 3, archivo: "KS-T2-03HDL4T[by The Ult.  Ackerman].mp4", titulo: "Miyuki Shirogane quiere mirar la luna" },
    { temporada: 2, cap: 4, archivo: "KS-T2-04HDL4T[by The Ult.  Ackerman].mp4", titulo: "Ai Hayasaka quiere conquistarlo" },
    { temporada: 2, cap: 5, archivo: "KS-T2-05HDL4T[by The Ult.  Ackerman].mp4", titulo: "Miyuki Shirogane quiere ser popular" },
    { temporada: 2, cap: 6, archivo: "KS-T2-06HDL4T[by The Ult.  Ackerman].mp4", titulo: "No quiero hacer sonreír a Miko Iino" },
    { temporada: 2, cap: 7, archivo: "KS-T2-07HDL4T[by The Ult.  Ackerman].mp4", titulo: "Kaguya quiere desvestirlo" },
    { temporada: 2, cap: 8, archivo: "KS-T2-08HDL4T[by The Ult.  Ackerman].mp4", titulo: "Miko Iino quiere contenerse" },
    { temporada: 2, cap: 9, archivo: "KS-T2-09HDL4T[by The Ult.  Ackerman].mp4", titulo: "Yu Ishigami cierra los ojos (Parte 2)" },
    { temporada: 2, cap: 10, archivo: "KS-T2-10HDL4T[by The Ult.  Ackerman].mp4", titulo: "Kei Shirogane no puede hablar" },
    { temporada: 2, cap: 11, archivo: "KS-T2-11HDL4T[by The Ult.  Ackerman].mp4", titulo: "Yu Ishigami cierra los ojos (Parte 3)" },
    { temporada: 2, cap: 12, archivo: "KS-T2-12HDL4T[by The Ult.  Ackerman].mp4", titulo: "El Consejo quiere tomarse una foto" },
    { temporada: 3, cap: 1, archivo: "KS-T3-01.mp4", titulo: "Miko Iino quiere ser consolada" },
    { temporada: 3, cap: 2, archivo: "KS-T3-02.mp4", titulo: "Miyuki Shirogane quiere mediar" },
    { temporada: 3, cap: 3, archivo: "KS-T3-03.mp4", titulo: "Nagisa Kashiwagi quiere matar" },
    { temporada: 3, cap: 4, archivo: "KS-T3-04.mp4", titulo: "La petición imposible de Kaguya: la concha de golondrina (Parte 1)" },
    { temporada: 3, cap: 5, archivo: "KS-T3-05.mp4", titulo: "Chika Fujiwara quiere marcar el ritmo" },
    { temporada: 3, cap: 6, archivo: "KS-T3-06.mp4", titulo: "El Consejo Estudiantil quiere avanzar" },
    { temporada: 3, cap: 7, archivo: "KS-T3-07.mp4", titulo: "Miko Iino no puede amar (Parte 1)" },
    { temporada: 3, cap: 8, archivo: "KS-T3-08.mp4", titulo: "Kei Shirogane quiere presumir" },
    { temporada: 3, cap: 9, archivo: "KS-T3-09.mp4", titulo: "Primavera de primer año" },
    { temporada: 3, cap: 10, archivo: "KS-T3-10.mp4", titulo: "Kozue Makihara quiere divertirse" },
    { temporada: 3, cap: 11, archivo: "KS-T3-11.mp4", titulo: "Miyuki Shirogane quiere que se le declare (Parte 4)" },
    { temporada: 3, cap: 12, archivo: "KS-T3-12.mp4", titulo: "Kaguya quiere confesarse (Parte 2)" },
    { temporada: 3, cap: 13, archivo: "KS-T3-13.mp4", titulo: "Doble confesión (Parte 2)" },
    { temporada: 4, cap: 1, archivo: "KS-ESP-01.mp4", titulo: "Parte 1" },
    { temporada: 4, cap: 2, archivo: "KS-ESP-02.mp4", titulo: "Parte 2" },
    { temporada: 4, cap: 3, archivo: "KS-ESP-03.mp4", titulo: "Parte 3" },
    { temporada: 4, cap: 4, archivo: "KS-ESP-04.mp4", titulo: "Parte 4" }
  ];

  function claveCap(item) {
    const t = item.temporada || 1;
    return t === 1 ? item.cap : t * 100 + item.cap;
  }

  function claveServidor(item) {
    const t = item.temporada || 1;
    const base = t === 1 ? 0 : t === 2 ? 12 : t === 3 ? 24 : t === 4 ? 37 : 41;
    return base + item.cap;
  }

  const INDICE_POR_CLAVE = new Map(CAPITULOS.map((item, i) => [claveServidor(item), i]));

  function etiquetaCap(item) {
    const t = item.temporada || 1;
    if (item.titulo) return (t === 4 ? "Especial" : `T${t}`) + ` · ${item.titulo}`;
    if (t === 1) return `Capítulo ${item.cap}`;
    if (t === 4) return `Especial · Parte ${item.cap}`;
    return `T${t} · Capítulo ${item.cap}`;
  }

  // Tres momentos clave por capítulo (basados en los arcos oficiales del episodio).
  // Formato: [ [titulo, descripcion], ... ]
  const MOMENTOS = {
    1: [
      ["La invitación al cine", "Kaguya quiere invitarlo al cine, pero disfraza la petición de ayuda para no confesar nada."],
      ["Kaguya quiere que lo detenga", "Intenta que un tercero lo detenga o lo desavise, para no tener que actuar."],
      ["Kaguya quiere que le ofrezca comida", "La disputa por la comida y las delicadezas oculta sus sentimientos."]
    ],
    2: [
      ["Intercambio de datos de contacto", "Kaguya quiere compartir su contacto, pero lo esconde tras un juego."],
      ["Fujiwara quiere salir", "Chika impulsa planes y meter a los demás en su comedia."],
      ["Shirogane quiere esconderlo", "Miyuki intenta ocultar lo que realmente quiere, y todo se descubre."]
    ],
    3: [
      ["Miyuki aún no lo ha hecho", "Shirogane sigue sin confesar y Kaguya lo presiona para que adivine."],
      ["Kaguya quiere que acierta", "La prueba para que él adivine lo que realmente quiere."],
      ["Kaguya quiere caminar", "Una salida simple que pone a prueba su valentía y su orgullo."]
    ],
    4: [
      ["Kaguya quiere afecto", "Kaguya busca cariño y gestos, y Shirogane intenta no darlos."],
      ["El consejo quiere que digan", "El resto del consejo presiona a los dos a que se admitan."],
      ["Shirogane quiere hablar", "Miyuki finalmente busca hablar, y la tensión sube."]
    ],
    5: [
      ["Kaguya quiere manejarlo", "Kaguya quiere resolver la situación a su manera y controlar el rollo."],
      ["Shirogane quiere presumir", "Miyuki intenta mostrar que está por encima del problema."],
      ["Kaguya quiere ser cubierta", "La petición de Kaguya de ser «cubierta» / protegida revela más de lo que cree."]
    ],
    6: [
      ["Ishigami quiere vivir", "Yu busca superar su mala fama y ser aceptado."],
      ["Chika quiere ponerte a prueba", "Chika decide poner a prueba a alguien con su estilo caótico."],
      ["Kaguya quiere ser notada", "Kaguya intenta llamar la atención y ser vista por Shirogane."]
    ],
    7: [
      ["Shirogane quiere trabajar", "Miyuki quiere laburar y hacer su parte, y no lo deja pasar."],
      ["Kaguya quiere que se una", "Kaguya busca que se sume a su plan y lo arrastre al drama."],
      ["Kaguya quiere controlarlo", "El juego de control mutuo escala y los dos se estrangulan."]
    ],
    8: [
      ["Kaguya quiere que lo diga", "Kaguya presiona para que Shirogane lo diga en voz alta."],
      ["Shirogane no puede perder", "Miyuki no se puede conceder derrota y compite a alta tensión."],
      ["Ishigami cierra los ojos", "La escena de Ishigami cerrar los ojos es un momento emocional clave."]
    ],
    9: [
      ["Kaguya quiere dar un regalo", "Kaguya prepara un regalo y intenta sorprender a Shirogane."],
      ["Chika quiere visitarlo", "Chika quiere ir a verlo y meterle su energía al encuentro."],
      ["Sobre Kaguya, parte 1", "Un enfoque sobre la historia y el personaje de Kaguya Shinomiya."]
    ],
    10: [
      ["Kaguya no perdona", "Kaguya decide no perdonar y sube la tensión entre ambos."],
      ["Kaguya quiere perdonar", "El lado de Kaguya que quiere perdonar y mover ficha."],
      ["Shirogane quiere ir a algún lado", "Miyuki busca un espacio para resolver lo que siente."]
    ],
    11: [
      ["Ai quiere mojarse", "Ai Hayasaka quiere involucrarse y mojarse en el desastre."],
      ["Chika quiere comerlo", "Chika tiene su ganas desmedidas de probar/tragar algo."],
      ["No oigo los fuegos, parte 1", "Início del arco de los fuegos artificiales y el enfrentamiento entre los dos."]
    ],
    12: [
      ["No oigo los fuegos, parte 2", "Continuación del arco de los fuegos artificiales y el clímax."],
      ["Kaguya no quiere evitarlo", "Kaguya decide no esquivar lo que debe enfrentar."],
      ["El cierre de la temporada", "El desenlace de la temporada 1 y el avance de su relación."]
    ]
  };

  const PELICULAS = [
    { archivo: "peli1.mp4", titulo: "Película live action 1" },
    { archivo: "peli2.mp4", titulo: "Película live action 2" }
  ];

  const FANBOOK_PAGINAS = [
    "fanbook-01-portada.jpg",
    "fanbook-02.jpg",
    "fanbook-03.png",
    "fanbook-04.png",
    "fanbook-05.png",
    "fanbook-06.png",
    "fanbook-07.png",
    "fanbook-08.png",
    "fanbook-09.png",
    "fanbook-10.png",
    "fanbook-11.png",
    "fanbook-12.png",
    "fanbook-13.png",
    "fanbook-14.png",
    "fanbook-15.png",
    "fanbook-16-extra.jpg"
  ];

  // Si renombras tu imagen de portada a portada.jpg dentro de la carpeta, pon "portada.jpg" aquí
  const PORTADA_ARCHIVO = "";

  const STORAGE_KEY = "kaguya_s1_ultimo_cap";
  const VISTOS_KEY = "kaguya_s1_vistos";
  const portadaEl = document.getElementById("portada");
  const capsGrid = document.getElementById("capsGrid");
  const player = document.getElementById("videoPlayer");
  const estadoCap = document.getElementById("estadoCap");
  const btnSiguiente = document.getElementById("btnSiguiente");
  const autoNext = document.getElementById("autoNext");
  const contadorCaps = document.getElementById("contadorCaps");
  const buscador = document.getElementById("buscador");
  const contadorVistos = document.getElementById("contadorVistos");
  const barraProgreso = document.getElementById("barraProgreso");
  const progresoTrack = barraProgreso ? barraProgreso.parentElement : null;
  const btnContinuar = document.getElementById("btnContinuar");
  const heroEpisodio = document.getElementById("heroEpisodio");
  const sinResultados = document.getElementById("sinResultados");
  const btnUltimoCap = document.getElementById("btnUltimoCap");
  const ultimoCapInfo = document.getElementById("ultimoCapInfo");
  const btnTopo = document.getElementById("btnTopo");
  const btnOp = document.getElementById("btnOp");
  const btnEd = document.getElementById("btnEd");
  const momentosCap = document.getElementById("momentosCap");
  const momentosTitulo = document.getElementById("momentosTitulo");
  const momentosLista = document.getElementById("momentosLista");
  const fanbookOverlay = document.getElementById("fanbookOverlay");
  const fanbookVista = document.getElementById("fanbookVista");
  const fanbookImagen = document.getElementById("fanbookImagen");
  const fanbookContador = document.getElementById("fanbookContador");
  const fanbookAnterior = document.getElementById("fanbookAnterior");
  const fanbookSiguiente = document.getElementById("fanbookSiguiente");
  const fanbookCerrar = document.getElementById("fanbookCerrar");
  const btnLeerFanbook = document.getElementById("btnLeerFanbook");
  const botonesPelicula = Array.from(document.querySelectorAll(".tarjeta-pelicula"));
  let peliculaActual = -1;
  let fanbookIdx = 0;

  contadorCaps.textContent = `${CAPITULOS.length} capítulos`;

  if (portadaEl) {
    if (PORTADA_ARCHIVO) {
      portadaEl.src = encodeURI(PORTADA_ARCHIVO);
      portadaEl.onerror = () => { portadaEl.parentElement.style.display = "none"; };
    } else {
      portadaEl.parentElement.style.display = "none";
    }
  }

  // --- Progreso "Vistos" (localStorage) ---
  let vistos = new Set();
  try {
    vistos = new Set(JSON.parse(localStorage.getItem(VISTOS_KEY) || "[]"));
  } catch (e) {
    vistos = new Set();
  }
  const clavesValidas = new Set(CAPITULOS.map(claveCap));
  vistos = new Set([...vistos].filter((k) => clavesValidas.has(k)));

  function guardarVistos() {
    try {
      localStorage.setItem(VISTOS_KEY, JSON.stringify([...vistos]));
    } catch (e) {}
  }

  function actualizarContadorVistos() {
    contadorVistos.innerHTML = `<strong>${vistos.size}</strong>/${CAPITULOS.length} vistos`;
    const pct = CAPITULOS.length ? Math.round((vistos.size / CAPITULOS.length) * 100) : 0;
    if (barraProgreso) barraProgreso.style.width = pct + "%";
    if (progresoTrack) {
      progresoTrack.setAttribute("aria-valuenow", String(vistos.size));
      progresoTrack.setAttribute("aria-valuemax", String(CAPITULOS.length));
    }
  }

  function etiquetaHero(item) {
    const t = item.temporada || 1;
    return t === 4 ? `Especial · ${item.cap}` : `T${t} · E${item.cap}`;
  }

  // --- Reproductor ---
  let indiceActual = 0;
  const botones = [];
  const toggles = [];

  function marcarAnterioresVistos(idx) {
    for (let i = 0; i < idx; i++) vistos.add(claveCap(CAPITULOS[i]));
    guardarVistos();
    actualizarContadorVistos();
  }

  function pintarVistosSolo() {
    botones.forEach((b, i) => {
      const clave = claveCap(CAPITULOS[i]);
      const visto = vistos.has(clave);
      b.classList.toggle("visto", visto);
      toggles[i].classList.toggle("activo", visto);
      toggles[i].setAttribute("aria-pressed", visto ? "true" : "false");
      toggles[i].textContent = visto ? "✓ Visto" : "Marcar visto";
    });
    actualizarContadorVistos();
  }

  function renderMomentos(idx) {
    const item = CAPITULOS[idx];
    const lista = MOMENTOS[claveCap(item)] || [];
    momentosTitulo.textContent = lista.length ? `${etiquetaCap(item)}: 3 momentos clave` : etiquetaCap(item);
    momentosLista.innerHTML = lista.length
      ? lista
        .map(
          ([titulo, desc], i) => `
            <div class="momento">
              <div class="num">${i + 1}</div>
              <div class="txt"><strong>${titulo}</strong><br>${desc}</div>
            </div>`
        )
        .join("")
      : `<div class="momento"><div class="txt">Momentos destacados de este capítulo pendientes de añadir.</div></div>`;
    momentosCap.hidden = false;
  }

  function seleccionarCapitulo(idx, reproducir = true) {
    if (idx < 0 || idx >= CAPITULOS.length) return;
    indiceActual = idx;
    const item = CAPITULOS[idx];

    peliculaActual = -1;
    botonesPelicula.forEach((b) => b.classList.remove("activo"));
    btnOp.disabled = false;
    btnEd.disabled = false;

    marcarAnterioresVistos(idx);

    botones.forEach((b, i) => {
      b.classList.toggle("activo", i === idx);
    });
    pintarVistosSolo();
    renderMomentos(idx);

    localStorage.setItem(STORAGE_KEY, String(idx));
    player.src = mediaUrl(item.archivo);
    estadoCap.textContent = `${reproducir ? "Reproduciendo" : "Seleccionado"}: ${etiquetaCap(item)}`;
    if (heroEpisodio) heroEpisodio.textContent = etiquetaHero(item);
    btnSiguiente.disabled = idx >= CAPITULOS.length - 1;
    actualizarInfoUltimoCap();

    player.load();
    if (reproducir) {
      player.play().catch(() => {});
      notificarCapitulo(idx);
    }
  }

  // --- Películas live action ---
  function reproducirPelicula(idx) {
    const peli = PELICULAS[idx];
    if (!peli) return;
    peliculaActual = idx;
    botones.forEach((b) => b.classList.remove("activo"));
    botonesPelicula.forEach((b, i) => b.classList.toggle("activo", i === idx));
    estadoCap.textContent = `Reproduciendo: ${peli.titulo}`;
    btnSiguiente.disabled = true;
    btnOp.disabled = true;
    btnEd.disabled = true;
    player.src = mediaUrl(peli.archivo);
    player.load();
    player.play().catch(() => {});
    document.querySelector(".reproductor-box").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  botonesPelicula.forEach((btn, i) => btn.addEventListener("click", () => reproducirPelicula(i)));

  // --- Fanbook de Miko e Ishigami oficial ---
  function mostrarFanbookPagina(idx) {
    fanbookIdx = Math.min(Math.max(idx, 0), FANBOOK_PAGINAS.length - 1);
    fanbookImagen.src = mediaUrl(FANBOOK_PAGINAS[fanbookIdx]);
    fanbookImagen.alt = `Fanbook de Miko e Ishigami oficial, página ${fanbookIdx + 1} de ${FANBOOK_PAGINAS.length}`;
    fanbookContador.textContent = `${fanbookIdx + 1} / ${FANBOOK_PAGINAS.length}`;
    fanbookAnterior.disabled = fanbookIdx === 0;
    fanbookSiguiente.disabled = fanbookIdx === FANBOOK_PAGINAS.length - 1;
    fanbookVista.scrollTop = 0;
    fanbookImagen.classList.remove("entra");
    void fanbookImagen.offsetWidth;
    fanbookImagen.classList.add("entra");
    [fanbookIdx + 1, fanbookIdx - 1].forEach((i) => {
      if (i >= 0 && i < FANBOOK_PAGINAS.length) {
        const im = new Image();
        im.src = mediaUrl(FANBOOK_PAGINAS[i]);
      }
    });
  }

  function abrirFanbook() {
    fanbookOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    mostrarFanbookPagina(0);
    fanbookCerrar.focus();
  }

  function cerrarFanbook() {
    fanbookOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  btnLeerFanbook.addEventListener("click", abrirFanbook);
  fanbookAnterior.addEventListener("click", () => mostrarFanbookPagina(fanbookIdx - 1));
  fanbookSiguiente.addEventListener("click", () => mostrarFanbookPagina(fanbookIdx + 1));
  fanbookCerrar.addEventListener("click", cerrarFanbook);
  document.addEventListener("keydown", (ev) => {
    if (fanbookOverlay.hidden) return;
    if (ev.key === "ArrowLeft" || ev.key === "PageUp") {
      ev.preventDefault();
      mostrarFanbookPagina(fanbookIdx - 1);
    } else if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " ") {
      ev.preventDefault();
      mostrarFanbookPagina(fanbookIdx + 1);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      cerrarFanbook();
    }
  });

  let fanbookTouchX = null;
  let fanbookTouchY = null;
  fanbookVista.addEventListener("touchstart", (ev) => {
    if (ev.touches.length !== 1) return;
    fanbookTouchX = ev.touches[0].clientX;
    fanbookTouchY = ev.touches[0].clientY;
  }, { passive: true });
  fanbookVista.addEventListener("touchend", (ev) => {
    if (fanbookTouchX === null || ev.changedTouches.length !== 1) return;
    const dx = ev.changedTouches[0].clientX - fanbookTouchX;
    const dy = ev.changedTouches[0].clientY - fanbookTouchY;
    fanbookTouchX = null;
    fanbookTouchY = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) mostrarFanbookPagina(fanbookIdx + 1);
      else mostrarFanbookPagina(fanbookIdx - 1);
    }
  }, { passive: true });

  // --- Saltar OP / ED ---
  btnOp.addEventListener("click", () => {
    try {
      player.currentTime = 0;
      player.play().catch(() => {});
      estadoCap.textContent = `Saltando al OP de ${etiquetaCap(CAPITULOS[indiceActual])}`;
    } catch (e) {}
  });

  btnEd.addEventListener("click", () => {
    try {
      const d = isFinite(player.duration) ? player.duration : 0;
      player.currentTime = Math.max(0, d - 90);
      player.play().catch(() => {});
      estadoCap.textContent = `Saltando al ED de ${etiquetaCap(CAPITULOS[indiceActual])}`;
    } catch (e) {}
  });

  // --- Búsqueda y filtro por temporada ---
  let temporadaActiva = "all";
  let filtroYaAplicado = false;
  let filtroAnimTimer = null;
  const filterChips = Array.from(document.querySelectorAll(".filter-chip"));
  const seasonCards = Array.from(document.querySelectorAll(".season-card"));

  function aplicarFiltro() {
    const q = buscador.value.trim().toLowerCase();
    let visibles = 0;
    CAPITULOS.forEach((item, i) => {
      const texto = `${etiquetaCap(item)} temporada ${item.temporada || 1} cap ${item.cap} ${item.archivo}`.toLowerCase();
      const cumpleTemporada = temporadaActiva === "all" || String(item.temporada || 1) === temporadaActiva;
      const coincide = cumpleTemporada && (!q || texto.includes(q) || String(item.cap) === q);
      const wrap = botones[i].parentElement;
      botones[i].style.display = coincide ? "" : "none";
      toggles[i].style.display = coincide ? "" : "none";
      if (wrap) {
        wrap.style.display = coincide ? "" : "none";
        if (coincide) wrap.style.setProperty("--stagger", String(visibles));
      }
      const badge = botones[i].querySelector(".cap-badge");
      if (badge) {
        badge.textContent = temporadaActiva === "all"
          ? etiquetaHero(item)
          : `${(item.temporada === 4 ? "Especial" : "Capítulo")} ${item.cap}`;
      }
      if (coincide) visibles++;
    });
    if (contadorCaps) {
      const filtrando = temporadaActiva !== "all" || q.length > 0;
      contadorCaps.textContent = filtrando
        ? `${visibles} de ${CAPITULOS.length} capítulos`
        : `${CAPITULOS.length} capítulos`;
    }
    sinResultados.style.display = visibles === 0 ? "block" : "none";
    if (capsGrid && filtroYaAplicado && !prefiereMovimientoReducido()) {
      capsGrid.classList.remove("filtro-anim");
      void capsGrid.offsetWidth;
      capsGrid.classList.add("filtro-anim");
      if (filtroAnimTimer) clearTimeout(filtroAnimTimer);
      filtroAnimTimer = setTimeout(() => capsGrid.classList.remove("filtro-anim"), 700);
    }
    filtroYaAplicado = true;
  }

  function activarTemporada(valor, desplazar) {
    temporadaActiva = String(valor || "all");
    filterChips.forEach((chip) => {
      const activo = String(chip.dataset.temporada || "all") === temporadaActiva;
      chip.classList.toggle("activo", activo);
      chip.setAttribute("aria-pressed", activo ? "true" : "false");
    });
    seasonCards.forEach((card) => {
      const activo = String(card.dataset.temporada || "all") === temporadaActiva;
      card.classList.toggle("activo", activo);
      card.setAttribute("aria-pressed", activo ? "true" : "false");
    });
    aplicarFiltro();
    if (desplazar) {
      const destino = document.getElementById("capitulos");
      if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  filterChips.forEach((chip) => {
    chip.addEventListener("click", () => activarTemporada(chip.dataset.temporada || "all", false));
  });
  seasonCards.forEach((card) => {
    card.addEventListener("click", () => activarTemporada(card.dataset.temporada || "all", true));
  });
  buscador.addEventListener("input", aplicarFiltro);

  // --- Construir capítulos ---
  CAPITULOS.forEach((item, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "cap-item";

    const btn = document.createElement("button");
    btn.className = "btn-cap";
    btn.type = "button";
    {
      const prefijos = { 1: "ep", 2: "s2_ep", 3: "s3_ep", 4: "esp_ep" };
      const prefijo = prefijos[item.temporada || 1] || "ep";
      const media = document.createElement("span");
      media.className = "cap-media";
      const miniatura = document.createElement("img");
      miniatura.className = "cap-thumb";
      miniatura.alt = "";
      miniatura.width = 480;
      miniatura.height = 270;
      miniatura.loading = "lazy";
      miniatura.decoding = "async";
      miniatura.src = mediaUrl(`thumbs/${prefijo}${String(item.cap).padStart(2, "0")}.jpg`);
      miniatura.onerror = () => miniatura.remove();
      media.appendChild(miniatura);
      const play = document.createElement("span");
      play.className = "cap-play";
      play.setAttribute("aria-hidden", "true");
      play.innerHTML = '<svg class="icon" focusable="false"><use href="#i-play"></use></svg>';
      media.appendChild(play);
      const vistoFlag = document.createElement("span");
      vistoFlag.className = "cap-visto-flag";
      vistoFlag.setAttribute("aria-hidden", "true");
      vistoFlag.innerHTML = '<svg class="icon" focusable="false"><use href="#i-check"></use></svg>Visto';
      media.appendChild(vistoFlag);
      btn.appendChild(media);
    }
    const info = document.createElement("span");
    info.className = "cap-info";
    const badge = document.createElement("span");
    badge.className = "cap-badge";
    badge.textContent = temporadaActiva === "all" ? etiquetaHero(item) : `${(item.temporada === 4 ? "Especial" : "Capítulo")} ${item.cap}`;
    const titulo = document.createElement("span");
    titulo.className = "cap-title";
    titulo.textContent = item.titulo || etiquetaCap(item);
    info.appendChild(badge);
    info.appendChild(titulo);
    btn.appendChild(info);
    btn.addEventListener("click", () => seleccionarCapitulo(idx, true));

    const toggle = document.createElement("button");
    toggle.className = "btn-visto";
    toggle.type = "button";
    toggle.textContent = "Marcar visto";
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const clave = claveCap(item);
      if (vistos.has(clave)) vistos.delete(clave);
      else vistos.add(clave);
      guardarVistos();
      pintarVistosSolo();
    });

    wrap.appendChild(btn);
    wrap.appendChild(toggle);
    capsGrid.appendChild(wrap);
    botones.push(btn);
    toggles.push(toggle);
  });

  aplicarFiltro();

  if (btnContinuar) {
    btnContinuar.addEventListener("click", () => {
      const idx = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
      const seguro = Number.isNaN(idx) ? 0 : Math.min(Math.max(idx, 0), CAPITULOS.length - 1);
      seleccionarCapitulo(seguro, true);
      const reproductor = document.querySelector(".reproductor-box");
      if (reproductor) reproductor.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  btnSiguiente.addEventListener("click", () => {
    if (indiceActual + 1 < CAPITULOS.length) {
      seleccionarCapitulo(indiceActual + 1, true);
    }
  });

  player.addEventListener("ended", () => {
    if (peliculaActual >= 0) return;
    if (autoNext.checked && indiceActual + 1 < CAPITULOS.length) {
      seleccionarCapitulo(indiceActual + 1, true);
    }
  });

  // --- Extras: pestañas ---
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = {
    momentos: document.getElementById("panel-momentos"),
    musica: document.getElementById("panel-musica"),
    reglas: document.getElementById("panel-reglas")
  };
  tabBtns.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabBtns.forEach((t) => {
        t.classList.remove("activo");
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      tab.classList.add("activo");
      Object.keys(panels).forEach((k) => {
        if (panels[k]) panels[k].classList.toggle("activo", k === tab.dataset.tab);
      });
    });
  });

  // --- Extras: último capítulo abierto ---
  function actualizarInfoUltimoCap() {
    const info = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
    if (Number.isNaN(info)) {
      ultimoCapInfo.textContent = "Aún no has abierto ningún capítulo.";
      return;
    }
    const idx = Math.min(Math.max(info, 0), CAPITULOS.length - 1);
    ultimoCapInfo.textContent = `Último abierto: ${etiquetaCap(CAPITULOS[idx])}.`;
  }

  btnUltimoCap.addEventListener("click", () => {
    const idx = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
    if (Number.isNaN(idx)) return;
    seleccionarCapitulo(Math.min(Math.max(idx, 0), CAPITULOS.length - 1), true);
    document.querySelector(".reproductor-box").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // --- Pie: volver arriba ---
  btnTopo.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // --- Modo sala (solo dentro de la app; la web abierta sirve los videos) ---
  const PARAMS = new URLSearchParams(location.search);
  const MODO_SALA = true; // la PWA siempre permite salas
  const NOMBRE_KEY = "kaguya_s1_nombre";
  const sala = { activa: false, codigo: "", sesion: "", nombre: "", cupo: 0, ctrl: null, ultimo: null, silencioHasta: 0 };
  const btnSala = document.getElementById("btnSala");
  const btnSalaLabel = document.getElementById("btnSalaLabel");
  const salaOverlay = document.getElementById("salaOverlay");
  const salaBarra = document.getElementById("salaBarra");
  const salaChatBox = document.getElementById("salaChat");
  const salaMensajes = document.getElementById("salaMensajes");
  const salaTexto = document.getElementById("salaTexto");
  const salaError = document.getElementById("salaError");
  const salaParticipantes = document.getElementById("salaParticipantes");
  const salaControl = document.getElementById("salaControl");
  let btnReanudar = null;

  if (MODO_SALA) btnSala.hidden = false;

  function salaErr(t) { salaError.textContent = t || ""; }

  function abrirModalSala() {
    document.getElementById("salaNombre").value = localStorage.getItem(NOMBRE_KEY) || "";
    const cod = PARAMS.get("sala");
    if (cod) document.getElementById("salaCodigo").value = cod.toUpperCase().slice(0, 6);
    salaErr("");
    salaOverlay.hidden = false;
  }
  function cerrarModalSala() { salaOverlay.hidden = true; }

  async function entrarSala(conCodigo) {
    const nombre = document.getElementById("salaNombre").value.trim();
    if (!nombre) return salaErr("Escribe tu nombre");
    if (sala.activa) salirSala();
    localStorage.setItem(NOMBRE_KEY, nombre);
    const cuerpo = { nombre };
    if (conCodigo) {
      const codigo = document.getElementById("salaCodigo").value.trim().toUpperCase();
      if (!codigo) return salaErr("Escribe el código de la sala");
      cuerpo.codigo = codigo;
    } else {
      cuerpo.cupo = parseInt(document.getElementById("salaCupo").value, 10) || 4;
    }
    try {
      const r = await fetch(apiUrl("/api/sala/entrar"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo)
      });
      const d = await r.json();
      if (!r.ok) return salaErr(d.error || "No se pudo entrar a la sala");
      conectarSala(d, nombre);
    } catch (e) {
      salaErr("No se pudo conectar con el servidor");
    }
  }

  function conectarSala(d, nombre) {
    sala.activa = true;
    sala.codigo = d.codigo;
    sala.sesion = d.sesion;
    sala.nombre = nombre;
    sala.cupo = d.cupo;
    cerrarModalSala();
    salaBarra.hidden = false;
    salaChatBox.hidden = false;
    salaControl.textContent = "";
    if (btnSalaLabel) btnSalaLabel.textContent = "Sala activa";
    else btnSala.textContent = "Sala activa";
    document.getElementById("salaCodigoTxt").textContent = d.codigo;

    sala.erroresConexion = 0;
    abrirEventosSala();
  }

  // Stream de eventos por POST: los quick tunnels de Cloudflare bufferizan
  // las respuestas SSE de un GET y los eventos no llegan en tiempo real.
  async function abrirEventosSala() {
    if (!sala.activa) return;
    if (sala.ctrl) { try { sala.ctrl.abort(); } catch (e) {} }
    const ctrl = new AbortController();
    sala.ctrl = ctrl;
    try {
      const r = await fetch(apiUrl("/api/sala/eventos"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
        body: JSON.stringify({ codigo: sala.codigo, sesion: sala.sesion }),
        signal: ctrl.signal
      });
      if (r.status === 404) {
        agregarMensaje({ sistema: true, texto: "La sala ya no existe." });
        salirSala();
        return;
      }
      if (!r.ok || !r.body) throw new Error("HTTP " + r.status);
      sala.erroresConexion = 0;
      salaControl.textContent = "";
      const lector = r.body.getReader();
      const dec = new TextDecoder();
      let buffer = "";
      while (sala.activa) {
        const { value, done } = await lector.read();
        if (done) break;
        buffer += dec.decode(value, { stream: true });
        let corte;
        while ((corte = buffer.indexOf("\n\n")) >= 0) {
          const bloque = buffer.slice(0, corte);
          buffer = buffer.slice(corte + 2);
          procesarEventoSala(bloque);
        }
      }
    } catch (e) {
      if (!sala.activa || ctrl.signal.aborted) return;
    }
    if (!sala.activa) return;
    sala.erroresConexion = (sala.erroresConexion || 0) + 1;
    salaControl.textContent = "Reconectando…";
    if (sala.erroresConexion > 15) {
      agregarMensaje({ sistema: true, texto: "Se perdió la conexión con la sala." });
      salirSala();
      return;
    }
    setTimeout(abrirEventosSala, 2000);
  }

  function procesarEventoSala(bloque) {
    let evento = "message";
    const datos = [];
    for (const linea of bloque.split("\n")) {
      if (linea.startsWith("event:")) evento = linea.slice(6).trim();
      else if (linea.startsWith("data:")) datos.push(linea.slice(5).trim());
    }
    if (!datos.length) return;
    let m;
    try { m = JSON.parse(datos.join("\n")); } catch (e) { return; }
    if (evento === "hola") {
      sala.erroresConexion = 0;
      salaControl.textContent = "";
      pintarPresencia(m.usuarios, m.cupo, m.anfitrion);
      pintarHistorial(m.chat);
      aplicarEstado(m.estado);
    } else if (evento === "presencia") {
      pintarPresencia(m.usuarios, m.cupo, m.anfitrion);
    } else if (evento === "control") {
      if (m.deId === sala.sesion) return;
      aplicarEstado(m.estado);
      avisarControl(m.de);
    } else if (evento === "chat") {
      agregarMensaje(m);
    }
  }

  function pintarPresencia(usuarios, cupo, anfitrion) {
    sala.cupo = cupo;
    if (anfitrion !== undefined) sala.anfitrion = anfitrion;
    const nombres = usuarios.map((u) => (u === sala.anfitrion ? u + " (host)" : u));
    salaParticipantes.textContent = `${usuarios.length}/${cupo} · ${nombres.join(", ")}`
      + (sala.nombre ? ` · Tú: ${sala.nombre}` : "");
    document.getElementById("salaCupoTxt").textContent = `${usuarios.length}/${cupo}`;
  }

  function agregarMensaje(m) {
    const div = document.createElement("div");
    div.className = "msg" + (m.sistema ? " sistema" : "");
    if (m.sistema) {
      div.textContent = m.texto;
    } else {
      const b = document.createElement("b");
      b.textContent = (m.deId && m.deId === sala.sesion ? "Tú" : m.de) + ": ";
      div.appendChild(b);
      div.appendChild(document.createTextNode(m.texto));
    }
    salaMensajes.appendChild(div);
    salaMensajes.scrollTop = salaMensajes.scrollHeight;
  }

  function pintarHistorial(lista) {
    salaMensajes.innerHTML = "";
    (lista || []).forEach(agregarMensaje);
  }

  function avisarControl(nombre) {
    salaControl.textContent = `Control: ${nombre}`;
    clearTimeout(avisarControl._t);
    avisarControl._t = setTimeout(() => { salaControl.textContent = ""; }, 4000);
  }

  function enviarSala(datos) {
    if (!sala.activa) return Promise.resolve();
    return fetch(apiUrl("/api/sala/accion"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ codigo: sala.codigo, sesion: sala.sesion }, datos))
    }).catch(() => {});
  }

  function enviarControl(accion, extra) {
    if (!sala.activa || peliculaActual >= 0 || Date.now() < sala.silencioHasta) return;
    enviarSala(Object.assign({
      tipo: "control",
      accion,
      capIdx: claveServidor(CAPITULOS[indiceActual]),
      posicion: player.currentTime || 0,
      reproduciendo: !player.paused
    }, extra || {}));
  }

  function notificarCapitulo(idx) {
    if (!sala.activa || peliculaActual >= 0 || Date.now() < sala.silencioHasta) return;
    sala.silencioHasta = Date.now() + 1000;
    enviarSala({ tipo: "control", accion: "cap", capIdx: claveServidor(CAPITULOS[idx]), reproduciendo: true });
  }

  function aplicarEstado(est) {
    if (!est) return;
    const eraPelicula = peliculaActual >= 0;
    const ts = Number(est.ts) || Date.now();
    const trans = Math.max(0, Math.min(120000, Date.now() - ts));
    sala.ultimo = { posicion: est.posicion, reproduciendo: est.reproduciendo, ts };
    const objetivo = est.posicion + (est.reproduciendo ? trans / 1000 : 0);
    sala.silencioHasta = Date.now() + 1200;
    const idxEstado = INDICE_POR_CLAVE.has(Number(est.capIdx)) ? INDICE_POR_CLAVE.get(Number(est.capIdx)) : -1;
    if (idxEstado < 0) return;
    if (idxEstado !== indiceActual || eraPelicula) {
      seleccionarCapitulo(idxEstado, false);
      const alCargar = () => {
        player.removeEventListener("loadedmetadata", alCargar);
        try { player.currentTime = Math.max(0, objetivo); } catch (e) {}
        if (est.reproduciendo) player.play().catch(mostrarReanudar);
        else player.pause();
      };
      if (player.readyState >= 1) alCargar();
      else player.addEventListener("loadedmetadata", alCargar);
    } else {
      if (Math.abs((player.currentTime || 0) - objetivo) > 1.2) {
        try { player.currentTime = Math.max(0, objetivo); } catch (e) {}
      }
      if (est.reproduciendo) {
        if (player.paused) player.play().catch(mostrarReanudar);
      } else if (!player.paused) {
        player.pause();
      }
    }
  }

  function mostrarReanudar() {
    if (btnReanudar) return;
    btnReanudar = document.createElement("button");
    btnReanudar.type = "button";
    btnReanudar.className = "btn btn-primary btn-sm";
    btnReanudar.textContent = "Unirme a la reproducción";
    btnReanudar.addEventListener("click", () => {
      player.play().catch(() => {});
      btnReanudar.remove();
      btnReanudar = null;
    });
    salaBarra.appendChild(btnReanudar);
  }

  function salirSala() {
    if (sala.activa) enviarSala({ tipo: "salir" });
    sala.activa = false;
    if (sala.ctrl) { try { sala.ctrl.abort(); } catch (e) {} sala.ctrl = null; }
    salaBarra.hidden = true;
    salaChatBox.hidden = true;
    salaMensajes.innerHTML = "";
    salaParticipantes.textContent = "";
    salaControl.textContent = "";
    if (btnSalaLabel) btnSalaLabel.textContent = "Sala";
    else btnSala.textContent = "Sala";
    if (btnReanudar) { btnReanudar.remove(); btnReanudar = null; }
  }

  btnSala.addEventListener("click", abrirModalSala);
  document.getElementById("salaCrear").addEventListener("click", () => entrarSala(false));
  document.getElementById("salaUnir").addEventListener("click", () => entrarSala(true));
  document.getElementById("salaCerrar").addEventListener("click", cerrarModalSala);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && !salaOverlay.hidden) {
      ev.preventDefault();
      cerrarModalSala();
    }
  });
  document.getElementById("salaSalir").addEventListener("click", salirSala);
  document.getElementById("salaCopiar").addEventListener("click", () => {
    const codigo = sala.codigo;
    (navigator.clipboard ? navigator.clipboard.writeText(codigo) : Promise.reject())
      .then(() => {
        const etiqueta = document.getElementById("salaCopiarLabel") || document.getElementById("salaCopiar");
        if (!etiqueta) return;
        etiqueta.textContent = "Copiado";
        setTimeout(() => { etiqueta.textContent = "Copiar código"; }, 1500);
      })
      .catch(() => prompt("Copia el código:", codigo));
  });
  document.getElementById("salaForm").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const texto = salaTexto.value.trim();
    if (!texto) return;
    salaTexto.value = "";
    enviarSala({ tipo: "chat", texto }).then((r) => {
      if (r && !r.ok) {
        r.json()
          .then((d) => agregarMensaje({ sistema: true, texto: d.error || "No se pudo enviar" }))
          .catch(() => {});
      }
    });
  });

  player.addEventListener("play", () => enviarControl("play"));
  player.addEventListener("pause", () => enviarControl("pause"));
  player.addEventListener("seeked", () => enviarControl("seek"));

  setInterval(() => {
    if (!sala.activa) return;
    if (!player.paused && !player.seeking) enviarControl("latido");
    if (sala.ultimo && !player.paused && !player.seeking) {
      const objetivo = sala.ultimo.posicion + (sala.ultimo.reproduciendo ? (Date.now() - sala.ultimo.ts) / 1000 : 0);
      if (Math.abs((player.currentTime || 0) - objetivo) > 2) {
        sala.silencioHasta = Date.now() + 800;
        try { player.currentTime = objetivo; } catch (e) {}
      }
    }
  }, 10000);

  if (MODO_SALA && PARAMS.get("sala")) setTimeout(abrirModalSala, 0);

  // --- Inicio ---
  pintarVistosSolo();
  actualizarInfoUltimoCap();

  const guardado = parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10);
  const inicioIdx = Number.isNaN(guardado) ? 0 : Math.min(Math.max(guardado, 0), CAPITULOS.length - 1);
  seleccionarCapitulo(inicioIdx, false);

  // --- Tematización viva: voces, Operación Kaguya, revelado, inclinación y navegación ---
  const movimientoReducido = prefiereMovimientoReducido();

  // Voces del consejo estudiantil (carrusel accesible)
  const VOCES = [
    { nombre: "Kaguya Shinomiya", rol: "Heredera Shinomiya", frase: "«Qué adorable.»", img: "img/ch-kaguya.webp" },
    { nombre: "Chika Fujiwara", rol: "Secretaria general", frase: "«¡Chikatto Chika Chika!»", img: "img/ch-chika.webp" },
    { nombre: "Miyuki Shirogane", rol: "Presidente del consejo", frase: "«Miyuki Shirogane quiere mirar la luna.»", img: "img/ch-shirogane.webp" },
    { nombre: "Yu Ishigami", rol: "Tesorero del consejo", frase: "«Quiero morir.»", img: "img/ch-ishigami.webp" },
    { nombre: "Miko Iino", rol: "Disciplina del consejo", frase: "«Miko Iino no puede amar.»", img: "img/ch-iino.webp" },
    { nombre: "Ai Hayasaka", rol: "Asistente personal", frase: "«Ai Hayasaka quiere conquistarlo.»", img: "img/ch-hayasaka.webp" }
  ];
  const vocesTrack = document.getElementById("vocesTrack");
  const vocesDots = document.getElementById("vocesDots");
  const vocesPausa = document.getElementById("vocesPausa");
  const vocesPrev = document.getElementById("vocesPrev");
  const vocesNext = document.getElementById("vocesNext");
  const vocesBox = document.querySelector(".voces");
  const vozFiguras = [];
  const vozDots = [];
  let vozIdx = 0;
  let vozTimer = null;
  let vozPausada = movimientoReducido;
  let vocesEnPausaTemporal = false;

  function mostrarVoz(idx) {
    if (!vozFiguras.length) return;
    const n = ((idx % vozFiguras.length) + vozFiguras.length) % vozFiguras.length;
    vozIdx = n;
    vozFiguras.forEach((fig, i) => {
      const activa = i === n;
      fig.classList.toggle("activa", activa);
      fig.setAttribute("aria-hidden", activa ? "false" : "true");
    });
    vozDots.forEach((dot, i) => {
      const activa = i === n;
      dot.classList.toggle("activa", activa);
      if (activa) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function programarVoz() {
    if (vozTimer) clearInterval(vozTimer);
    vozTimer = null;
    if (vozPausada || vocesEnPausaTemporal || document.hidden || vozFiguras.length < 2) return;
    vozTimer = setInterval(() => mostrarVoz(vozIdx + 1), 6200);
  }

  function pintarPausaVoz() {
    if (!vocesPausa) return;
    vocesPausa.setAttribute("aria-pressed", vozPausada ? "true" : "false");
    vocesPausa.setAttribute("aria-label", vozPausada ? "Reanudar rotación de frases" : "Pausar rotación de frases");
    const use = vocesPausa.querySelector("use");
    if (use) use.setAttribute("href", vozPausada ? "#i-play" : "#i-pause");
  }

  if (vocesTrack && vocesDots) {
    vocesTrack.innerHTML = "";
    vocesDots.innerHTML = "";
    VOCES.forEach((voz, i) => {
      const fig = document.createElement("figure");
      fig.className = "voz" + (i === 0 ? " activa" : "");
      fig.setAttribute("aria-hidden", i === 0 ? "false" : "true");
      const img = document.createElement("img");
      img.className = "voz-avatar";
      img.src = voz.img;
      img.width = 230;
      img.height = 346;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      const cap = document.createElement("figcaption");
      const quote = document.createElement("blockquote");
      quote.textContent = voz.frase;
      const autor = document.createElement("span");
      autor.className = "voz-autor";
      const strong = document.createElement("strong");
      strong.textContent = voz.nombre;
      autor.appendChild(strong);
      autor.appendChild(document.createTextNode(" · " + voz.rol));
      cap.appendChild(quote);
      cap.appendChild(autor);
      fig.appendChild(img);
      fig.appendChild(cap);
      vocesTrack.appendChild(fig);
      vozFiguras.push(fig);

      const dot = document.createElement("button");
      dot.className = "voz-dot" + (i === 0 ? " activa" : "");
      dot.type = "button";
      dot.setAttribute("aria-label", `Ver frase de ${voz.nombre}`);
      if (i === 0) dot.setAttribute("aria-current", "true");
      dot.addEventListener("click", () => {
        mostrarVoz(i);
        programarVoz();
      });
      vocesDots.appendChild(dot);
      vozDots.push(dot);
    });
    mostrarVoz(0);
    pintarPausaVoz();
    programarVoz();
    if (vocesPausa) {
      vocesPausa.addEventListener("click", () => {
        vozPausada = !vozPausada;
        pintarPausaVoz();
        programarVoz();
      });
    }
    if (vocesPrev) vocesPrev.addEventListener("click", () => { mostrarVoz(vozIdx - 1); programarVoz(); });
    if (vocesNext) vocesNext.addEventListener("click", () => { mostrarVoz(vozIdx + 1); programarVoz(); });
    if (vocesBox) {
      vocesBox.addEventListener("pointerenter", () => {
        if (vozFiguras.length < 2) return;
        vocesEnPausaTemporal = true;
        programarVoz();
      });
      vocesBox.addEventListener("pointerleave", () => {
        vocesEnPausaTemporal = false;
        programarVoz();
      });
      vocesBox.addEventListener("focusin", () => {
        vocesEnPausaTemporal = true;
        programarVoz();
      });
      vocesBox.addEventListener("focusout", () => {
        setTimeout(() => {
          if (vocesBox.contains(document.activeElement)) return;
          vocesEnPausaTemporal = false;
          programarVoz();
        }, 0);
      });
    }
    document.addEventListener("visibilitychange", programarVoz);
  }

  // Operación Kaguya: el consejo elige un capítulo visible al azar
  const btnOperacion = document.getElementById("btnOperacion");
  const btnOperacionLabel = document.getElementById("btnOperacionLabel");
  const operacionResultado = document.getElementById("operacionResultado");
  let operacionTimer = null;
  let operacionEligiendo = false;

  function capitulosVisibles() {
    const lista = [];
    CAPITULOS.forEach((item, i) => {
      if (botones[i] && botones[i].style.display !== "none") lista.push({ item, i });
    });
    return lista;
  }

  function limpiarElegidos() {
    if (!capsGrid) return;
    capsGrid.querySelectorAll(".cap-item.elegido").forEach((el) => el.classList.remove("elegido"));
  }

  function elegirCapituloKaguya() {
    if (!btnOperacion || operacionEligiendo) return;
    const visibles = capitulosVisibles();
    if (!visibles.length) {
      if (operacionResultado) operacionResultado.textContent = "No hay capítulos visibles. Cambia el filtro.";
      if (typeof mostrarToast === "function") mostrarToast("No hay capítulos visibles para elegir.");
      return;
    }
    const elegido = visibles[Math.floor(Math.random() * visibles.length)];
    const finalizar = () => {
      if (operacionTimer) {
        clearInterval(operacionTimer);
        operacionTimer = null;
      }
      limpiarElegidos();
      operacionEligiendo = false;
      btnOperacion.disabled = false;
      btnOperacion.classList.remove("eligiendo");
      if (btnOperacionLabel) btnOperacionLabel.textContent = "Que decida Kaguya";
      const wrap = botones[elegido.i].parentElement;
      if (wrap) wrap.classList.add("elegido");
      if (operacionResultado) operacionResultado.textContent = `Elegido: ${etiquetaCap(elegido.item)}`;
      seleccionarCapitulo(elegido.i, true);
      if (wrap && typeof wrap.scrollIntoView === "function") {
        wrap.scrollIntoView({ behavior: movimientoReducido ? "auto" : "smooth", block: "center" });
      }
      if (typeof mostrarToast === "function") mostrarToast(`Kaguya eligió ${etiquetaCap(elegido.item)}.`);
      setTimeout(() => {
        if (wrap) wrap.classList.remove("elegido");
      }, 1600);
    };
    if (movimientoReducido) {
      finalizar();
      return;
    }
    operacionEligiendo = true;
    btnOperacion.disabled = true;
    btnOperacion.classList.add("eligiendo");
    if (btnOperacionLabel) btnOperacionLabel.textContent = "Consultando al consejo…";
    if (operacionResultado) operacionResultado.textContent = "Leyendo expedientes…";
    let pasos = 0;
    operacionTimer = setInterval(() => {
      pasos++;
      if (pasos >= 10) {
        finalizar();
        return;
      }
      limpiarElegidos();
      const azar = visibles[Math.floor(Math.random() * visibles.length)];
      const wrap = botones[azar.i].parentElement;
      if (wrap) wrap.classList.add("elegido");
    }, 90);
  }
  if (btnOperacion) btnOperacion.addEventListener("click", elegirCapituloKaguya);

  // Revelado escalonado al entrar en pantalla
  if (!movimientoReducido && "IntersectionObserver" in window) {
    const gruposRevelar = new Map();
    const candidatosRevelar = document.querySelectorAll(
      ".section-head, .synopsis, .media-card, .fanbook-ficha, .personaje, .tarjeta-extra, .tarjeta-regla"
    );
    const observadorRevelar = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("revelado");
        observadorRevelar.unobserve(entrada.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    candidatosRevelar.forEach((el) => {
      if (el.classList.contains("revelar")) return;
      const padre = el.parentElement || document.body;
      const n = gruposRevelar.get(padre) || 0;
      gruposRevelar.set(padre, n + 1);
      el.style.setProperty("--reveal-delay", `${Math.min(n, 6) * 60}ms`);
      el.classList.add("revelar");
      observadorRevelar.observe(el);
    });
  }

  // Parallax del hero e inclinación de pósters con puntero fino
  const punteroFino = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  if (!movimientoReducido && punteroFino) {
    const heroEl = document.querySelector(".hero");
    if (heroEl) {
      heroEl.addEventListener("pointermove", (ev) => {
        const r = heroEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const mx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
        const my = ((ev.clientY - r.top) / r.height - 0.5) * 2;
        heroEl.style.setProperty("--mx", mx.toFixed(3));
        heroEl.style.setProperty("--my", my.toFixed(3));
      });
      heroEl.addEventListener("pointerleave", () => {
        heroEl.style.setProperty("--mx", "0");
        heroEl.style.setProperty("--my", "0");
      });
    }
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (ev) => {
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const px = (ev.clientX - r.left) / r.width - 0.5;
        const py = (ev.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--tilt-y", `${(px * 8).toFixed(2)}deg`);
        card.style.setProperty("--tilt-x", `${(-py * 8).toFixed(2)}deg`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-y", "0deg");
        card.style.setProperty("--tilt-x", "0deg");
      });
    });
  }

  // Cabecera con fondo al hacer scroll y sección activa
  const siteHeader = document.querySelector(".site-header");
  const enlacesNav = Array.from(document.querySelectorAll(".site-nav a[href^='#'], .mobile-nav a[href^='#']"));
  const seccionesNav = [];
  enlacesNav.forEach((a) => {
    const id = (a.getAttribute("href") || "").slice(1);
    if (!id || id === "top" || seccionesNav.some((s) => s.id === id)) return;
    const el = document.getElementById(id);
    if (el) seccionesNav.push({ id, el });
  });

  function actualizarNav() {
    if (siteHeader) siteHeader.classList.toggle("scrolled", window.scrollY > 10);
    let actual = window.scrollY < 220 ? "#top" : "";
    if (window.scrollY >= 220) {
      const y = window.scrollY + (siteHeader ? siteHeader.offsetHeight : 0) + 180;
      seccionesNav.forEach((s) => {
        const top = s.el.getBoundingClientRect().top + window.scrollY;
        if (top <= y) actual = "#" + s.id;
      });
    }
    enlacesNav.forEach((a) => {
      const activo = a.getAttribute("href") === actual;
      a.classList.toggle("activo", activo);
      if (activo) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  let navPendiente = false;
  function alHacerScroll() {
    if (navPendiente) return;
    navPendiente = true;
    const ejecutar = () => {
      navPendiente = false;
      actualizarNav();
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(ejecutar);
    else setTimeout(ejecutar, 60);
  }
  window.addEventListener("scroll", alHacerScroll, { passive: true });
  window.addEventListener("resize", alHacerScroll);
  actualizarNav();

      // ===== Integración PWA estable =====
      const PERFIL_KEY = "liwa_profile_name";
      const DEVICE_KEY = "liwa_device_id";
      const AVISO_KEY = "liwa_ultimo_aviso";
      const perfilInput = document.getElementById("perfilNombre");
      perfilInput.value = localStorage.getItem(PERFIL_KEY) || localStorage.getItem(NOMBRE_KEY) || "";
      let deviceId = localStorage.getItem(DEVICE_KEY) || "";
      if (!deviceId) {
        deviceId = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : "web-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEVICE_KEY, deviceId);
      }
      let actividadActual = { tipo: "inicio", detalle: "Navegando en la app" };
      let ultimoEnvioActividad = 0;

      async function reportarActividad(tipo, detalle, forzar) {
        actividadActual = { tipo: tipo, detalle: detalle };
        const ahoraMs = Date.now();
        if (!forzar && ahoraMs - ultimoEnvioActividad < 6000) return;
        ultimoEnvioActividad = ahoraMs;
        try {
          await fetch(apiUrl("/api/actividad"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              dispositivo: deviceId,
              nombre: (localStorage.getItem(PERFIL_KEY) || "").trim(),
              tipo: tipo,
              detalle: detalle
            })
          });
        } catch (e) {}
      }

      function detalleAnimeActual() {
        if (peliculaActual >= 0 && PELICULAS[peliculaActual]) return PELICULAS[peliculaActual].titulo;
        return etiquetaCap(CAPITULOS[indiceActual]);
      }

      perfilInput.addEventListener("input", () => {
        const valor = perfilInput.value.trim().slice(0, 20);
        localStorage.setItem(PERFIL_KEY, valor);
        if (valor) localStorage.setItem(NOMBRE_KEY, valor);
        reportarActividad(actividadActual.tipo, actividadActual.detalle, true);
      });

      player.addEventListener("play", () => {
        reportarActividad("anime", detalleAnimeActual(), true);
      });
      player.addEventListener("pause", () => {
        if (player.ended) return;
        reportarActividad("anime", "En pausa: " + detalleAnimeActual(), true);
      });

      document.querySelectorAll(".lector-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tipo = btn.getAttribute("data-manga");
          const detalle = btn.getAttribute("data-detalle") || "Manga";
          let url = SERVER_URL + "/manga?volumen=16";
          if (tipo === "kaguya") url = SERVER_URL + "/manga?serie=kaguya&capitulo=207";
          else if (tipo === "doujin") url = SERVER_URL + "/manga?serie=doujin&capitulo=35";
          else if (tipo === "fanbook") url = SERVER_URL + "/manga?serie=fanbook&capitulo=1";
          reportarActividad("manga", detalle, true);
          window.open(url, "_blank", "noopener");
        });
      });

      const fanbookPortada = document.querySelector(".fanbook-portada");
      if (fanbookPortada) {
        const portadaRemota = new Image();
        portadaRemota.onload = () => { fanbookPortada.src = portadaRemota.src; };
        portadaRemota.src = mediaUrl("fanbook-01-portada.jpg");
      }
      document.getElementById("linkManga").href = SERVER_URL + "/manga";

      let toastActual = null;
      function mostrarToast(texto) {
        if (toastActual) toastActual.remove();
        toastActual = document.createElement("div");
        toastActual.className = "pwa-toast";
        toastActual.setAttribute("role", "status");
        toastActual.setAttribute("aria-live", "polite");
        toastActual.textContent = texto;
        document.body.appendChild(toastActual);
        setTimeout(() => { if (toastActual) { toastActual.remove(); toastActual = null; } }, 7000);
      }

      async function consultarAvisos() {
        try {
          const desde = Number(localStorage.getItem(AVISO_KEY) || 0);
          const r = await fetch(apiUrl("/api/avisos?desde=" + desde + "&dispositivo=" + encodeURIComponent(deviceId)), { cache: "no-store" });
          if (!r.ok) return;
          const d = await r.json();
          let maxId = desde;
          (d.avisos || []).forEach((a) => {
            if (a.id > maxId) maxId = a.id;
            if (a.id > desde) {
              const texto = (a.titulo || "Love is War") + ": " + (a.texto || "");
              mostrarToast(texto);
              try {
                if ("Notification" in window && Notification.permission === "granted") {
                  new Notification(a.titulo || "Love is War", { body: a.texto || "" });
                }
              } catch (e) {}
            }
          });
          if (typeof d.ultimo === "number" && d.ultimo > maxId) maxId = d.ultimo;
          if (maxId > desde) localStorage.setItem(AVISO_KEY, String(maxId));
        } catch (e) {}
      }

      reportarActividad("inicio", "Navegando en la app", true);
      consultarAvisos();
      setInterval(() => {
        if (!sala.activa) reportarActividad(actividadActual.tipo, actividadActual.detalle, true);
      }, 15000);
      setInterval(consultarAvisos, 15000);

      // Si el túnel rota, la PWA toma la nueva URL sin reinstalar.
      let revisandoTunel = false;
      async function revisarTunel() {
        if (revisandoTunel) return;
        revisandoTunel = true;
        try {
          const nueva = await obtenerConfigRemota();
          if (nueva.server && nueva.server !== SERVER_URL) {
            SERVER_URL = nueva.server;
            CONFIG_ACTUAL = nueva.cfg;
            localStorage.setItem(LS_SERVER, SERVER_URL);
            localStorage.setItem("liwa_config_ts", String(Date.now()));
            document.getElementById("linkManga").href = SERVER_URL + "/manga";
            if (sala.activa) {
              salirSala();
              mostrarToast("El túnel cambió de URL; la sala se cerró. Vuelve a entrar.");
            } else {
              mostrarToast("Túnel actualizado automáticamente.");
            }
            comprobarServidor();
          } else if (nueva.cfg && nueva.cfg.actualizado) {
            CONFIG_ACTUAL = nueva.cfg;
          }
        } catch (e) {}
        finally {
          revisandoTunel = false;
        }
      }
      alFallarServidor = revisarTunel;
      setInterval(() => { if (!document.hidden) revisarTunel(); }, 15000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
          revisarTunel();
          comprobarServidor();
        }
      });
}

main();
