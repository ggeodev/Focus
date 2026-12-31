/** Ferramentas de imagem (somente navegador): reduzir fotos grandes para caberem no armazenamento local. */

export const MAX_INPUT_BYTES = 30 * 1024 * 1024;

export class ImageError extends Error {}

export const assertImage = (file: Blob) => {
  if (!file.type.startsWith('image/')) throw new ImageError('Esse arquivo não é uma imagem.');
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('A imagem é grande demais (limite de 30 MB).');
};

const loadDrawable = async (file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> => {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() };
    } catch { /* cai para <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new ImageError('Não consegui abrir essa imagem. Formatos como HEIC podem não ser suportados pelo navegador.'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
};

export interface ResizedImage { dataUrl: string; width: number; height: number }

/** Reduz a imagem para no máximo `maxSide` px no maior lado e devolve um data URL. */
export const resizeImage = async (
  file: Blob,
  opts: { maxSide?: number; quality?: number } = {}
): Promise<ResizedImage> => {
  assertImage(file);
  const maxSide = opts.maxSide ?? 1600;
  const quality = opts.quality ?? 0.85;
  const { source, width, height, release } = await loadDrawable(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    // PNG pequeno (print, diagrama) mantém nitidez e transparência; o resto vira JPEG
    const keepPng = file.type === 'image/png' && file.size < 700 * 1024;
    if (!keepPng) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(source, 0, 0, w, h);
    const dataUrl = keepPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
    return { dataUrl, width: w, height: h };
  } finally {
    release();
  }
};

export interface CropState { zoom: number; offsetX: number; offsetY: number } // offsets em fração (-1..1) do espaço livre

/** Desenha o recorte quadrado de `source` em `ctx` (size x size). Mesma conta na prévia e no arquivo final. */
export const drawCrop = (
  ctx: CanvasRenderingContext2D, source: CanvasImageSource, width: number, height: number, crop: CropState, size: number
) => {
  const base = Math.min(width, height);          // maior quadrado possível
  const side = base / Math.max(1, crop.zoom);    // zoom reduz a área recortada
  const maxX = (width - side) / 2;
  const maxY = (height - side) / 2;
  const sx = (width - side) / 2 + Math.max(-1, Math.min(1, crop.offsetX)) * maxX;
  const sy = (height - side) / 2 + Math.max(-1, Math.min(1, crop.offsetY)) * maxY;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(source, sx, sy, side, side, 0, 0, size, size);
};

/** Recorte quadrado com zoom e deslocamento (usado pelo recortador da foto de perfil). */
export const cropToSquare = async (
  file: Blob,
  crop: CropState,
  size = 320
): Promise<string> => {
  assertImage(file);
  const { source, width, height, release } = await loadDrawable(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    drawCrop(canvas.getContext('2d')!, source, width, height, crop, size);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    release();
  }
};

export const approxDataUrlBytes = (url: string): number => Math.round((url.length - url.indexOf(',') - 1) * 0.75);

export const pickImageFiles = (list: FileList | File[] | null | undefined): File[] =>
  Array.from(list || []).filter(f => f.type.startsWith('image/'));
