'use client';

import { ImagePlus, UserRound } from 'lucide-react';
import { useId, useState, type ChangeEvent } from 'react';

const maxUploadBytes = 5 * 1024 * 1024;
const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp'];

async function preparePortrait(file: File): Promise<string> {
  if (!acceptedTypes.includes(file.type) || file.size > maxUploadBytes) {
    throw new Error('Select a JPG, PNG or WebP image up to 5 MB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 400;
    const context = canvas.getContext('2d');
    if (!context || !image.naturalWidth || !image.naturalHeight) throw new Error();
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    return canvas.toDataURL('image/jpeg', 0.83);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProfilePhotoField({ value, onChange, onBusy, disabled = false }: {
  value: string | null;
  onChange: (photo: string | null) => void;
  onBusy: (busy: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    onBusy(true);
    try {
      onChange(await preparePortrait(file));
    } catch (err) {
      setError(err instanceof Error && err.message.startsWith('Select')
        ? err.message
        : 'This image could not be opened. Choose another photo.');
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="grid aspect-[3/4] w-20 shrink-0 place-items-center overflow-hidden rounded border border-slate-200 bg-white text-slate-500">
        {value ? (
          // A browser-generated JPEG data URL is already sized for this preview.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="Profile photo preview" width={80} height={107} className="h-full w-full object-cover"/>
        ) : <UserRound size={26} aria-hidden="true"/>}
      </div>
      <div className="min-w-0 flex-1 basis-36">
        <p className="font-semibold text-[#123b60]">Profile Photo <span className="text-xs font-normal text-slate-600">(Optional)</span></p>
        <p id={`${id}-hint`} className="mt-1 text-xs text-slate-600">Use a clear portrait. JPG, PNG or WebP up to 5 MB.</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded border border-[#9baab7] bg-white px-3 text-sm font-medium text-[#123b60] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#123b60]">
            <ImagePlus size={16} aria-hidden="true"/>
            <span>{busy ? 'Preparing photo…' : value ? 'Change photo' : 'Upload photo'}</span>
            <input type="file" className="sr-only" accept={acceptedTypes.join(',')} onChange={choosePhoto}
              aria-describedby={`${id}-hint`} disabled={disabled || busy}/>
          </label>
          {value && <button type="button" disabled={disabled || busy} onClick={() => { setError(''); onChange(null); }}
            className="min-h-10 text-sm font-medium text-[#922f35] underline underline-offset-2">Remove</button>}
        </div>
        {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
      </div>
    </div>
  );
}
