// c:\Vscode\SaasXTAI\frontend\pages\_document.js
import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="es">
      <Head>
        {/* CDN de Bootstrap Icons */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
        
        {/* CDN de intl-tel-input CSS */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/19.2.16/css/intlTelInput.css" />
        
        {/* Scripts JS de intl-tel-input */}
        {/* Es mejor cargarlos aquí directamente para asegurar que estén disponibles globalmente antes de que se monte cualquier componente que los use. */}
        <script src="https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/19.2.16/js/intlTelInput.min.js" strategy="beforeInteractive"></script>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/19.2.16/js/utils.js" strategy="beforeInteractive"></script>
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}