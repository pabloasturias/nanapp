/** Keep binary payloads out of activity-result calls and Android saved-instance state. */
export interface PreparedFileBridge {
    beginFile(options: { size: number }): Promise<{ token: string }>;
    appendFile(options: { token: string; offset: number; base64: string }): Promise<void>;
    discardFile(options: { token: string }): Promise<void>;
}

export const FILE_CHUNK_BYTES = 96 * 1024;
export const MAX_EXPORT_BYTES = 32 * 1024 * 1024;

export async function withPreparedFile<T>(bridge: PreparedFileBridge, data: Uint8Array, use: (token: string) => Promise<T>): Promise<T> {
    if (!data.length || data.length > MAX_EXPORT_BYTES) throw new Error('El archivo está vacío o es demasiado grande para exportarlo.');
    const { token } = await bridge.beginFile({ size: data.length });
    try {
        for (let offset = 0; offset < data.length; offset += FILE_CHUNK_BYTES) {
            const chunk = data.subarray(offset, offset + FILE_CHUNK_BYTES);
            let binary = '';
            for (let index = 0; index < chunk.length; index += 8192) binary += String.fromCharCode(...chunk.subarray(index, index + 8192));
            await bridge.appendFile({ token, offset, base64: btoa(binary) });
        }
        return await use(token);
    } finally {
        // Cleanup must not hide a successful save or the original transfer error.
        await bridge.discardFile({ token }).catch(() => {});
    }
}
