import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectStorageEmulator, getStorage, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { config } from './config';

const app = initializeApp(config.firebase);

export const auth = getAuth(app);
export const storage = getStorage(app);

if (config.useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Uploads an image to `profile_pic/{uid}/...` (the only path storage.rules allows)
 * and returns its download URL.
 */
export async function uploadImage(uid: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
  if (file.size >= MAX_IMAGE_BYTES) throw new Error('Images must be smaller than 2 MB');
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60);
  const fileRef = ref(storage, `profile_pic/${uid}/${Date.now()}-${safeName}`);
  await uploadBytes(fileRef, file, { contentType: file.type });
  return getDownloadURL(fileRef);
}
