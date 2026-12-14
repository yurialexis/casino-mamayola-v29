/* Adaptador de transporte entre el motor Mamayola y las salas online.
 * No contiene reglas ni modifica el motor local: solo transporta acciones
 * identificadas y entrega eventos/estados recibidos al cliente.
 */
(function (root) {
  'use strict';
  function createAdapter(getSocket, getSeat, getClock) {
    let serial = 0;
    const pending = new Map();
    function emit(type, detail) {
      if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function')
        root.dispatchEvent(new CustomEvent('mamayola:' + type, { detail }));
    }
    function sendAction(actionName, payload) {
      const socket = getSocket();
      const seat = getSeat();
      const clock = getClock();
      if (!socket || socket.readyState !== 1) return { ok:false, reason:'Sin conexión con la sala.' };
      if (!Number.isInteger(seat) || !clock || !Number.isInteger(clock.turnId) || clock.seat !== seat)
        return { ok:false, reason:'Este dispositivo no tiene habilitado el turno.' };
      if (clock.botActive) return { ok:false, reason:'El bot asistente está jugando este turno.' };
      const actionId = 'm' + Date.now().toString(36) + '-' + (++serial).toString(36);
      const message = { type:'action', actionId, actionName:String(actionName), seat, turnId:clock.turnId, payload };
      try {
        socket.send(JSON.stringify(message));
        pending.set(actionId, message);
        return { ok:true, actionId };
      } catch (_) {
        return { ok:false, reason:'No se pudo enviar la jugada.' };
      }
    }
    function receive(message) {
      if (!message || typeof message !== 'object') return;
      if (message.type === 'action-ack' && message.actionId) pending.delete(message.actionId);
      if (message.type === 'action') emit('action', message);
      if (message.type === 'game-state') emit('state', message);
      if (message.type === 'action-replay') emit('replay', message);
      if (message.type === 'state-rejected') emit('state-rejected', message);
    }
    function resendPending() {
      const socket = getSocket();
      if (!socket || socket.readyState !== 1) return 0;
      let count = 0;
      for (const message of pending.values()) {
        // El servidor deduplica actionId; reenviar no debe duplicar la jugada.
        socket.send(JSON.stringify(message)); count++;
      }
      return count;
    }
    return { sendAction, receive, resendPending, pendingCount:() => pending.size };
  }
  root.MamayolaOnlineAdapter = { createAdapter };
})(typeof window !== 'undefined' ? window : globalThis);
