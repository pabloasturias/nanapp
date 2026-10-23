export async function svgToCanvas(svg: string, width = 2160): Promise<HTMLCanvasElement> {
    await document.fonts.ready;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const image = new Image();
    try {
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('No se pudo preparar el recuerdo.')); image.src = url; });
        const canvas = document.createElement('canvas');
        canvas.width = width; canvas.height = Math.round(width * image.naturalHeight / image.naturalWidth);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No se pudo preparar la imagen.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas;
    } finally { image.onload = null; image.onerror = null; image.src = ''; URL.revokeObjectURL(url); }
}

/** Re-encode a local raster without EXIF/location metadata; never persist the source photo. */
export async function prepareKeepsakePhoto(file: File): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Elige una foto JPG, PNG o WebP.');
    if (!file.size || file.size > 20 * 1024 * 1024) throw new Error('Elige una foto de menos de 20 MB.');
    const url = URL.createObjectURL(file);
    const photo = new Image();
    const canvas=document.createElement('canvas');
    try {
        await new Promise<void>((resolve,reject)=>{
            photo.onload=()=>resolve(); photo.onerror=()=>reject(new Error('No se ha podido abrir esta foto. Prueba con otra en JPG o PNG.')); photo.src=url;
        });
        const ratio=Math.min(1,1600/Math.max(photo.naturalWidth,photo.naturalHeight));
        canvas.width=Math.max(1,Math.round(photo.naturalWidth*ratio)); canvas.height=Math.max(1,Math.round(photo.naturalHeight*ratio));
        const context=canvas.getContext('2d');
        if(!context)throw new Error('No se ha podido preparar la foto.');
        context.fillStyle='#f8f3ec'; context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(photo,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/jpeg',0.9);
    } finally { canvas.width=0; canvas.height=0; photo.onload=null; photo.onerror=null; photo.src=''; URL.revokeObjectURL(url); }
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
    const pageHeight = 432 * height / width;
    object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 432 ${pageHeight}] /Resources << /XObject << /Image 4 0 R >> >> /Contents 5 0 R >>`);
    object(4,`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,jpeg);
    const commands=encode(`q 432 0 0 ${pageHeight} 0 0 cm /Image Do Q`);
    object(5,`<< /Length ${commands.length} >>`,commands);
    const xref=length;
    push(encode(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
    const result=new Uint8Array(length);
    let offset=0; for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
    return result;
}
