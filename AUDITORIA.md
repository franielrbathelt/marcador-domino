# Marcador de Dominó · 1.2
Se retira la 1.2 (3). La 1.2 (4) recupera diseño y sonido de 1.1, conserva el selector visual y añade Apariencia con Sistema como opción inicial, Claro y Oscuro.

## Auditoría y decisiones
- app/src/main/assets/app.js reconstruía #app y #overlay al pulsar números, borrar o cambiar equipo. Esto reactivaba fade y rise. Ahora la hoja se monta al abrir y solo cambian cifras, selección y confirmación. Verificar que no pierda scroll ni foco en WebView.
- El valor único e.value cambiaba de destinatario con e.team. Cada lado conserva su borrador. Limpiar afecta al lado seleccionado. Para trasladar una puntuación al editar hay que limpiar el lado original. logic.js conserva t y p y añade other solo cuando puntúan ambos. Se guardan y deshacen juntos. Una versión anterior ignoraría other. Evitar volver a 1.0 con datos nuevos.
- Si ambos superan la meta gana el total mayor. Ante igualdad en la meta la interfaz pide revisar y no guarda. Esta decisión evita otorgar automáticamente la victoria al primero y debe confirmarse con las reglas de la mesa.
- style.css solo hacía flexible .rwrap en horizontal. En vertical el padre recortaba la lista sin limitar su alto. Ahora la lista tiene espacio flexible en las dos orientaciones y el padre puede desplazarse en pantallas bajas. El SVG de compartir solo tenía viewBox. Se reservan 22 px y se permite encoger los botones.
- Historial y Posiciones usan el día local de cierre, con respaldo en la fecha de inicio. Se mantiene el índice original al abrir un resultado filtrado. Posiciones omite jugadores sin partidas del período. Borrar historial sigue siendo global.
- Ajustes permite elegir entre seis muestras en una fila o ajustar tono, saturación y brillo con el dedo. La tinta de equipo se oscurece si hace falta para contraste. Los colores de jugador sirven para identificarlo en Posiciones. Marca 3–5 en marca.svg y res/drawable/ic_launcher_foreground.xml, sobre fondo verde existente. Android 26+ usa el vector adaptativo. index.html permite zoom. app/build.gradle sube a 1.2 (4).
- chivo.wav es un efecto sintetizado local de 1,28 s. Requiere sonido general y berreo activos. Si falla, se intenta el tono habitual. El cierre se guarda antes de reproducir. Verificar timbre en altavoz real.
- Riesgo previo pendiente: save() silencia fallos de localStorage. No usar desinstalación para actualizar sin respaldo. El flujo de GitHub Actions genera debug y no garantiza la misma firma que una instalación anterior.

## Verificación
Ejecutar node qa.cjs desde la raíz con Playwright instalado y Chrome disponible. Pruebas de navegador con datos temporales, sin emulador. Compilar con Java 17, SDK 34 y Gradle 8.9 mediante gradle assembleDebug o el workflow existente Compilar APK. No se incluye APK ni firma.

## Checklist manual Android pendiente
- [ ] Actualizar con firma compatible conservando jugadores, historial y partida v1. Reiniciar y comprobar persistencia.
- [ ] Con 35 rondas deslizar hasta la primera en vertical y horizontal. Rotar con la hoja abierta. Probar teléfono pequeño, nombres largos, fuente ampliada y selector táctil.
- [ ] Pulsar 12, cambiar al rival, pulsar 8 y volver. Probar atajos, retroceso, limpiar y doble toque rápido. Confirmar una sola fila 12/8. Editar, deshacer y comprobar acumulado e historial.
- [ ] Probar cierre simultáneo, empate, deshacer victoria y revancha. Comprobar que no se duplique la partida.
- [ ] En ambas vistas probar Hoy, Todo y Fecha con ayer, una fecha vacía y partidas cercanas a medianoche local. Verificar detalle, compartir y eliminación solo del resultado elegido con datos de prueba.
- [ ] Probar paleta, arrastre, blanco y negro. Cancelar con Atrás, aplicar y reiniciar. Verificar logo y autoría.
- [ ] Verificar silencio al iniciar, tono normal en 200/1, un berreo en 200/0 y 0/200, silencio general, berreo desactivado y archivo ausente. Reabrir historial sin repetir el sonido.

- [ ] Revisar los tres temas al reabrir la app y al cambiar el tema de Android.

