const {
  normalizeText,
  splitPageText,
  chunkPages,
} = require('../../src/services/chunkingService');

describe('chunkingService', () => {
  test('normalizes extra spaces and newlines', () => {
    expect(normalizeText('Hello   world\r\n\r\n\r\nNext   line')).toBe(
      'Hello world\n\nNext line'
    );
  });

  test('splits long page text into overlapping chunks', () => {
    const longText = Array.from({ length: 40 }, (_, i) => `Sentence number ${i + 1} explains leave policy.`).join(' ');
    const chunks = splitPageText(longText, 300, 50);

    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((c) => c.length <= 320)).toBe(true);
  });

  test('preserves page numbers and assigns sequential chunk indexes', () => {
    const pages = [
      { pageNumber: 1, text: 'Page one content about casual leave and sick leave.' },
      { pageNumber: 3, text: 'Page three content about work from home guidelines.' },
    ];

    const chunks = chunkPages(pages, { maxChunkChars: 500, overlapChars: 50 });
    expect(chunks).toHaveLength(2);
    expect(chunks[0]).toMatchObject({ pageNumber: 1, chunkIndex: 0 });
    expect(chunks[1]).toMatchObject({ pageNumber: 3, chunkIndex: 1 });
  });
});
