/**
 * Split page-wise extracted text into overlapping chunks while preserving page numbers.
 */
function normalizeText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Chunk a single page's text into chunks of roughly maxChunkChars with overlap.
 */
function splitPageText(pageText, maxChunkChars = 900, overlapChars = 150) {
  const cleaned = normalizeText(pageText);
  if (!cleaned) {
    return [];
  }

  if (cleaned.length <= maxChunkChars) {
    return [cleaned];
  }

  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + maxChunkChars, cleaned.length);

    // Try to break at a sentence or word boundary when not at the end
    if (end < cleaned.length) {
      const slice = cleaned.slice(start, end);
      const lastPeriod = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('.\n'),
        slice.lastIndexOf('\n\n')
      );
      if (lastPeriod > maxChunkChars * 0.5) {
        end = start + lastPeriod + 1;
      } else {
        const lastSpace = slice.lastIndexOf(' ');
        if (lastSpace > maxChunkChars * 0.5) {
          end = start + lastSpace;
        }
      }
    }

    const chunk = cleaned.slice(start, end).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleaned.length) {
      break;
    }

    start = Math.max(end - overlapChars, start + 1);
  }

  return chunks;
}

/**
 * Convert an array of { pageNumber, text } into indexed chunks preserving pageNumber.
 */
function chunkPages(pages, options = {}) {
  const maxChunkChars = options.maxChunkChars || 900;
  const overlapChars = options.overlapChars || 150;
  const allChunks = [];
  let globalIndex = 0;

  for (const page of pages) {
    const pageChunks = splitPageText(page.text, maxChunkChars, overlapChars);
    for (const text of pageChunks) {
      allChunks.push({
        pageNumber: page.pageNumber,
        chunkIndex: globalIndex,
        text,
      });
      globalIndex += 1;
    }
  }

  return allChunks;
}

module.exports = {
  normalizeText,
  splitPageText,
  chunkPages,
};
