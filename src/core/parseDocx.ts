import mammoth from 'mammoth';

type ParseResult = { html: string; warnings?: string[] };

function canUseWorker(): boolean {
  return typeof window !== 'undefined' && typeof Worker !== 'undefined';
}

function parseInWorker(arrayBuffer: ArrayBuffer): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parseDocx.worker.ts', import.meta.url), { type: 'module' });

    const onMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: 'parse-docx-result'; html: string; warnings?: string[] }
        | { type: 'parse-docx-error'; message: string };

      if (data.type === 'parse-docx-result') {
        cleanup();
        resolve({ html: data.html, warnings: data.warnings });
        return;
      }
      if (data.type === 'parse-docx-error') {
        cleanup();
        reject(new Error(data.message));
      }
    };

    const onError = (error: ErrorEvent) => {
      cleanup();
      reject(new Error(error.message));
    };

    const cleanup = () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      worker.terminate();
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage({ type: 'parse-docx', arrayBuffer }, [arrayBuffer]);
  });
}

/**
 * Convert DOCX ArrayBuffer -> HTML.
 * NOTE: Parsing is best-effort; warnings are surfaced to the UI.
 */
export async function parseDocxToHtml(arrayBuffer: ArrayBuffer): Promise<ParseResult> {
  if (canUseWorker()) {
    return await parseInWorker(arrayBuffer);
  }

  const result = await mammoth.convertToHtml(
    { arrayBuffer },
    {
      convertImage: mammoth.images.dataUri,
    },
  );

  const warnings = result.messages?.map((message) => message.message).filter(Boolean);

  return { html: result.value, warnings: warnings?.length ? warnings : undefined };
}
