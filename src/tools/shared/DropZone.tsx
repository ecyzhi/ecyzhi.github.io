import { useEffect, useRef, useState } from 'react';

interface Props {
  onFile: (file: File) => void;
  error?: string | null;
  hint?: string;
  /** File picker filter. */
  accept?: string;
  /** MIME type prefixes taken from a paste or drop, e.g. ['image/', 'video/']. */
  kinds?: string[];
  title?: string;
  button?: string;
  /** Take several files at once. They go to onFiles, in the order given. */
  onFiles?: (files: File[]) => void;
}

/** File picker that also takes drag-and-drop and pasted images. */
export default function DropZone({
  onFile,
  error,
  hint = 'JPG, PNG, WebP or GIF',
  accept = 'image/*',
  kinds = ['image/'],
  title = 'Drop an image here',
  button = 'Choose image',
  onFiles,
}: Props) {
  const wanted = (f: File) => kinds.some((k) => f.type.startsWith(k));
  const take = (list: File[], fallback?: File) => {
    if (onFiles) {
      const files = list.filter(wanted);
      if (files.length) onFiles(files);
      else if (fallback) onFiles([fallback]);
      return;
    }
    const file = list.find(wanted) ?? fallback;
    if (file) onFile(file);
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      take(Array.from(e.clipboardData?.files ?? []));
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onFile, onFiles, kinds.join()]);

  return (
    <div
      className={`dropzone${over ? ' is-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const files = Array.from(e.dataTransfer.files);
        take(files, files[0]);
      }}
    >
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="9" cy="9" r="2" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
      <p className="dz-title">{title}</p>
      <p className="dz-sub">or paste one, or</p>
      <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
        {button}
      </button>
      <p className="dz-hint mono">{hint}</p>
      {error && (
        <p className="dz-error" role="alert">
          {error}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        multiple={!!onFiles}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          take(files, files[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
