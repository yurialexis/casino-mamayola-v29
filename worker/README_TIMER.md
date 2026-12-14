# Regla del reloj por turno

- Existe un solo reloj activo por sala: corresponde únicamente al puesto cuyo turno está en curso.
- Cada nuevo turno real crea un nuevo `turnId` y dispone de un máximo de 120 segundos.
- Todos los clientes reciben el mismo `startedAt`, `deadline` y `serverNow`; cada celular muestra el tiempo restante calculado contra ese mismo plazo del servidor.
- La reconexión no crea un reloj paralelo ni reinicia/amplía el plazo. El jugador recibe el reloj vigente.
- Si el plazo vence, el servidor activa el estado de asistencia del bot para ese puesto. Si el bot ya empezó la jugada, termina esa acción; el jugador retoma el control en su siguiente turno.
- El reloj no es una cuota acumulada por jugador: se renueva una sola vez cuando comienza el siguiente turno, nunca por reconectarse.

**Estado de integración:** el Worker administra y anuncia el reloj y el relevo, pero el motor de cartas todavía debe emitir el cambio de turno real y ejecutar la jugada del bot asistente. Este paquete sigue siendo de construcción, no una versión lista para instalar.
