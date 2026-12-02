# Maytronics Dolphin

Controle su robot de piscina Maytronics Dolphin (app MyDolphin Plus) desde Gladys. Acceso: **nube**: la integración habla con el servicio en línea de Maytronics, no hay conexión local.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Maytronics Dolphin** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- el **correo** y la **contraseña** de su cuenta MyDolphin Plus;
- el **modo de limpieza por defecto**, usado al encender el robot desde Gladys;
- el **intervalo de actualización**, en segundos (mínimo un minuto).

Guarde: la integración inicia sesión, encuentra su robot y muestra el estado de la conexión. El botón **Probar la conexión** repite el proceso e indica qué falla.

**Cuentas con código de un solo uso.** La app MyDolphin Plus puede iniciar sesión con un código de un solo uso (OTP) en lugar de una contraseña. Gladys necesita una contraseña: créela como se explica en la [integración de la comunidad para Home Assistant](https://github.com/sh00t2kill/dolphin-robot#readme) y úsela aquí.

## Uso

Vaya a **Integraciones → Maytronics Dolphin → Dispositivos** y añada el robot. Ofrece:

- **Limpieza**: encendido inicia un ciclo en el modo por defecto, apagado lo detiene;
- **Tiempo restante** en minutos mientras limpia;
- **Código de error** (0 si todo va bien);
- **LED**: la luz del robot;
- **Señal Wi-Fi**.

## Escenas y paneles

**Disparadores**: _Estado del robot cambiado_ (filtro por el nuevo estado), _Limpieza terminada_, _Error del robot_ (con el código de error).

**Acciones**: _Iniciar un ciclo de limpieza_ (normal, rápido, solo fondo, línea de agua, ultra), _Detener el robot_, _Llevar el robot al borde_ (recogida), _Actualizar el estado del robot_ (devuelve el estado y los minutos restantes).

**Widget** _Robot de piscina_: estado, modo, código de error y tiempo restante, con los botones Iniciar, Detener y Recogida.

## Límites

- El estado se lee por sondeo: puede llegar con unos minutos de retraso (vea el intervalo de actualización).
- El protocolo de la nube de Maytronics no es público: la integración sigue el que descifró la comunidad. Maytronics puede cambiarlo en cualquier momento.
- Un robot por cuenta.
- Funciona en todo el mundo, donde funcione la app MyDolphin Plus.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-maytronics-dolphin/issues). No publique nunca su contraseña ni registros que la contengan.
