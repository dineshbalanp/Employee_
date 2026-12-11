const { buildSourceReferences } = require('../../src/services/ragService');

describe('ragService.buildSourceReferences', () => {
  test('deduplicates chunks from the same document and page while truncating long excerpts', () => {
    const longText = 'A'.repeat(300);
    const chunks = [
      {
        resourceId: 'res1',
        resourceTitle: 'Employee Handbook',
        filename: 'handbook.pdf',
        pageNumber: 4,
        text: longText,
        similarity: 0.91234,
      },
      {
        resourceId: 'res1',
        resourceTitle: 'Employee Handbook',
        filename: 'handbook.pdf',
        pageNumber: 4,
        text: 'Duplicate chunk on page 4',
        similarity: 0.85,
      },
      {
        resourceId: 'res2',
        resourceTitle: 'Leave Policy',
        filename: 'leave.pdf',
        pageNumber: 2,
        text: 'Employees get 12 casual leaves per year.',
        similarity: 0.88111,
      },
    ];

    const refs = buildSourceReferences(chunks);
    expect(refs).toHaveLength(2);
    expect(refs[0]).toMatchObject({
      resourceId: 'res1',
      resourceTitle: 'Employee Handbook',
      pageNumber: 4,
      similarity: 0.9123,
    });
    expect(refs[0].excerpt.endsWith('...')).toBe(true);
    expect(refs[0].excerpt.length).toBeLessThanOrEqual(243);
    expect(refs[1]).toMatchObject({
      resourceId: 'res2',
      resourceTitle: 'Leave Policy',
      pageNumber: 2,
      excerpt: 'Employees get 12 casual leaves per year.',
      similarity: 0.8811,
    });
  });
});
