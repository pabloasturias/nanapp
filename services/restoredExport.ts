export interface RestoredExportResult {
    pluginId: string;
    methodName: string;
    success: boolean;
    data?: { cancelled?: boolean };
}

/** Only surface results belonging to the document picker, never arbitrary plugin error data. */
export function restoredExportMessage(result: RestoredExportResult): string | null {
    if (result.pluginId !== 'NanappFiles' || result.methodName !== 'saveFile') return null;
    if (!result.success) return 'No se pudo confirmar el guardado del archivo. Revisa la carpeta elegida antes de volver a exportar.';
    return result.data?.cancelled ? 'Guardado cancelado.' : 'Archivo guardado. Puedes encontrarlo en la carpeta que elegiste.';
}
