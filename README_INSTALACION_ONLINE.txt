CASINO MAMAYOLA ONLINE — CONSTRUCCIÓN EN CURSO

BASE
- public/index.html: juego V3 y panel de acceso a salas.
- worker/index.js: Worker Cloudflare + Durable Object ROOMS.
- wrangler.toml: binding y migración SQLite de ROOMS.
- worker/PROTOCOL.md: protocolo de sala.

IMPLEMENTADO EN ESTA CONSTRUCCIÓN
- Crear sala con código y contraseña.
- Ingresar a sala existente.
- Limitar sala a 2, 3 o 4 participantes.
- Asignar puestos de entrada.
- Sala de espera y comienzo solo cuando está completa.
- Chat general de sala por WebSocket.
- Protocolo de chat directo (private-chat).
- Relay de acciones con validación de que cada socket actúe desde su puesto y numeración de acciones.
- Publicación de snapshots del juego por el anfitrión.

PENDIENTE ANTES DE LLAMARLO ONLINE COMPLETO
- Conectar cada acción del motor de cartas a mensajes `action`.
- Sincronizar un único estado de partida y aplicar jugadas remotas a la interfaz de cada teléfono.
- Validar en servidor la secuencia de turnos y las reglas de jugada (no confiar en snapshots enviados por el navegador).
- Reconexión y recuperación de puesto.
- Sustitución de participante al terminar la partida.
- Integrar chat privado en la interfaz y definir identidad/selección de destinatario.
- QR voluntario con destino de apoyo confirmado por el usuario.
- Pruebas reales entre celulares.

NO PUBLICAR COMO VERSIÓN FINAL NI BORRAR LA INSTALACIÓN ACTUAL.
