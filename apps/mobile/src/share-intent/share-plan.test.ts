import { describe, expect, it } from 'vitest';
import { MAX_SHARED_IMAGES, planShareCaptures } from './share-plan';

function image(path: string, overrides: Record<string, unknown> = {}) {
  return { path, mimeType: 'image/jpeg', size: 1024, width: 1080, height: 1920, ...overrides };
}

describe('planShareCaptures', () => {
  it('creates a single text capture when only text is shared', () => {
    expect(planShareCaptures({ text: '  Fikir  ' })).toEqual({
      text: 'Fikir',
      images: [],
    });
  });

  it('falls back to the shared URL when no text is present', () => {
    expect(planShareCaptures({ webUrl: 'https://example.com/x' })).toEqual({
      text: 'https://example.com/x',
      images: [],
    });
  });

  it('returns no captures for an empty intent', () => {
    expect(planShareCaptures({ text: '   ', files: [] })).toEqual({ text: null, images: [] });
  });

  it('attaches the caption to the first of several images', () => {
    const plan = planShareCaptures({
      text: 'Tatil planı',
      files: [image('file:///a.jpg'), image('file:///b.png', { mimeType: 'image/png' })],
    });

    expect(plan.text).toBe('Tatil planı');
    expect(plan.images).toHaveLength(2);
    expect(plan.images[0]).toMatchObject({ path: 'file:///a.jpg', caption: 'Tatil planı' });
    expect(plan.images[1]).toMatchObject({ path: 'file:///b.png', caption: '', mimeType: 'image/png' });
  });

  it('ignores non-image files', () => {
    const plan = planShareCaptures({
      text: 'Belge',
      files: [
        image('file:///a.jpg'),
        { path: 'file:///doc.pdf', mimeType: 'application/pdf' },
        { path: 'file:///clip.mp4', mimeType: 'video/mp4' },
      ],
    });

    expect(plan.images).toHaveLength(1);
    expect(plan.images[0].path).toBe('file:///a.jpg');
  });

  it('caps multi-image shares at the documented limit', () => {
    const files = Array.from({ length: 6 }, (_, index) => image(`file:///image-${index}.jpg`));

    const plan = planShareCaptures({ text: 'Altı görsel', files });

    expect(MAX_SHARED_IMAGES).toBe(4);
    expect(plan.images).toHaveLength(4);
    expect(plan.images.map((entry) => entry.caption)).toEqual(['Altı görsel', '', '', '']);
  });

  it('defaults a missing image mime type and keeps optional dimensions', () => {
    const plan = planShareCaptures({
      files: [{ path: 'file:///no-mime.png', mimeType: null, width: 800 }],
    });

    expect(plan.images[0]).toEqual({
      path: 'file:///no-mime.png',
      mimeType: 'image/jpeg',
      size: null,
      width: 800,
      height: null,
      caption: '',
    });
  });

  it('ignores files without a mime type and without an image extension', () => {
    const plan = planShareCaptures({
      files: [{ path: 'file:///download', mimeType: null }],
    });

    expect(plan.images).toEqual([]);
  });
});
