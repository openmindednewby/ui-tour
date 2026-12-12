export interface FetchedFile {
  ok: boolean;
  blob: () => Promise<Blob>;
}

export type FileFetcher = (url: string) => Promise<FetchedFile>;

const FILE_INPUT = 'input[type="file"]';
const FALLBACK_NAME = 'upload';
const GENERIC_TYPE = 'application/octet-stream';
const TYPE_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  pdf: 'application/pdf',
};

/** The file input a step targets: the node itself, one inside it, else one beside it. */
export function fileInputOf(node: Element): HTMLInputElement | null {
  if (node.matches(FILE_INPUT)) return node as HTMLInputElement;
  return node.querySelector<HTMLInputElement>(FILE_INPUT) ?? node.parentElement?.querySelector<HTMLInputElement>(FILE_INPUT) ?? null;
}

function fileNameOf(url: string): string {
  const path = url.split(/[?#]/)[0] ?? '';
  const last = path.split('/').pop() ?? '';
  return last !== '' ? decodeURIComponent(last) : FALLBACK_NAME;
}

function typeOf(blob: Blob, name: string): string {
  if (blob.type !== '' && blob.type !== GENERIC_TYPE) return blob.type;
  const extension = name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : '';
  return TYPE_BY_EXTENSION[extension] ?? blob.type;
}

function fileListOf(file: File): FileList {
  if (typeof DataTransfer === 'function') {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    return transfer.files;
  }
  const list = { 0: file, length: 1, item: (index: number) => (index === 0 ? file : null) };
  return list as unknown as FileList;
}

async function fetchBlob(url: string, fetcher: FileFetcher): Promise<Blob | null> {
  try {
    const response = await fetcher(url);
    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
}

/** Fetches `url` and puts it in `input` as the user's chosen file, then fires input and change; false when the fetch fails. */
export async function uploadFromUrl(input: HTMLInputElement, url: string, fetcher: FileFetcher): Promise<boolean> {
  const blob = await fetchBlob(url, fetcher);
  if (blob === null) return false;
  const name = fileNameOf(url);
  const file = new File([blob], name, { type: typeOf(blob, name) });
  Object.defineProperty(input, 'files', { value: fileListOf(file), configurable: true });
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

/** The browser's fetch, as a file fetcher. */
export const browserFetch: FileFetcher = (url) => fetch(url);
