# Marcador de Dominó

App Android sin permisos y sin Internet. Guarda todo en el dispositivo.

## Cómo obtener el APK

**Opción A – Android Studio (la más fácil)**
1. Instala Android Studio y abre esta carpeta (`File > Open`).
2. Espera a que sincronice y ejecuta `Build > Build APK(s)`.
3. El archivo queda en `app/build/outputs/apk/debug/app-debug.apk`.

**Opción B – GitHub (sin instalar nada)**
1. Sube esta carpeta a un repositorio nuevo en GitHub.
2. Ve a `Actions > Compilar APK > Run workflow`.
3. Descarga `MarcadorDomino-apk` desde los artefactos.

**Opción C – Terminal** (con JDK 17 y Android SDK): `gradle assembleDebug`

Para instalarlo en el teléfono, activa "instalar apps de orígenes desconocidos" y abre el .apk.

## Probar ya mismo, sin APK
Abre `app/src/main/assets/index.html` en el navegador del teléfono o PC: es la misma app.

## Estructura
- `app/src/main/assets/` → la app (index.html, style.css, logic.js, app.js)
- `MainActivity.java` → WebView, botón atrás, compartir, pantalla siempre encendida
