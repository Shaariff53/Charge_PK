import { useState } from 'react';
import type { FilePurpose } from '@charge-pk/shared';
import { pickImage, uploadImage } from '@/services/api/uploads';
import { useToast } from '@/ui';

/**
 * Picks an image from the phone and uploads it. `busy` is the key of the slot being uploaded,
 * so the right tile can show progress. Returns null when the user cancels.
 */
export function useUploader(purpose: FilePurpose) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const upload = async (key: string, source: 'library' | 'camera' = 'library'): Promise<{ uri: string; fileId: string } | null> => {
    if (busy) return null;
    setBusy(key);
    try {
      const picked = await pickImage(source);
      if (!picked) return null;
      const file = await uploadImage(picked, purpose);
      return { uri: picked.uri, fileId: file.id };
    } catch (err: unknown) {
      toast({ message: err instanceof Error ? err.message : 'Could not upload the photo. Try again.', tone: 'danger' });
      return null;
    } finally {
      setBusy(null);
    }
  };

  return { busy, upload };
}
