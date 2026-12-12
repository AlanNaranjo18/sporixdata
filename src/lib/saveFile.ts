/**
 * Guarda un archivo generado en la app.
 * - En celulares y tablets (pantalla táctil) abre el menú Compartir del sistema, que también
 *   funciona desde el ícono de inicio del iPhone: "Guardar en Archivos", WhatsApp, correo…
 * - En computador, o si no se puede compartir, lo descarga directamente.
 * Devuelve `false` si el usuario cerró el menú Compartir sin elegir nada.
 */
export async function saveFile(blob: Blob, filename: string): Promise<boolean> {
  const file = new File([blob], filename, { type: blob.type });
  // `navigator.share` va antes de cualquier `await`: el celular solo abre Compartir justo después de
  // un toque, por eso el PDF se genera antes y se guarda con un segundo toque (shareMode).
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file], title: filename });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Si compartir falla por otra razón, se intenta la descarga normal.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return true;
}

function canShareFile(file: File): boolean {
  const touch =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return touch && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

/**
 * `true` si `saveFile` abrirá el menú Compartir (celular o tablet). En ese caso el archivo se genera
 * primero y se guarda con un segundo toque.
 */
export function shareMode(): boolean {
  return canShareFile(new File([''], 'reporte.pdf', { type: 'application/pdf' }));
}

/** Lee una imagen del sitio como `data:` (para meterla en el PDF). `null` si no se puede. */
export async function loadDataUrl(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}
