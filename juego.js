// =========================================
// 1. LISTA DE TIPS ECOLÓGICOS (AGUA Y MINI SPLIT)
// =========================================
const listaTips = [
  "Limpia los filtros de tu mini split cada 15 o 30 días para mantener un buen flujo de aire y evitar que consuma energía de más.",
  "Cierra la llave mientras te cepillas los dientes o enjabonas los platos. ¡Puedes ahorrar varios litros de agua!",
  "Mantén tu mini split a 24 °C o 25 °C para reducir el consumo de electricidad sin perder comodidad.",
  "Reutiliza el agua del último enjuague de la lavadora para trapear pisos o limpiar patios.",
  "Revisa que las puertas y ventanas estén cerradas cuando utilices el mini split para evitar que escape el aire frío.",
  "Repara las llaves que gotean. Una pequeña fuga puede desperdiciar muchos litros de agua al día.",
  "Apaga tu mini split cuando salgas de casa por varias horas. Evita consumir energía enfriando habitaciones vacías.",
  "Utiliza una cubeta en lugar de una manguera para lavar tu automóvil. Así evitarás desperdiciar grandes cantidades de agua.",
  "Limpia periódicamente el drenaje de tu mini split y aprovecha el agua de condensación para limpiar pisos.",
  "Toma duchas más cortas y cierra la llave mientras te enjabonas. ¡Cada minuto cuenta para ahorrar agua!"
];

// =========================================
// 2. VARIABLES DE ESTADO DEL JUEGO
// =========================================
let nivelActual = 1;
let tamanoTablero = 4;        // Cambia dinámicamente: 4, 5 o 6
let respaldoNivelActual = []; // Guarda el mapa del nivel por si se presiona Reiniciar
let tableroActual = [];
let celdasDOM = [];           // Referencias a los elementos dibujados: celdasDOM[fila][col]
let movimientosRestantes = 0;
let movimientosTotales = 0;   // Movimientos con los que arranca el nivel
let movimientosIdeales = 0;   // Giros mínimos de la ruta base (para las estrellas)
let juegoTerminado = false;
let tipsDisponibles = [];     // Bolsa de tips sin repetir
let temporizadorVictoria = null;

const RETRASO_POR_PIEZA = 0.08; // Segundos de retraso del agua entre una pieza y la siguiente

// Referencias a elementos del HTML
const contenedorTablero = document.getElementById("tablero");
const spanNivel = document.getElementById("nivel-actual");
const spanMovimientos = document.getElementById("contador-movimientos");
const textoTip = document.getElementById("texto-tip");
const cajaMensaje = document.getElementById("mensaje-estado");
const zonaInferior = document.getElementById("zona-inferior");
const btnReiniciar = document.getElementById("btn-reiniciar");

// =========================================
// 3. DEFINICIÓN DE ABERTURAS POR TUBERÍA
// =========================================
// Orden: [Arriba, Derecha, Abajo, Izquierda]
const aberturasBase = {
  grifo:  [0, 1, 1, 0], // Saca agua hacia la derecha y hacia abajo
  planta: [1, 0, 0, 1], // Recibe agua desde arriba o desde la izquierda
  recta:  [0, 1, 0, 1],
  curva:  [1, 1, 0, 0],
  t:      [1, 1, 1, 0],
  cruz:   [1, 1, 1, 1]
};

// Calcula hacia dónde apunta una pieza según su rotación actual
function obtenerConexiones(celda) {
  let lados = [...aberturasBase[celda.tipo]];
  if (celda.tipo === "grifo" || celda.tipo === "planta") return lados;

  for (let i = 0; i < celda.rot; i++) {
    lados.unshift(lados.pop());
  }
  return lados;
}

// =========================================
// 4. SELECCIÓN DE TIPS SIN REPETIR (CICLO FOR)
// =========================================
function mostrarTipSinRepetir() {
  if (tipsDisponibles.length === 0) {
    for (let i = 0; i < listaTips.length; i++) {
      tipsDisponibles.push(listaTips[i]);
    }
  }

  const indiceAleatorio = Math.floor(Math.random() * tipsDisponibles.length);
  textoTip.textContent = tipsDisponibles[indiceAleatorio];
  tipsDisponibles.splice(indiceAleatorio, 1);
}

// =========================================
// 5. CALCULAR TAMAÑO Y MOVIMIENTOS BASE SEGÚN NIVEL
// =========================================
function configurarDificultad() {
  if (nivelActual <= 4) {
    tamanoTablero = 4;
    movimientosTotales = 9;
  } else if (nivelActual <= 8) {
    tamanoTablero = 5;
    movimientosTotales = 13;
  } else {
    tamanoTablero = 6;
    movimientosTotales = Math.max(14, 18 - Math.floor((nivelActual - 6) / 2));
  }
}

