import { fileInputOf, uploadFromUrl } from './upload';

const blobFetch = (body: string, type: string): jest.Mock =>
  jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob([body], { type })) });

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
});
