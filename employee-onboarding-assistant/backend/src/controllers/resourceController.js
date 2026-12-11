const fs = require('fs');
const path = require('path');
const Resource = require('../models/Resource');
const DocumentChunk = require('../models/DocumentChunk');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const pdfService = require('../services/pdfService');
const chunkingService = require('../services/chunkingService');
const embeddingService = require('../services/embeddingService');

function resolveSafeUploadPath(filename) {
  const safeBase = path.basename(String(filename || ''));
  const uploadRoot = path.resolve(env.uploadDir);
  const resolved = path.resolve(uploadRoot, safeBase);

  if (!resolved.startsWith(`${uploadRoot}${path.sep}`)) {
    throw new ApiError(400, 'Invalid file path.');
  }
  return resolved;
}

async function indexResourceDocument(resource, filePath) {
  const { pageCount, pages } = await pdfService.extractPagesFromPdf(filePath);
  const chunks = chunkingService.chunkPages(pages);

  if (chunks.length === 0) {
    throw new ApiError(
      400,
      'No selectable text could be extracted from this PDF. Scanned image-only PDFs require OCR.'
    );
  }

  const embeddings = await embeddingService.embedTexts(chunks.map((c) => c.text));

  const chunkDocs = chunks.map((chunk, idx) => ({
    resourceId: resource._id,
    pageNumber: chunk.pageNumber,
    chunkIndex: chunk.chunkIndex,
    text: chunk.text,
    embedding: embeddings[idx],
  }));

  await DocumentChunk.deleteMany({ resourceId: resource._id });
  await DocumentChunk.insertMany(chunkDocs);

  resource.pageCount = pageCount;
  resource.chunkCount = chunkDocs.length;
  resource.processingStatus = 'COMPLETED';
  resource.processingError = '';
  await resource.save();
}

async function listResources(req, res, next) {
  try {
    const query = {};
    if (req.query.category) {
      query.category = req.query.category;
    }
    if (req.query.search) {
      const safe = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { title: { $regex: safe, $options: 'i' } },
        { originalName: { $regex: safe, $options: 'i' } },
      ];
    }

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email role')
      .sort({ uploadDate: -1 });

    res.status(200).json({ success: true, data: resources });
  } catch (error) {
    next(error);
  }
}

async function uploadResource(req, res, next) {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Please attach a PDF file to upload.');
    }

    const { title, category } = req.body;
    if (!title || !category) {
      await fs.promises.unlink(req.file.path).catch(() => {});
      throw new ApiError(400, 'Document title and category are required.');
    }

    const resource = await Resource.create({
      title: title.trim(),
      category,
      filename: req.file.filename,
      originalName: req.file.originalname,
      filePath: req.file.filename,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user._id,
      processingStatus: 'PROCESSING',
    });

    try {
      await indexResourceDocument(resource, req.file.path);
    } catch (indexError) {
      // If file wasn't a valid PDF, delete file + record and return error
      if (indexError.statusCode === 400) {
        await fs.promises.unlink(req.file.path).catch(() => {});
        await resource.deleteOne();
        throw indexError;
      }

      // Valid PDF, e.g., Gemini API key not set yet: keep resource with FAILED status
      resource.processingStatus = 'FAILED';
      resource.processingError = indexError.message;
      await resource.save();
    }

    const populated = await Resource.findById(resource._id).populate(
      'uploadedBy',
      'name email role'
    );

    res.status(201).json({
      success: true,
      message:
        populated.processingStatus === 'COMPLETED'
          ? `PDF uploaded and indexed (${populated.chunkCount} chunks across ${populated.pageCount} pages).`
          : `PDF uploaded, but AI indexing failed: ${populated.processingError}`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
}

async function downloadResource(req, res, next) {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      throw new ApiError(404, 'Resource not found.');
    }

    const safePath = resolveSafeUploadPath(resource.filename);
    if (!fs.existsSync(safePath)) {
      throw new ApiError(404, 'PDF file is missing on server storage.');
    }

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    const safeDownloadName = path.basename(resource.originalName || `${resource.title}.pdf`);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${safeDownloadName.replace(/"/g, '')}"`
    );

    return res.sendFile(safePath);
  } catch (error) {
    return next(error);
  }
}

async function deleteResource(req, res, next) {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      throw new ApiError(404, 'Resource not found.');
    }

    await DocumentChunk.deleteMany({ resourceId: resource._id });

    const safePath = resolveSafeUploadPath(resource.filename);
    if (fs.existsSync(safePath)) {
      await fs.promises.unlink(safePath).catch(() => {});
    }

    await resource.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Resource and associated AI chunks deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  resolveSafeUploadPath,
  listResources,
  uploadResource,
  downloadResource,
  deleteResource,
};
