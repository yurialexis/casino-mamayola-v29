// Validación común del contrato entre el motor Mamayola y el transporte online.
// No implementa reglas: solo valida el sobre de una acción antes de retransmitirla.
export const ENGINE_ACTIONS = new Set([
  "capture", "build", "queda", "leave-card", "claim-soplada",
  "increase-build", "collect-formation", "mandatory-build", "bot-move"
]);

export function validateEngineAction(message, room, member, now = Date.now()) {
  if (!room || room.status !== "playing") return {ok:false, reason:"La partida no está activa."};
  if (!member) return {ok:false, reason:"El jugador no pertenece a esta sala."};
  if (!message || typeof message !== "object") return {ok:false, reason:"Acción inválida."};
  if (!ENGINE_ACTIONS.has(String(message.actionName || ""))) return {ok:false, reason:"Tipo de jugada no reconocido."};
  if (!room.turnClock) return {ok:false, reason:"El servidor todavía no habilitó el turno."};
  if (Number(message.seat) !== member.seat || member.seat !== room.turnClock.seat)
    return {ok:false, reason:"La acción no corresponde al puesto que tiene el turno."};
  if (Number(message.turnId) !== Number(room.turnClock.turnId)) return {ok:false, reason:"La acción pertenece a un turno anterior."};
  if (room.turnClock.botActive) return {ok:false, reason:"El bot asistente tiene temporalmente el control."};
  if (now >= room.turnClock.deadline) return {ok:false, reason:"El tiempo de esta jugada terminó."};
  if (message.payload == null || typeof message.payload !== "object") return {ok:false, reason:"Faltan los datos de la jugada."};
  let size;
  try { size = JSON.stringify(message.payload).length; } catch { return {ok:false, reason:"Datos de jugada ilegibles."}; }
  if (size > 8000) return {ok:false, reason:"La jugada supera el tamaño permitido."};
  return {ok:true};
}

// El bot no es un jugador de red: solo el anfitrión autorizado puede
// remitir su jugada y únicamente después de que el servidor haya vencido
// el reloj y activado el relevo para ese puesto.
export function validateBotAction(message, room, isHost, now = Date.now()) {
  if (!room || room.status !== "playing") return {ok:false, reason:"La partida no está activa."};
  if (!isHost) return {ok:false, reason:"Solo el controlador autorizado puede remitir la jugada del bot."};
  const clock = room.turnClock;
  if (!clock || !clock.botActive) return {ok:false, reason:"El bot todavía no tiene el control de este turno."};
  if (Number(message?.turnId) !== Number(clock.turnId) || Number(message?.seat) !== Number(clock.seat))
    return {ok:false, reason:"La jugada del bot no corresponde al turno vencido."};
  if (now < Number(clock.deadline)) return {ok:false, reason:"El tiempo del jugador todavía no ha vencido."};
  if (!ENGINE_ACTIONS.has(String(message?.actionName || "")) || message.actionName === "bot-move")
    return {ok:false, reason:"Tipo de jugada del bot no reconocido."};
  if (message.payload == null || typeof message.payload !== "object") return {ok:false, reason:"Faltan los datos de la jugada del bot."};
  let size; try { size=JSON.stringify(message.payload).length; } catch { return {ok:false, reason:"Datos de jugada ilegibles."}; }
  if (size > 8000) return {ok:false, reason:"La jugada del bot supera el tamaño permitido."};
  return {ok:true};
}
