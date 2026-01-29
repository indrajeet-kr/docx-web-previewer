import mammoth from 'mammoth';

type WorkerRequest = {
  type: 'parse-docx';
  arrayBuffer: ArrayBuffer;
};

type WorkerResponse =
  | { type: 'parse-docx-result'; html: string; warnings?: string[] }
  | { type: 'parse-docx-error'; message: string };

const ctx: DedicatedWorkerGlobalScope = self as DedicatedWorkerGlobalScope;

ctx.addEventListener('message', async (event: MessageEvent<WorkerRequest>) => {
  if (!event.data || event.data.type !== 'parse-docx') return;

  try {
    const result = await mammoth.convertToHtml(
      { arrayBuffer: event.data.arrayBuffer },
      {
        convertImage: mammoth.images.dataUri,
      },
    );

    const warnings = result.messages?.map((message) => message.message).filter(Boolean);

    const payload: WorkerResponse = {
      type: 'parse-docx-result',
      html: result.value,
      warnings: warnings?.length ? warnings : undefined,
    };

    ctx.postMessage(payload);
  } catch (error) {
    const payload: WorkerResponse = {
      type: 'parse-docx-error',
      message: error instanceof Error ? error.message : 'Unknown error',
    };
    ctx.postMessage(payload);
  }
});
