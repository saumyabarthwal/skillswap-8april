const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Session = require('../models/Session');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const checkToken = require('../middleware/auth');
const { uploadSubmission, uploadResource } = require('../config/upload');

// Create assignment — mentor only
router.post('/', checkToken, uploadResource.single('file'), async function(req, res) {
  try {
    var sessionId = req.body.sessionId;
    var session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (session.mentorId !== req.user.id) return res.status(403).json({ message: 'Access Denied: Only the mentor can create assignments' });

    var fileUrl = req.file ? '/uploads/' + req.file.filename : null;

    var assignment = await Assignment.create({
      sessionId: sessionId,
      mentorId: req.user.id,
      title: req.body.title,
      description: req.body.description,
      deadline: new Date(req.body.deadline),
      fileUrl: fileUrl
    });

    // Notify all approved learners
    var bookings = await Booking.find({ sessionId: sessionId, status: 'approved' });
    var deadline = new Date(req.body.deadline).toLocaleDateString();
    var notifPromises = bookings.map(function(b) {
      return Notification.create({
        userId: b.learnerId,
        message: 'New assignment in "' + session.title + '": ' + req.body.title + ' — Due: ' + deadline,
        type: 'assignment',
        sessionId: sessionId
      });
    });
    await Promise.all(notifPromises);

    res.status(201).json(assignment);
  } catch (err) {
    console.error(err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Get assignments — mentor or approved learner
router.get('/:sessionId', checkToken, async function(req, res) {
  try {
    var sessionId = req.params.sessionId;
    var session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    var isMentor = session.mentorId === req.user.id;
    var booking = await Booking.findOne({ sessionId: sessionId, learnerId: req.user.id, status: 'approved' });

    if (!isMentor && !booking) {
      return res.status(403).json({ message: 'Only enrolled learners can view assignments' });
    }

    var assignments = await Assignment.find({ sessionId: sessionId }).sort({ deadline: 1 });
    var result = [];

    for (var i = 0; i < assignments.length; i++) {
      var a = assignments[i].toObject();
      if (!isMentor) {
        var sub = await Submission.findOne({ assignmentId: a._id.toString(), learnerId: req.user.id });
        a.submitted = !!sub;
        a.submissionUrl = sub ? sub.fileUrl : null;
      } else {
        var count = await Submission.countDocuments({ assignmentId: a._id.toString() });
        a.submissionCount = count;
      }
      result.push(a);
    }

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete assignment — mentor only
router.delete('/:id', checkToken, async function(req, res) {
  try {
    var assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (assignment.mentorId !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
    await assignment.deleteOne();
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit assignment — approved learner only
router.post('/:id/submit', checkToken, uploadSubmission.single('file'), async function(req, res) {
  try {
    var assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    var booking = await Booking.findOne({ sessionId: assignment.sessionId, learnerId: req.user.id, status: 'approved' });
    if (!booking) return res.status(403).json({ message: 'Only enrolled learners can submit' });

    var existing = await Submission.findOne({ assignmentId: req.params.id, learnerId: req.user.id });
    if (existing) return res.status(400).json({ message: 'You already submitted this assignment' });

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    var fileUrl = '/uploads/' + req.file.filename;

    var submission = await Submission.create({
      assignmentId: req.params.id,
      sessionId: assignment.sessionId,
      learnerId: req.user.id,
      learnerName: req.user.name,
      fileUrl: fileUrl,
      publicId: req.file.filename
    });

    res.status(201).json(submission);
  } catch (err) {
    console.error('Submission error:', err.message);
    res.status(500).json({ message: err.message || 'Submission failed' });
  }
});

// Get submissions — mentor only
router.get('/:id/submissions', checkToken, async function(req, res) {
  try {
    var assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (assignment.mentorId !== req.user.id) return res.status(403).json({ message: 'Not allowed' });

    var submissions = await Submission.find({ assignmentId: req.params.id }).sort({ createdAt: -1 });
    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
