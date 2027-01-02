import { makeSmaller, photoProblem, photoUrl, spaceWords } from './photos.js';

test('explains why a file cannot be used', () => {
  expect(photoProblem({ type: 'image/jpeg', size: 5e6 })).toBeNull();
  expect(photoProblem({ type: '', name: 'IMG_1.HEIC', size: 5e6 })).toBeNull();
  expect(photoProblem({ type: 'image/jpeg', size: 11 * 1024 * 1024 })).toBe('This photo is over 10 MB. Choose a smaller one.');
  expect(photoProblem({ type: 'application/pdf', name: 'a.pdf', size: 10 })).toBe('This is not a photo. Choose a JPG, PNG, WebP or HEIC picture.');
});
test('shows stored photos, and the ones kept inside older pages', () => {
  expect(photoUrl({ photoId: 12, text: '' })).toBe('/api/photos/12');
  expect(photoUrl({ src: 'data:image/jpeg;base64,AA==', text: '' })).toBe('data:image/jpeg;base64,AA==');
});
test('says how much space is used, and warns before it is full', () => {
  const MB = 1024 * 1024;
  expect(spaceWords({ used: 12.2 * MB, limit: 500 * MB })).toEqual({ words: '13 of 500 MB used', isNearlyFull: false });
  expect(spaceWords({ used: 400 * MB, limit: 500 * MB }).isNearlyFull).toBe(true);
});

describe('making a big photo smaller before it is sent', () => {
  const MB = 1024 * 1024;
  const big = (size = 6 * MB) => new File([new Uint8Array(size)], 'big.jpg', { type: 'image/jpeg' });
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  test('leaves a small photo as it is', async () => {
    const small = big(2 * MB);
    expect(await makeSmaller(small)).toBe(small);
  });
  test('draws a big photo again, at most 2000 wide or high', async () => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4000, height: 3000, close })));
    const drawn = { fillRect: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(drawn);
    const result = new Blob(['x'], { type: 'image/jpeg' });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((give) => give(result));
    expect(await makeSmaller(big())).toBe(result);
    expect(drawn.drawImage.mock.calls[0].slice(1)).toEqual([0, 0, 2000, 1500]);
    expect(close).toHaveBeenCalled();
  });
  test('says what to do when this browser cannot open the photo', async () => {
    vi.stubGlobal('createImageBitmap', async () => { throw new Error('no'); });
    await expect(makeSmaller(big())).rejects.toThrow('This photo is too big to send from this browser. Choose one under 4 MB.');
  });
});
