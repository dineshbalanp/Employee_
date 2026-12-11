import { useEffect, useState } from 'react';
import { Upload, FileText, Download, Trash2, Search, Eye } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import AlertBanner from '../components/AlertBanner';
import EmptyState from '../components/EmptyState';

const CATEGORIES = [
  'Employee Handbook',
  'HR Policies',
  'IT Guidelines',
  'Leave Policies',
  'Company Guidelines',
  'Onboarding Procedures',
];

export default function ResourcesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadResources = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      const res = await axiosClient.get('/resources', { params });
      setResources(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load company resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources();
  }, [categoryFilter]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('file', file);

      const res = await axiosClient.post('/resources', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      });

      setSuccess(res.data.message || 'Resource uploaded and indexed.');
      setTitle('');
      setFile(null);
      const input = document.getElementById('resource-pdf-input');
      if (input) input.value = '';
      await loadResources();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload resource.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileAction = async (resource, download = false) => {
    setError('');
    try {
      const res = await axiosClient.get(
        `/resources/${resource._id}/download${download ? '?download=true' : ''}`,
        { responseType: 'blob' }
      );
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);

      if (download) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = resource.originalName || `${resource.title}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
      }

      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not open this PDF resource.');
    }
  };

  const handleDelete = async (resource) => {
    if (!window.confirm(`Delete "${resource.title}" and its AI index chunks?`)) return;
    setError('');
    setSuccess('');
    try {
      await axiosClient.delete(`/resources/${resource._id}`);
      setSuccess('Resource deleted successfully.');
      await loadResources();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete resource.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Company Resources & Documents</h1>
          <p className="page-subtitle">
            Employee handbooks, HR policies, and onboarding guides used by the AI assistant
          </p>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {isAdmin && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 className="card-title">Upload PDF Resource (Admin)</h2>
          <form onSubmit={handleUpload}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="resource-title">
                  Document Title
                </label>
                <input
                  id="resource-title"
                  className="form-input"
                  placeholder="e.g., Employee Handbook 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="resource-category">
                  Category
                </label>
                <select
                  id="resource-category"
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="resource-pdf-input">
                  PDF File (Max 10 MB)
                </label>
                <input
                  id="resource-pdf-input"
                  type="file"
                  accept=".pdf,application/pdf"
                  className="form-input"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={uploading}>
              <Upload size={16} />
              <span>{uploading ? 'Uploading & Indexing PDF...' : 'Upload & Process PDF'}</span>
            </button>
          </form>
        </div>
      )}

      <div className="card" style={{ marginBottom: 18 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadResources();
          }}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}
        >
          <input
            className="form-input"
            style={{ flex: '1 1 240px' }}
            placeholder="Search documents by title or filename..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            style={{ width: 220 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-secondary">
            <Search size={16} />
            <span>Search</span>
          </button>
        </form>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner message="Loading resources..." />
        ) : resources.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents uploaded yet"
            description="Admins can upload PDF handbooks and policies here."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Category</th>
                  <th>Pages / Chunks</th>
                  <th>AI Index Status</th>
                  <th>Uploaded</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resources.map((resItem) => (
                  <tr key={resItem._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{resItem.title}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {resItem.originalName} ({Math.round((resItem.fileSize || 0) / 1024)} KB)
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-info">{resItem.category}</span>
                    </td>
                    <td>
                      {resItem.pageCount} pages / {resItem.chunkCount} chunks
                    </td>
                    <td>
                      <StatusBadge status={resItem.processingStatus} />
                      {resItem.processingError && (
                        <div style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: 4 }}>
                          {resItem.processingError}
                        </div>
                      )}
                    </td>
                    <td>{new Date(resItem.uploadDate || resItem.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleFileAction(resItem, false)}
                          title="View PDF"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleFileAction(resItem, true)}
                          title="Download PDF"
                        >
                          <Download size={14} />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(resItem)}
                            title="Delete Resource"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