// =========================================
// 6. GENERADOR DE NIVELES INFINITOS DINÁMICOS
// =========================================
// Devuelve { mapa, ideal }: el mapa y los giros mínimos de la ruta base.
function generarMapaAleatorio(tamano) {
  const ultimo = tamano - 1;
  const mapa = Array.from({ length: tamano }, () => Array(tamano).fill(null));
  mapa[0][0] = { tipo: "grifo", rot: 0 };
  mapa[ultimo][ultimo] = { tipo: "planta", rot: 0 };
  let ideal = 0;

  // Paso A: Crear ruta segura desde (0,0) hasta la esquina inferior derecha
  const ruta = [[0, 0]];
  let f = 0, c = 0;

  while (f < ultimo || c < ultimo) {
    if (f === ultimo) c++;
    else if (c === ultimo) f++;
    else if (Math.random() < 0.5) f++;
    else c++;
    ruta.push([f, c]);
  }

  // Paso B: Colocar la pieza exacta con su rotación correcta y luego desordenarla
  for (let i = 1; i < ruta.length - 1; i++) {
    const [prevF, prevC] = ruta[i - 1];
    const [actF, actC] = ruta[i];
    const [sigF, sigC] = ruta[i + 1];

    // Determinar qué lados necesita conectar (0:Arriba, 1:Derecha, 2:Abajo, 3:Izquierda)
    const ladosNecesarios = [0, 0, 0, 0];
    if (prevF < actF || sigF < actF) ladosNecesarios[0] = 1; // Arriba
    if (prevC > actC || sigC > actC) ladosNecesarios[1] = 1; // Derecha
    if (prevF > actF || sigF > actF) ladosNecesarios[2] = 1; // Abajo
    if (prevC < actC || sigC < actC) ladosNecesarios[3] = 1; // Izquierda

    const tipo = (prevF === sigF || prevC === sigC) ? "recta" : "curva";

    // Encontrar cuál rotación (0..3) coincide exactamente con la solución
    let rotCorrecta = 0;
    for (let r = 0; r < 4; r++) {
      const prueba = obtenerConexiones({ tipo, rot: r });
      if (prueba.every((val, idx) => val === ladosNecesarios[idx])) {
        rotCorrecta = r;
        break;
      }
    }

    // Desordenar la pieza. La recta se ve igual a 0° y a 180°, así que solo
    // usa 1 o 3 giros: de lo contrario podría quedar ya resuelta.
    const desfase = (tipo === "recta")
      ? (Math.random() < 0.5 ? 1 : 3)
      : Math.floor(Math.random() * 3) + 1;
    const rotInicial = (rotCorrecta + desfase) % 4;
    mapa[actF][actC] = { tipo, rot: rotInicial };

    // Giros mínimos que necesita esta pieza para quedar bien
    for (let d = 0; d < 4; d++) {
      const prueba = obtenerConexiones({ tipo, rot: (rotInicial + d) % 4 });
      if (prueba.every((val, idx) => val === ladosNecesarios[idx])) {
        ideal += d;
        break;
      }
    }
  }

  // Paso C: Rellenar el resto sin piezas 'cruz' para evitar caminos regalados
  const tiposPiezas = ["recta", "curva", "t"];

  for (let fila = 0; fila < tamano; fila++) {
    for (let col = 0; col < tamano; col++) {
      if (!mapa[fila][col]) {
        const tipoRandom = tiposPiezas[Math.floor(Math.random() * tiposPiezas.length)];
        let rotRandom = Math.floor(Math.random() * 4);

        // Si está pegada al grifo, evitar que conecte con él desde el inicio
        if (fila === 0 && col === 1) {
          while (obtenerConexiones({ tipo: tipoRandom, rot: rotRandom })[3] === 1) {
            rotRandom = (rotRandom + 1) % 4;
          }
        }
        if (fila === 1 && col === 0) {
          while (obtenerConexiones({ tipo: tipoRandom, rot: rotRandom })[0] === 1) {
            rotRandom = (rotRandom + 1) % 4;
          }
        }

        mapa[fila][col] = { tipo: tipoRandom, rot: rotRandom };
      }
    }
  }

  return { mapa, ideal };
}

