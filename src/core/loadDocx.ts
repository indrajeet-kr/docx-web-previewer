import type { DocxPreviewProps } from '../components/DocxPreview/DocxPreview.types';

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function assertDocxMime(mime: string | null | undefined) {
  if (!mime) return;
  const normalized = mime.split(';')[0].trim();
  if (normalized && normalized !== DOCX_MIME) {
    throw new Error(`Unsupported MIME type for DOCX (${normalized})`);
  }
}

function hasZipSignature(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 2) return false;
  const head = new Uint8Array(buffer.slice(0, 4));
  return head[0] === 0x50 && head[1] === 0x4b;
}

function assertZipSignature(buffer: ArrayBuffer) {
  if (!hasZipSignature(buffer)) {
    throw new Error('Invalid DOCX signature');
  }
}

async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return await blob.arrayBuffer();
  }
  if (typeof blob.stream === 'function') {
    const reader = blob.stream().getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.length;
      }
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out.buffer;
  }
  return await new Response(blob).arrayBuffer();
}

/**
 * Normalize input to ArrayBuffer.
 * SECURITY: Do not persist bytes.
 */
export async function loadDocxArrayBuffer(props: DocxPreviewProps): Promise<ArrayBuffer> {
  if ('fileUrl' in props) {
    const fileUrl = props.fileUrl;
    if (!fileUrl) throw new Error('fileUrl is required');
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`Failed to fetch DOCX (${res.status})`);
    assertDocxMime(res.headers.get('content-type'));
    const buffer = await res.arrayBuffer();
    assertZipSignature(buffer);
    return buffer;
  }
  assertDocxMime(props.fileBlob.type);
  const buffer = await blobToArrayBuffer(props.fileBlob);
  assertZipSignature(buffer);
  return buffer;
}
