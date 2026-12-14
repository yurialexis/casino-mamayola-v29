# Protocolo WebSocket de ROOMS

Endpoint: `wss://<dominio>/api/room/<CODIGO>?token=<token-estable>`

Mensajes cliente -> servidor:
- `create`: `{type,name,code,password,players,mode}`
- `join`: `{type,name,code,password}`
- `start`: solo anfitrión; exige sala completa.
- `chat`: mensaje visible a toda la sala.
- `private-chat`: `{type,to,text}` mensaje directo al token de otro participante.
- `action`: `{type,seat,actionName,payload}`; el servidor verifica que el puesto corresponda al socket y numera la acción.
- `game-state`: snapshot; por ahora solo el anfitrión puede publicarlo.

Mensajes servidor -> cliente:
- `connected`, `joined`, `room`, `started`, `chat`, `private-chat`, `action`, `game-state`, `error`.

Límite conocido: el relay de acciones y snapshots es infraestructura de transporte. La lógica de turnos y el motor de cartas aún deben conectarse a este protocolo y validarse en servidor antes de considerar las partidas competitivas seguras.
\nReconexión: si el token persistente ya pertenece a un puesto, se restaura ese mismo puesto incluso cuando la sala está llena; un token nuevo no puede ocupar una sala completa.\n
## Temporizador de turno (infraestructura de servidor)
- El motor debe comunicar el puesto cuyo turno acaba de comenzar; no se presupone un puesto inicial ni se altera la decisión del motor.
- El anfitrión comunica cada cambio de turno con `{type:"turn-clock", seat, duration:120000}`; el servidor limita la duración a 120 segundos y programa un Durable Object alarm.
- Al vencer, el servidor emite `turn-timeout` y marca `botActive=true` para ese puesto. El estado queda persistido.
- Si el mismo token vuelve a conectarse, el servidor restaura el puesto sin reiniciar ni ampliar el reloj del turno.
- Esta fase implementa reloj, vencimiento y recuperación del control. La ejecución de una jugada automática por el motor inteligente y el enlace de cada acción del motor al protocolo siguen pendientes; no se debe presentar todavía como sustitución automática jugable.

## Reloj de turno (integración pendiente con el motor)

- El motor/anfitrión debe emitir `turn-clock` al comenzar cada turno real, indicando `seat` y `duration` (el servidor limita a 120.000 ms).
- El Durable Object agenda una alarma; al vencer, emite `turn-timeout` con `seat` y `turnId` y marca `botActive=true`.
- El cliente del motor debe escuchar ese evento y ejecutar el bot inteligente para ese puesto. **Ese adaptador de motor todavía no está implementado**, por lo que el evento de timeout aún no realiza por sí solo una jugada.
- Si el mismo jugador vuelve a conectarse con su token, recupera su puesto. La reconexión NO concede tiempo adicional: el reloj global del turno conserva su hora límite. Si el plazo ya venció y el bot está ejecutando esa jugada, el bot la termina; el jugador retoma el control en su siguiente turno. Cada nuevo turno real inicia un único plazo nuevo de hasta 120 segundos para el jugador cuyo turno corresponde.
- Al comenzar la partida se elimina cualquier alarma vieja; el reloj espera a que el motor anuncie el primer turno para no asumir incorrectamente qué asiento empieza.
