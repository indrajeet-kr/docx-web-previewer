export type DocxPreviewProps =
  | { fileUrl: string; fileBlob?: never }
  | { fileBlob: Blob; fileUrl?: never };

export type DocxPreviewState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; html: string; warnings?: string[] }
  | { status: 'error'; message: string };
