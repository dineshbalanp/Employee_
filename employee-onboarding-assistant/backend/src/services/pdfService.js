const fs = require('fs');
const pdfParse = require('pdf-parse');
const ApiError = require('../utils/apiError');

/**
 * Extract text from a PDF file while preserving 1-based page numbers.
 */
async function extractPagesFromPdf(filePath) {
  const buffer = await fs.promises.readFile(filePath);

  // Verify PDF magic header (%PDF-) to guard against renamed non-PDF files
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new ApiError(400, 'Uploaded file is not a valid PDF document.');
  }

  const pages = [];
  let pageCounter = 0;

  const options = {
    pagerender: async (pageData) => {
      pageCounter += 1;
      const currentPage = pageData.pageNumber || pageCounter;
      const textContent = await pageData.getTextContent({
        normalizeWhitespace: false,
        disableCombineTextItems: false,
      });

      let lastY;
      let pageText = '';
      for (const item of textContent.items) {
        if (lastY === item.transform[5] || lastY === undefined) {
          pageText += item.str;
        } else {
          pageText += `\n${item.str}`;
        }
        lastY = item.transform[5];
      }

      const trimmed = pageText.trim();
      if (trimmed) {
        pages.push({
          pageNumber: currentPage,
          text: trimmed,
        });
      }

      return pageText;
    },
  };

  const parsed = await pdfParse(buffer, options);

  return {
    pageCount: parsed.numpages || pages.length,
    pages,
  };
}

module.exports = { extractPagesFromPdf };
