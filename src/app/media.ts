/**
 * Uploads: photos are shrunk in the browser first (phones take 5–12 MB photos;
 * an invitation needs ~300 KB), videos and music are size-checked.
 */
import { supabase } from '../lib/supabase';

/** Resize to fit `max` px on the long side and re-encode as WebP (JPEG fallback). */
export async function compressImage(file: File, max = 1800, quality = 0.84): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const encode = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
  const out = (await encode('image/webp')) ?? (await encode('image/jpeg'));
  // never make a small file bigger
  return out && out.size < file.size ? out : file;
}

const ext = (b: Blob, name: string) =>
  ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'application/pdf': 'pdf' })[b.type] ??
  (name.split('.').pop() || 'bin').toLowerCase();

const uid = () => Math.random().toString(36).slice(2, 10);

export const LIMITS = { image: 15, video: 20, audio: 10, proof: 10 } as const; // MB

export type MediaKind = 'image' | 'video' | 'audio';

/** Upload a photo/video/song for an invitation; returns its public URL. */
export async function uploadMedia(invitationId: string, file: File, kind: MediaKind): Promise<string> {
  if (kind === 'image' && !file.type.startsWith('image/')) throw new Error('Please choose a photo (JPG, PNG or WebP).');
  if (kind === 'video' && !/^video\/(mp4|quicktime)$/.test(file.type)) throw new Error('Please choose an MP4 or MOV video.');
  if (kind === 'audio' && !/^audio\//.test(file.type)) throw new Error('Please choose an MP3 or M4A song.');
  if (file.size > LIMITS[kind] * 1024 * 1024) throw new Error(`That file is over ${LIMITS[kind]} MB. Please choose a smaller one.`);
  const blob = kind === 'image' ? await compressImage(file) : file;
  const path = `${invitationId}/${kind}-${Date.now()}-${uid()}.${ext(blob, file.name)}`;
  const { error } = await supabase.storage.from('invitation-media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw new Error(error.message);
  return supabase.storage.from('invitation-media').getPublicUrl(path).data.publicUrl;
}

/** Upload a payment receipt (private); returns its storage path. */
export async function uploadProof(orderId: string, file: File): Promise<string> {
  if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) throw new Error('Please upload a screenshot (JPG/PNG) or a PDF.');
  const blob = file.type.startsWith('image/') ? await compressImage(file, 2000, 0.88) : file;
  if (blob.size > LIMITS.proof * 1024 * 1024) throw new Error('That file is over 10 MB.');
  const path = `${orderId}/receipt-${Date.now()}-${uid()}.${ext(blob, file.name)}`;
  const { error } = await supabase.storage.from('payment-proofs').upload(path, blob, { contentType: blob.type });
  if (error) throw new Error(error.message);
  return path;
}

/** A short-lived link to view a private receipt. */
export async function proofUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 600);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

/** Upload a site image (payment QR codes etc.) — admins only. */
export async function uploadSiteAsset(file: File, prefix: string): Promise<string> {
  const blob = await compressImage(file, 1200, 0.9);
  const path = `${prefix}-${Date.now()}-${uid()}.${ext(blob, file.name)}`;
  const { error } = await supabase.storage.from('site-assets').upload(path, blob, { contentType: blob.type });
  if (error) throw new Error(error.message);
  return supabase.storage.from('site-assets').getPublicUrl(path).data.publicUrl;
}