// =========================================
// 7. INICIAR Y DIBUJAR EL NIVEL
// =========================================
function iniciarNivel(nuevoMapa = true) {
  clearTimeout(temporizadorVictoria); // Por si se reinicia mientras el agua aún "viaja"
  juegoTerminado = false;

  if (nuevoMapa) {
    configurarDificultad();
    const generado = generarMapaAleatorio(tamanoTablero);
    respaldoNivelActual = generado.mapa;
    movimientosIdeales = generado.ideal;

    // Garantiza que el nivel siempre se pueda resolver, con 2 movimientos de margen
    movimientosTotales = Math.max(movimientosTotales, movimientosIdeales + 2);
    mostrarTipSinRepetir();
  }

  movimientosRestantes = movimientosTotales;

  // 'giro' guarda los grados acumulados (90, 180, 270, 360, 450...) para que
  // la animación siempre avance hacia adelante, sin rebobinar al pasar de 270° a 0°.
  tableroActual = respaldoNivelActual.map(fila =>
    fila.map(celda => ({ ...celda, tieneAgua: false, dist: 0, giro: celda.rot * 90 }))
  );

  contenedorTablero.style.gridTemplateColumns = `repeat(${tamanoTablero}, 1fr)`;

  spanNivel.textContent = nivelActual;
  spanMovimientos.textContent = movimientosRestantes;
  ocultarMensaje();

  calcularFlujoAgua();
  construirTablero();
  actualizarTablero();
}

// Crea las celdas UNA sola vez por nivel. Después solo se actualizan,
// así las transiciones CSS (giro y agua) sí se pueden animar.
function construirTablero() {
  contenedorTablero.innerHTML = "";
  celdasDOM = [];

  for (let fila = 0; fila < tamanoTablero; fila++) {
    celdasDOM[fila] = [];

    for (let col = 0; col < tamanoTablero; col++) {
      const pieza = tableroActual[fila][col];
      const divCelda = document.createElement("div");
      divCelda.classList.add("celda");
      let divTubo = null;

      if (pieza.tipo === "grifo" || pieza.tipo === "planta") {
        divCelda.classList.add("fija");
        const emoji = document.createElement("span");
        emoji.classList.add("emoji");

        if (pieza.tipo === "grifo") {
          emoji.textContent = "🚰";
        } else {
          emoji.textContent = "🌱";
          divCelda.classList.add("meta");
        }
        divCelda.appendChild(emoji);
      } else {
        divTubo = document.createElement("div");
        divTubo.classList.add("tubo", pieza.tipo);

        ["arriba", "abajo", "izquierda", "derecha"].forEach(dir => {
          const brazo = document.createElement("div");
          brazo.classList.add("brazo", dir);
          divTubo.appendChild(brazo);
        });

        divCelda.appendChild(divTubo);

        // Accesible con teclado: Tab para moverse, Enter o Espacio para girar
        divCelda.tabIndex = 0;
        divCelda.setAttribute("role", "button");
        divCelda.setAttribute("aria-label", `Girar pieza fila ${fila + 1}, columna ${col + 1}`);
        divCelda.addEventListener("click", () => girarPieza(fila, col));
        divCelda.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            girarPieza(fila, col);
          }
        });
      }

      celdasDOM[fila][col] = { celda: divCelda, tubo: divTubo };
      contenedorTablero.appendChild(divCelda);
    }
  }
}

// Aplica al DOM el estado actual (giro y agua) sin reconstruir nada
function actualizarTablero() {
  for (let fila = 0; fila < tamanoTablero; fila++) {
    for (let col = 0; col < tamanoTablero; col++) {
      const pieza = tableroActual[fila][col];
      const { celda, tubo } = celdasDOM[fila][col];

      // El agua se enciende con retraso según su distancia al grifo,
      // pero se apaga al instante cuando se corta el camino.
      const retraso = pieza.tieneAgua ? `${pieza.dist * RETRASO_POR_PIEZA}s` : "0s";

      if (pieza.tipo === "planta") {
        celda.style.setProperty("--retraso", retraso);
        celda.classList.toggle("regada", pieza.tieneAgua);
      } else if (tubo) {
        tubo.style.setProperty("--retraso", retraso);
        tubo.style.transform = `rotate(${pieza.giro}deg)`;
        tubo.classList.toggle("con-agua", pieza.tieneAgua);
      }
    }
  }
}

