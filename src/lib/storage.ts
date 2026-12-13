import { getDownloadURL, ref, uploadString } from 'firebase/storage'
import { storage } from './firebase'

/** Uploads a data URL to Firebase Storage; falls back to the data URL if unconfigured. */
export async function uploadDataUrl(dataUrl: string, folder = 'uploads'): Promise<string> {
  if (!storage) return dataUrl
  try {
    const path = `${folder}/${Date.now()}-${crypto.randomUUID()}.jpg`
    const r = ref(storage, path)
    await uploadString(r, dataUrl, 'data_url')
    return await getDownloadURL(r)
  } catch {
    return dataUrl
  }
}
