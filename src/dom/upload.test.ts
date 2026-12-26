import { fileInputOf, fetchUpload, putFile } from './upload';
import type { FileFetcher } from './upload';

const blobFetch = (body: string, type: string): jest.Mock =>
  jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob([body], { type })) });

async function uploadFromUrl(input: HTMLInputElement, url: string, fetcher: FileFetcher): Promise<boolean> {
  const file = await fetchUpload(url, fetcher);
  if (file !== null) putFile(input, file);
  return file !== null;
}

describe('fileInputOf', () => {
  it('with a wrapper around a hidden file input, returns the input', () => {
    document.body.innerHTML = '<div id="w"><button>Upload</button><input type="file" style="display:none"></div>';
    const wrapper = document.getElementById('w') as Element;

    const input = fileInputOf(wrapper);

    expect(input?.type).toBe('file');
  });

  it('with a button beside the file input, returns the sibling input', () => {
    document.body.innerHTML = '<div><button id="b">Upload</button><input type="file"></div>';
    const button = document.getElementById('b') as Element;

    const input = fileInputOf(button);

    expect(input?.type).toBe('file');
  });

  it('with no file input nearby, returns null', () => {
    document.body.innerHTML = '<div><button id="b">Upload</button></div>';
    const button = document.getElementById('b') as Element;

    const input = fileInputOf(button);

    expect(input).toBeNull();
  });
});

describe('uploadFromUrl', () => {
  let onChange: jest.Mock;
  beforeEach(() => {
    onChange = jest.fn();
    document.body.innerHTML = '<input type="file">';
    document.querySelector('input')?.addEventListener('change', onChange);
  });

  it('with a fetched image, puts the file in the input and fires change', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = blobFetch('png-bytes', 'image/png');

    const done = await uploadFromUrl(input, 'https://cdn.example.test/media/logo.png?v=2', fetcher);

    expect({ done, name: input.files?.[0]?.name, type: input.files?.[0]?.type, changes: onChange.mock.calls.length }).toEqual({
      done: true,
      name: 'logo.png',
      type: 'image/png',
      changes: 1,
    });
  });

  it('with a failed fetch, leaves the input empty and reports failure', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = jest.fn().mockResolvedValue({ ok: false, blob: () => Promise.resolve(new Blob([])) });

    const done = await uploadFromUrl(input, 'https://cdn.example.test/missing.png', fetcher);

    expect({ done, files: input.files?.length ?? 0, changes: onChange.mock.calls.length }).toEqual({ done: false, files: 0, changes: 0 });
  });

  it('with a fetch that throws, reports failure', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = jest.fn().mockRejectedValue(new Error('offline'));

    const done = await uploadFromUrl(input, 'https://cdn.example.test/a.png', fetcher);

    expect(done).toBe(false);
  });

  it('with a url that has no file name, names the file upload', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = blobFetch('x', 'image/jpeg');

    await uploadFromUrl(input, 'https://cdn.example.test/', fetcher);

    expect(input.files?.[0]?.name).toBe('upload');
  });
  it.each([
    ['photo.jpg', 'application/octet-stream', 'image/jpeg'],
    ['photo.JPEG', '', 'image/jpeg'],
    ['scan.png', 'application/octet-stream', 'image/png'],
    ['proof.pdf', '', 'application/pdf'],
    ['face.webp', 'application/octet-stream', 'image/webp'],
  ])('with %s served as "%s", types the file %s from its extension', async (name, servedType, expected) => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = blobFetch('bytes', servedType);

    await uploadFromUrl(input, `https://cdn.example.test/example/${name}`, fetcher);

    expect(input.files?.[0]?.type).toBe(expected);
  });

  it('with an unknown extension served as octet-stream, keeps application/octet-stream', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = blobFetch('bytes', 'application/octet-stream');

    await uploadFromUrl(input, 'https://cdn.example.test/example/data.bin', fetcher);

    expect(input.files?.[0]?.type).toBe('application/octet-stream');
  });

  it('with a served image type that differs from the extension, keeps the served type', async () => {
    const input = document.querySelector('input') as HTMLInputElement;
    const fetcher = blobFetch('bytes', 'image/png');

    await uploadFromUrl(input, 'https://cdn.example.test/example/photo.jpg', fetcher);

    expect(input.files?.[0]?.type).toBe('image/png');
  });
});
