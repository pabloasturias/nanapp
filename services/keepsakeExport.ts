export async function svgToCanvas(svg: string): Promise<HTMLCanvasElement> {
    await document.fonts.ready;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('No se pudo preparar el recuerdo.')); image.src = url; });
        const canvas = document.createElement('canvas');
        // Twice the social image dimensions for a crisp printed PDF.
        canvas.width = 2160; canvas.height = 2700;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No se pudo preparar la imagen.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally { URL.revokeObjectURL(url); }
}

export async function canvasBytes(canvas: HTMLCanvasElement, type = 'image/png'): Promise<Uint8Array> {
    const blob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value ? resolve(value) : reject(new Error('Export failed')),type,0.95));
    return new Uint8Array(await blob.arrayBuffer());
}

// One-page PDF containing the rendered JPEG. Offsets are measured in bytes, not JS characters.
export function imagePdf(jpeg: Uint8Array, width: number, height: number): Uint8Array {
    const encode = (value: string) => new TextEncoder().encode(value);
    const chunks: Uint8Array[] = [encode('%PDF-1.4\n')];
    let length = chunks[0].length;
    const offsets = [0];
    const push = (value: Uint8Array) => { chunks.push(value); length += value.length; };
    const object = (id: number, value: string, stream?: Uint8Array) => {
        offsets[id] = length;
        push(encode(`${id} 0 obj\n${value}\n`));
        if (stream) { push(encode('stream\n')); push(stream); push(encode('\nendstream\n')); }
        push(encode('endobj\n'));
    };
    object(1,'<< /Type /Catalog /Pages 2 0 R >>');
    object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 540] /Resources << /XObject << /Image 4 0 R >> >> /Contents 5 0 R >>');
    object(4,`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,jpeg);
    const commands=encode('q 432 0 0 540 0 0 cm /Image Do Q');
    object(5,`<< /Length ${commands.length} >>`,commands);
    const xref=length;
    push(encode(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
    const result=new Uint8Array(length);
    let offset=0; for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
    return result;
}