// =========================================
// 8. GIRAR PIEZA Y VALIDAR FLUJO DE AGUA
// =========================================
function girarPieza(fila, col) {
  if (juegoTerminado) return;

  const pieza = tableroActual[fila][col];
  pieza.rot = (pieza.rot + 1) % 4; // Para la lógica de conexiones
  pieza.giro += 90;                // Para la animación (se acumula)
  movimientosRestantes--;
  spanMovimientos.textContent = movimientosRestantes;

  const llegoALaMeta = calcularFlujoAgua();
  actualizarTablero();

  if (llegoALaMeta) {
    manejarVictoria();
  } else if (movimientosRestantes <= 0) {
    manejarDerrota();
  }
}

function calcularFlujoAgua() {
  const ultimo = tamanoTablero - 1;

  for (let f = 0; f < tamanoTablero; f++) {
    for (let c = 0; c < tamanoTablero; c++) {
      tableroActual[f][c].tieneAgua = false;
      tableroActual[f][c].dist = 0;
    }
  }

  const cola = [[0, 0]];
  tableroActual[0][0].tieneAgua = true;

  const direcciones = [
    [-1, 0, 0, 2],
    [0, 1, 1, 3],
    [1, 0, 2, 0],
    [0, -1, 3, 1]
  ];

  while (cola.length > 0) {
    const [f, c] = cola.shift();
    const actual = tableroActual[f][c];
    const conexionesActual = obtenerConexiones(actual);

    for (const [df, dc, ladoOut, ladoIn] of direcciones) {
      const nf = f + df;
      const nc = c + dc;

      if (nf >= 0 && nf < tamanoTablero && nc >= 0 && nc < tamanoTablero) {
        const vecina = tableroActual[nf][nc];
        if (!vecina.tieneAgua) {
          const conexionesVecina = obtenerConexiones(vecina);
          if (conexionesActual[ladoOut] === 1 && conexionesVecina[ladoIn] === 1) {
            vecina.tieneAgua = true;
            vecina.dist = actual.dist + 1; // Distancia al grifo: define el retraso de la animación
            cola.push([nf, nc]);
          }
        }
      }
    }
  }

  return tableroActual[ultimo][ultimo].tieneAgua;
}

// =========================================
// 9. MENSAJES, VICTORIA, DERROTA Y REINICIO
// =========================================
function mostrarMensaje(clase, html) {
  cajaMensaje.className = `mensaje-estado ${clase}`;
  cajaMensaje.innerHTML = html;
  zonaInferior.classList.add("con-mensaje");
}

function ocultarMensaje() {
  cajaMensaje.className = "mensaje-estado";
  cajaMensaje.textContent = "";
  zonaInferior.classList.remove("con-mensaje");
}

function calcularEstrellas(usados) {
  if (usados <= movimientosIdeales) return 3;
  if (usados <= movimientosIdeales + 2) return 2;
  return 1;
}

function manejarVictoria() {
  juegoTerminado = true; // Bloquea los clics mientras el agua llega a la planta

  const ultimo = tamanoTablero - 1;
  const distanciaMeta = tableroActual[ultimo][ultimo].dist;
  const esperaMs = distanciaMeta * RETRASO_POR_PIEZA * 1000 + 450;

  const usados = movimientosTotales - movimientosRestantes;
  const estrellas = calcularEstrellas(usados);
  const textoEstrellas = "⭐".repeat(estrellas) + "☆".repeat(3 - estrellas);

  let avisoCrecimiento = "";
  if (nivelActual === 3) avisoCrecimiento = "<span class=\"detalle\">¡Prepárate! El tablero sube a 5x5</span>";
  if (nivelActual === 6) avisoCrecimiento = "<span class=\"detalle\">¡Modo experto! El tablero sube a 6x6</span>";

  // El mensaje aparece cuando el agua termina de llegar a la planta
  temporizadorVictoria = setTimeout(() => {
    mostrarMensaje("ganaste", `
      ¡Nivel ${nivelActual} completado sin fugas! 💧🌱
      <div class="estrellas" aria-label="${estrellas} de 3 estrellas">${textoEstrellas}</div>
      <span class="detalle">Movimientos usados: ${usados} (máx. ${movimientosIdeales} para 3 ⭐)</span>
      ${avisoCrecimiento}
      <button type="button" onclick="siguienteNivel()">Siguiente Nivel ➔</button>
    `);
  }, esperaMs);
}

function siguienteNivel() {
  nivelActual++;
  iniciarNivel(true);
}

function manejarDerrota() {
  juegoTerminado = true;
  mostrarMensaje("perdiste", "¡Se agotaron los movimientos! El tanque se vació por fugas. Presiona Reiniciar.");
}

btnReiniciar.addEventListener("click", () => iniciarNivel(false));

// Arrancar el juego en el nivel 1
iniciarNivel(true);