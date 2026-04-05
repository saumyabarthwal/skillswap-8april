import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';

export default function SessionResources(props) {
  var sessionId = props.sessionId;
  var isMentor = props.isMentor;
  var toast = useToast();

  var [resources, setResources] = useState([]);
  var [loading, setLoading] = useState(true);
  var [accessDenied, setAccessDenied] = useState(false);
  var [uploading, setUploading] = useState(false);
  var [showForm, setShowForm] = useState(false);
  var [formType, setFormType] = useState('note'); // 'note' or 'video'
  var [title, setTitle] = useState('');
  var [file, setFile] = useState(null);
  var [videoLink, setVideoLink] = useState('');

  useEffect(function() {
    loadResources();
  }, [sessionId]);

  function loadResources() {
    setLoading(true);
    api.get('/resources/' + sessionId)
      .then(function(res) { setResources(res.data); setLoading(false); })
      .catch(function(err) {
        setLoading(false);
        if (err.response && err.response.status === 403) {
          setAccessDenied(true);
        }
      });
  }

  async function handleUpload(e) {
    e.preventDefault();
    setUploading(true);

    // Client-side validation
    if (formType !== 'video' && file) {
      var allowedTypes = ['.pdf', '.ppt', '.pptx', '.docx'];
      var ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (!allowedTypes.includes(ext)) {
        toast.showToast('Invalid file type. Only PDF, PPT, PPTX, and DOCX files are allowed.', 'error');
        setUploading(false);
        return;
      }
      var maxSize = 20 * 1024 * 1024; // 20MB
      if (file.size > maxSize) {
        toast.showToast('File is too large. Maximum allowed size is 20MB.', 'error');
        setUploading(false);
        return;
      }
    }

    try {
      if (formType === 'video' && videoLink) {
        await api.post('/resources/link', { sessionId: sessionId, title: title, url: videoLink });
        toast.showToast('Video link added!', 'success');
      } else if (file) {
        var formData = new FormData();
        formData.append('file', file);
        formData.append('sessionId', sessionId);
        formData.append('title', title || file.name);
        formData.append('type', formType);
        await api.post('/resources/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.showToast('Resource uploaded!', 'success');
      } else {
        toast.showToast('Please select a file or enter a link', 'error');
        setUploading(false);
        return;
      }
      setTitle(''); setFile(null); setVideoLink(''); setShowForm(false);
      loadResources();
    } catch (err) {
      toast.showToast(err.response && err.response.data ? err.response.data.message : 'Upload failed', 'error');
    }
    setUploading(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await api.delete('/resources/' + id);
      setResources(function(prev) { return prev.filter(function(r) { return r._id !== id; }); });
      toast.showToast('Resource deleted.', 'success');
    } catch (err) {
      toast.showToast('Failed to delete', 'error');
    }
  }

  function getIcon(r) {
    if (r.type === 'video') return '🎬';
    if (r.fileType && r.fileType.includes('pdf')) return '📄';
    if (r.fileType && (r.fileType.includes('ppt') || r.fileType.includes('presentation'))) return '📊';
    return '📎';
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg">Session Resources</h2>
        {isMentor && (
          <button onClick={function() { setShowForm(!showForm); }}
            className="text-sm bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 transition">
            {showForm ? 'Cancel' : '+ Add Resource'}
          </button>
        )}
      </div>

      {/* Upload form — mentor only */}
      {isMentor && showForm && (
        <form onSubmit={handleUpload} className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
          <div className="flex gap-2">
            <button type="button" onClick={function() { setFormType('note'); }}
              className={formType === 'note' ? 'flex-1 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white' : 'flex-1 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600'}>
              📄 Upload Notes (PDF/PPT)
            </button>
            <button type="button" onClick={function() { setFormType('video'); }}
              className={formType === 'video' ? 'flex-1 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white' : 'flex-1 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-600'}>
              🎬 Video (Upload/Link)
            </button>
          </div>
          <input
            placeholder="Resource title (optional)"
            value={title}
            onChange={function(e) { setTitle(e.target.value); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {formType === 'video' ? (
            <div className="space-y-2">
              <input
                placeholder="Paste video URL (YouTube, Drive, etc.)"
                value={videoLink}
                onChange={function(e) { setVideoLink(e.target.value); }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <p className="text-xs text-gray-400 text-center">— or upload a video file —</p>
              <input type="file" accept="video/*"
                onChange={function(e) { setFile(e.target.files[0]); setVideoLink(''); }}
                className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-600 file:text-sm hover:file:bg-indigo-100" />
            </div>
          ) : (
            <input type="file" accept=".pdf,.ppt,.pptx,.docx"
              onChange={function(e) { setFile(e.target.files[0]); }}
              className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-600 file:text-sm hover:file:bg-indigo-100" />
          )}
          <button type="submit" disabled={uploading}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-60">
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </form>
      )}

      {/* Resources list */}
      {loading ? (
        <p className="text-gray-400 text-sm text-center py-4">Loading resources...</p>
      ) : accessDenied ? (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-4">
          <span className="text-2xl">🔒</span>
          <div>
            <p className="text-sm font-semibold text-red-700">Access Denied</p>
            <p className="text-xs text-red-500 mt-0.5">Only learners approved by the mentor can access course materials. Contact your mentor to request access.</p>
          </div>
        </div>
      ) : resources.length === 0 ? (
        <p className="text-gray-400 text-sm">{isMentor ? 'No resources yet. Add notes or videos for your learners.' : 'No resources uploaded yet.'}</p>
      ) : (
        <div className="space-y-2">
          {resources.map(function(r) {
            return (
              <div key={r._id} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{getIcon(r)}</span>
                  <div>
                    <p className="font-medium text-sm text-gray-800">{r.title}</p>
                    <p className="text-xs text-gray-400">{r.type === 'video' ? 'Video' : 'Notes'} · {new Date(r.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={r.url} target="_blank" rel="noreferrer"
                    className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg hover:bg-indigo-200 transition font-medium">
                    {r.type === 'video' ? 'Watch' : 'Download'}
                  </a>
                  {isMentor && (
                    <button onClick={function() { handleDelete(r._id); }}
                      className="text-xs bg-red-100 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-200 transition">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
