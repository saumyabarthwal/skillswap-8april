import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';

function DeadlineCountdown(props) {
  var deadline = new Date(props.deadline);
  var now = new Date();
  var diff = deadline - now;

  if (diff <= 0) return <span className="text-red-500 text-xs font-medium">⏰ Deadline passed</span>;

  var days = Math.floor(diff / (1000 * 60 * 60 * 24));
  var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  var color = days < 1 ? 'text-red-500' : days < 3 ? 'text-yellow-600' : 'text-green-600';
  return (
    <span className={'text-xs font-medium ' + color}>
      ⏰ {days > 0 ? days + 'd ' : ''}{hours}h remaining
    </span>
  );
}

export default function SessionAssignments(props) {
  var sessionId = props.sessionId;
  var isMentor = props.isMentor;
  var toast = useToast();

  var [assignments, setAssignments] = useState([]);
  var [loading, setLoading] = useState(true);
  var [accessDenied, setAccessDenied] = useState(false);
  var [showForm, setShowForm] = useState(false);
  var [saving, setSaving] = useState(false);
  var [submitting, setSubmitting] = useState('');
  var [form, setForm] = useState({ title: '', description: '', deadline: '' });
  var [assignmentFile, setAssignmentFile] = useState(null);
  var [submitFiles, setSubmitFiles] = useState({});
  var [viewSubmissions, setViewSubmissions] = useState(null);
  var [submissions, setSubmissions] = useState([]);

  useEffect(function() {
    loadAssignments();
  }, [sessionId]);

  function loadAssignments() {
    setLoading(true);
    api.get('/assignments/' + sessionId)
      .then(function(res) { setAssignments(res.data); setLoading(false); })
      .catch(function(err) {
        setLoading(false);
        if (err.response && err.response.status === 403) {
          setAccessDenied(true);
        }
      });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);

    // Validate assignment file if provided
    if (assignmentFile) {
      var allowedExts = ['.pdf', '.ppt', '.pptx', '.docx', '.doc'];
      var ext = assignmentFile.name.substring(assignmentFile.name.lastIndexOf('.')).toLowerCase();
      if (!allowedExts.includes(ext)) {
        toast.showToast('Invalid file type. Only PDF, PPT, PPTX, DOC, DOCX allowed.', 'error');
        setSaving(false);
        return;
      }
      if (assignmentFile.size > 20 * 1024 * 1024) {
        toast.showToast('File too large. Maximum size is 20MB.', 'error');
        setSaving(false);
        return;
      }
    }

    try {
      var formData = new FormData();
      formData.append('sessionId', sessionId);
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('deadline', form.deadline);
      if (assignmentFile) formData.append('file', assignmentFile);

      await api.post('/assignments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.showToast('Assignment created!', 'success');
      setForm({ title: '', description: '', deadline: '' });
      setAssignmentFile(null);
      setShowForm(false);
      loadAssignments();
    } catch (err) {
      toast.showToast(err.response && err.response.data ? err.response.data.message : 'Failed to create', 'error');
    }
    setSaving(false);
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this assignment?')) return;
    try {
      await api.delete('/assignments/' + id);
      setAssignments(function(prev) { return prev.filter(function(a) { return a._id !== id; }); });
      toast.showToast('Assignment deleted.', 'success');
    } catch (err) {
      toast.showToast('Failed to delete', 'error');
    }
  }

  async function handleSubmit(assignmentId) {
    var file = submitFiles[assignmentId];
    if (!file) { toast.showToast('Please select a file to submit', 'error'); return; }

    // Client-side validation
    var allowedTypes = ['.pdf', '.doc', '.docx', '.txt', '.zip'];
    var ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!allowedTypes.includes(ext)) {
      toast.showToast('Invalid file type. Only PDF, DOC, DOCX, TXT, and ZIP files are allowed.', 'error');
      return;
    }
    var maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.showToast('File is too large. Maximum allowed size is 20MB.', 'error');
      return;
    }

    setSubmitting(assignmentId);
    try {
      var formData = new FormData();
      formData.append('file', file);
      await api.post('/assignments/' + assignmentId + '/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.showToast('Assignment submitted!', 'success');
      loadAssignments();
    } catch (err) {
      toast.showToast(err.response && err.response.data ? err.response.data.message : 'Submission failed', 'error');
    }
    setSubmitting('');
  }

  async function handleViewSubmissions(assignmentId) {
    try {
      var res = await api.get('/assignments/' + assignmentId + '/submissions');
      setSubmissions(res.data);
      setViewSubmissions(assignmentId);
    } catch (err) {
      toast.showToast('Failed to load submissions', 'error');
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-lg">Assignments</h2>
        {isMentor && (
          <button onClick={function() { setShowForm(!showForm); }}
            className="text-sm bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700 transition">
            {showForm ? 'Cancel' : '+ Create Assignment'}
          </button>
        )}
      </div>

      {/* Create form — mentor only */}
      {isMentor && showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
          <input required placeholder="Assignment title"
            value={form.title} onChange={function(e) { setForm(Object.assign({}, form, { title: e.target.value })); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          <textarea required placeholder="Description / instructions" rows={3}
            value={form.description} onChange={function(e) { setForm(Object.assign({}, form, { description: e.target.value })); }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
          <div>
            <label className="block text-xs text-gray-500 mb-1">Deadline</label>
            <input required type="datetime-local"
              value={form.deadline} onChange={function(e) { setForm(Object.assign({}, form, { deadline: e.target.value })); }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Attach File (optional — PDF, PPT, PPTX, DOC, DOCX · max 20MB)</label>
            <input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx"
              onChange={function(e) { setAssignmentFile(e.target.files[0] || null); }}
              className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-600 file:text-sm hover:file:bg-indigo-100" />
            {assignmentFile && (
              <p className="text-xs text-indigo-600 mt-1">📎 {assignmentFile.name}</p>
            )}
          </div>
          <button type="submit" disabled={saving}
            className="w-full bg-indigo-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition disabled:opacity-60">
            {saving ? 'Creating...' : 'Create Assignment'}
          </button>
        </form>
      )}

      {/* Submissions modal */}
      {viewSubmissions && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-lg">Submissions</h3>
              <button onClick={function() { setViewSubmissions(null); }} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            {submissions.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No submissions yet.</p>
            ) : (
              <div className="space-y-2">
                {submissions.map(function(s) {
                  return (
                    <div key={s._id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{s.learnerName}</p>
                        <p className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleString()}</p>
                      </div>
                      <a href={s.fileUrl} target="_blank" rel="noreferrer"
                        className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded-lg hover:bg-indigo-200 transition">
                        View
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assignments list */}
      {loading ? (
        <p className="text-gray-400 text-sm text-center py-4">Loading assignments...</p>
      ) : accessDenied ? (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-4">
          <span className="text-2xl">🔒</span>
          <div>
            <p className="text-sm font-semibold text-red-700">Access Denied</p>
            <p className="text-xs text-red-500 mt-0.5">Only learners approved by the mentor can view assignments. Contact your mentor to request access.</p>
          </div>
        </div>
      ) : assignments.length === 0 ? (
        <p className="text-gray-400 text-sm">{isMentor ? 'No assignments yet. Create one for your learners.' : 'No assignments posted yet.'}</p>
      ) : (
        <div className="space-y-4">
          {assignments.map(function(a) {
            return (
              <div key={a._id} className="border border-gray-100 rounded-xl p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-gray-800">{a.title}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{a.description}</p>
                    {a.fileUrl && (
                      <a href={a.fileUrl} target="_blank" rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-1">
                        📎 Download Assignment File
                      </a>
                    )}
                  </div>
                  {isMentor && (
                    <button onClick={function() { handleDelete(a._id); }}
                      className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-lg hover:bg-red-200 transition ml-2 shrink-0">
                      Delete
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-3">
                    <DeadlineCountdown deadline={a.deadline} />
                    <span className="text-xs text-gray-400">Due: {new Date(a.deadline).toLocaleDateString()}</span>
                  </div>
                  {isMentor ? (
                    <button onClick={function() { handleViewSubmissions(a._id); }}
                      className="text-xs bg-gray-100 text-gray-700 px-3 py-1 rounded-lg hover:bg-gray-200 transition">
                      View Submissions ({a.submissionCount || 0})
                    </button>
                  ) : a.submitted ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-green-600 font-medium">✅ Submitted</span>
                      {a.submissionUrl && (
                        <a href={a.submissionUrl} target="_blank" rel="noreferrer"
                          className="text-xs text-indigo-600 hover:underline">View</a>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input type="file" accept=".pdf,.doc,.docx,.txt,.zip"
                        onChange={function(e) {
                          var files = Object.assign({}, submitFiles);
                          files[a._id] = e.target.files[0];
                          setSubmitFiles(files);
                        }}
                        className="text-xs text-gray-500 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-indigo-50 file:text-indigo-600 file:text-xs" />
                      <button onClick={function() { handleSubmit(a._id); }}
                        disabled={submitting === a._id}
                        className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition disabled:opacity-60">
                        {submitting === a._id ? 'Submitting...' : 'Submit'}
                      </button>
                    </div>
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
