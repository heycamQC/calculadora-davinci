# Estabilidad y actualización de datos — F12.08.1.1

- Tarifas y campañas se consultan al cargar la aplicación. La fecha de vigencia de campañas se reevalúa cada 30 segundos y al recuperar el foco de la ventana, usando America/La_Paz.
- Cambios administrativos en campañas (precios, fechas, activación) requieren recargar la aplicación; la publicación CSV de Google Sheets puede tener un retraso. No se garantiza sincronización instantánea.
- Cupos se consultan al entrar al resumen; no constituyen una reserva ni garantizan disponibilidad posterior. Se descartan los datos anteriores al cambiar de paso.
- Tarifas y cupos tienen un límite de ocho segundos para descarga HTTP y cuerpo de respuesta. Si fallan, se utilizan los estados de error existentes. Las consultas de cupos se cancelan al salir del resumen.
- La configuración de prueba de nivel se consulta al montar el resumen; un error oculta la tarjeta. El servicio no forma parte del precio del curso.
- Copiar `.env.example` a `.env` local y completar las variables. Las variables VITE_ son públicas en el navegador: no incluir secretos. No versionar `.env`.
- Ejecutar `npm test` y `npm run build` antes de publicar.
