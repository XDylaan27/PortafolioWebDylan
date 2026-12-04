# Conversor a MP3

La página está en /lab/conversor-mp3. Para ejecutarla localmente, instala las dependencias con `npm ci`, inicia el proyecto con `npm run dev` y abre http://localhost:3000/lab/conversor-mp3.

Para desplegar el portafolio en Vercel, usa el preset Next.js y el comando `npm run build`. La preparación del worker se ejecuta antes de iniciar el desarrollo o compilar. Configura las variables públicas de Supabase que ya usa el portafolio. El conversor no requiere variables adicionales, un servicio de transcodificación ni almacenamiento. Vercel Hobby es una opción gratuita para proyectos personales de uso no comercial que cumplan sus condiciones.

El navegador descarga FFmpeg WebAssembly desde jsDelivr al iniciar la conversión. El video y el MP3 permanecen en el dispositivo. El límite de 100 MiB reduce el consumo de memoria, aunque algunos teléfonos pueden necesitar clips más pequeños. La conversión requiere conexión para cargar FFmpeg y un navegador compatible con WebAssembly y workers.

El campo de YouTube comprueba el formato de la URL. La exportación del video propio se realiza en YouTube Studio, en Contenido y en el menú del video. Luego se selecciona el MP4 en el conversor. Para contenido de terceros, utiliza un archivo que hayas obtenido por un medio autorizado y que tengas permiso para convertir.

- [Términos de YouTube](https://www.youtube.com/t/terms?hl=es)
- [Descargar videos que subiste](https://support.google.com/youtube/answer/56100?hl=es)
- [Políticas de la API de YouTube](https://developers.google.com/youtube/terms/developer-policies)
- [Plan Vercel Hobby](https://vercel.com/docs/plans/hobby)
