# V8 - sincronización visual del reloj global

Los mensajes `turn-clock` y `turn-timeout` incluyen `serverNow`. Cada navegador calcula un desfase local al recibirlos y dibuja la cuenta regresiva contra la fecha límite del servidor usando ese desfase. Así los teléfonos no dependen de que sus relojes locales estén perfectamente ajustados.

La reconexión vuelve a enviar el reloj actual y no crea un nuevo plazo. Esto mejora la consistencia visual del contador, pero no implementa todavía la ejecución automática del motor ni la sincronización autoritativa de las cartas.
