# Luzboa / Coopérnico (indexé)

Precios OMIE horarios para ofertas eléctricas indexadas en Portugal (Luzboa, Coopérnico y similares).

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Luzboa / Coopérnico (indexé)** y haga clic en **Instalar**. La integración necesita internet (nube) y está pensada para Portugal.

## Configuración

Los precios vienen del mercado diario OMIE (gratis, sin cuenta ni clave). En la pestaña **Configuración**, introduzca las condiciones de su contrato para que el precio de la tarifa coincida con su factura:

- **Margen del comercializador**, **pérdidas de red**, **acceso a la red** e **IVA**: el precio de la tarifa es `((spot × (1 + pérdidas)) + margen + acceso) × (1 + IVA)`, en EUR/kWh. Los valores por defecto son orientativos, no los de un comercializador.
- **Umbrales bajo / alto**: definen el nivel de precio (bajo, normal, alto).
- **Intervalo de actualización**: frecuencia de lectura de los precios (mínimo un minuto).

El botón **Probar la conexión con OMIE** comprueba que el servicio responde.

## Dispositivos

Un dispositivo, **Indexed tariff (OMIE Portugal)**, con cuatro valores en EUR/kWh: precio de la tarifa actual, precio spot OMIE actual, precio mínimo y máximo del día.

## Escenas y paneles

**Disparadores**

- _Nivel de precio cambiado_: el precio pasó a otro nivel; filtro por el nuevo nivel. Variables: `level`, `previous_level`, `price`.
- _Precios de mañana publicados_: OMIE publicó el día siguiente (hacia las 13:00 CET). Variables: `date`, `min_price`, `max_price`, `average_price`.

**Acciones**

- _Actualizar los precios_: lee OMIE ahora. Salidas: `tariff_price`, `level`, `min_price`, `max_price`.
- _Encontrar la franja más barata_: encuentra el periodo más barato (duración, horizonte de búsqueda). Salidas: `found`, `start`, `starts_in_minutes`, `average_price`.

**Widget**: _Precios de la electricidad_ muestra el precio actual, mínimo y máximo, la curva, el nivel de precio, las mejores 2 horas y un botón para actualizar.

## Conviene saber

OMIE publica en hora española (CET/CEST), Portugal va una hora por detrás. Los precios de mañana aparecen hacia las 13:00 CET, los de pasado mañana aún no existen.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-luzboa-coopernico-indexe/issues).
