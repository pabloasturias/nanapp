import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { installKeyboardViewport } from './services/keyboardViewport';
installKeyboardViewport();
import './index.css';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/quicksand/400.css';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import { NativeStorage } from './services/StorageService';
import { cleanNativePersonalData } from './services/privacyCleanup';

// App configurada para Android Nativo

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);

// Inicializar almacenamiento persistente antes de montar la UI
NativeStorage.init(cleanNativePersonalData).then(() => {
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
}).catch(() => {
    if (NativeStorage.isErasing()) {
        root.render(<div role="alert" style={{padding:24,color:'white',background:'#0B0F19'}}><h1>El borrado está pendiente</h1><p>No hemos podido terminar de borrar todos los datos. Cierra y vuelve a abrir Nanapp para reintentarlo. Los datos no se cargarán mientras tanto.</p><button onClick={()=>window.location.reload()} style={{padding:16}}>Reintentar borrado</button></div>);
        return;
    }
    root.render(<div role="alert" style={{ padding: 24, color: 'white', background: '#0B0F19' }}>
        <h1>No hemos podido recuperar los datos</h1>
        <p>La copia anterior se ha conservado. Cierra y vuelve a abrir Nanapp. No borres los datos ni reinstales la app.</p>
    </div>);
});
