//realizado por Daniel Pérez Chazarra y Sara Ortega Montoya

const WebSocket = require("ws");

const server = new WebSocket.Server({ port: 8080 }, () => {
  console.log("Servidor 3 en raya iniciado en puerto 8080");
});

let jugadores = [];
let tablero = Array(9).fill(null);
let turno = "O";

function enviar(cliente, tipo, datos) {
  cliente.send(JSON.stringify({ tipo, datos }));
}

function enviarATodos(tipo, datos) {
  jugadores.forEach(j => {
    if (j) enviar(j.jugador, tipo, datos);
  });
}

function comprobarGanador() {
  const combinaciones = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];
  for (let [a,b,c] of combinaciones) {
    if (tablero[a] && tablero[a] == tablero[b] && tablero[a] == tablero[c]) {
      return tablero[a]; // devuelve "O" o "X"
    }
  }
  if (!tablero.includes(null)) return "empate";
  return null;
}

function reiniciarPartida() {
  tablero = Array(9).fill(null);
  turno = "O";
  enviarATodos("reinicio", { mensaje: "Nueva partida" });
  enviarATodos("inicio", { mensaje: "Comienza la partida", turno });
}

server.on("connection", (jugador) => {
  if (jugadores.length >= 2) {
    enviar(jugador, "error", { mensaje: "Demasiados jugadores, conexión rechazada" });
    jugador.close();
    return;
  }

  const simbolo = jugadores.length == 0 ? "O" : "X";
  jugadores.push({ jugador, simbolo });

  enviar(jugador, "asignacion", { simbolo });

  if (jugadores.length == 2) {
      enviarATodos("inicio", { mensaje: "Comienza la partida", turno });
  }

  jugador.on("message", (msg) => {
      const paquete = JSON.parse(msg.toString());

      if (paquete.tipo == "tirada") {
          const { posicion, simbolo } = paquete.datos;

          if (simbolo !== turno) {
              enviar(jugador, "error", { mensaje: "No es tu turno" });
              return;
          }
          if (tablero[posicion] !== null) {
              enviar(jugador, "error", { mensaje: "Casilla ocupada" });
              return;
          }

          tablero[posicion] = simbolo;
          turno = simbolo == "O" ? "X" : "O";
          enviarATodos("tirada", { posicion, simbolo, siguiente: turno });

          const ganador = comprobarGanador();
          if (ganador) {
              if (ganador == "empate") {
                  enviarATodos("fin", { mensaje: "Empate" });
              } else {
                  enviarATodos("fin", { mensaje: `Ha ganado ${ganador}` });
              }
              reiniciarPartida();
          }
      }
  });

  jugador.on("close", () => {
      jugadores = jugadores.filter(j => j.jugador !== jugador);
      tablero = Array(9).fill(null);
      turno = "O";
      console.log("Un jugador se desconectó");
  });
});

