const express = require('express');
const router = express.Router();
const Deadline = require('../models/Deadline');
const User = require('../models/User');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { sendReminder } = require('../services/notificationService');

// POST - teacher posts deadline to selected sections
router.post('/', authMiddleware, requireRole('teacher'), async (req, res) => {
  try {
    const { title, description, fileLink, dueDate, targets } = req.body;
    const deadline = new Deadline({
      title, description, fileLink, dueDate,
      postedBy: req.user.userId,
      postedByName: req.user.name || 'Teacher',
      targets: targets || []
    });
    await deadline.save();
    const orQuery = (targets || []).map(t => ({ department: t.department, section: t.section }));
    if (orQuery.length > 0) {
      User.find({ role: 'student', $or: orQuery }).then(students => {
        const daysLeftCount = Math.ceil((new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24));
        students.forEach(student => {
          sendReminder(student.email, title, daysLeftCount, 'new', student.name)
            .catch(err => console.error('Email error:', err.message));
        });
      });
    }
    res.status(201).json(deadline);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET - teacher sees own deadlines, student sees deadlines for their section
router.get('/', authMiddleware, async (req, res) => {
  try {
    let deadlines;
    if (req.user.role === 'teacher') {
      deadlines = await Deadline.find({ postedBy: req.user.userId }).sort({ dueDate: 1 });
    } else {
      deadlines = await Deadline.find({
        targets: { $elemMatch: { department: req.user.department, section: req.user.section } }
      }).sort({ dueDate: 1 });
    }
    res.json(deadlines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST - student marks as submitted
router.post('/:id/submit', authMiddleware, requireRole('student'), async (req, res) => {
  try {
    const deadline = await Deadline.findById(req.params.id);
    if (!deadline) return res.status(404).json({ error: 'Deadline not found' });
    const alreadySubmitted = deadline.submissions.some(
      s => s.student.toString() === req.user.userId
    );
    if (alreadySubmitted) return res.status(400).json({ error: 'Already submitted' });
    deadline.submissions.push({
      student: req.user.userId,
      studentName: req.body.studentName || 'Student',
      studentEmail: req.body.studentEmail || ''
    });
    await deadline.save();
    res.json({ message: 'Submitted successfully', deadline });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET - teacher views who submitted
router.get('/:id/submissions', authMiddleware, requireRole('teacher'), async (req, res) => {
  try {
    const deadline = await Deadline.findById(req.params.id);
    if (!deadline) return res.status(404).json({ error: 'Deadline not found' });
    res.json({
      title: deadline.title,
      dueDate: deadline.dueDate,
      totalSubmissions: deadline.submissions.length,
      submissions: deadline.submissions
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET - teacher views who has NOT submitted
router.get('/:id/not-submitted', authMiddleware, requireRole('teacher'), async (req, res) => {
  try {
    const deadline = await Deadline.findById(req.params.id);
    if (!deadline) return res.status(404).json({ error: 'Deadline not found' });
    const orQuery = deadline.targets.map(t => ({ department: t.department, section: t.section }));
    const allStudents = orQuery.length > 0
      ? await User.find({ role: 'student', $or: orQuery }, 'name email department section')
      : [];
    const submittedIds = deadline.submissions.map(s => s.student.toString());
    const notSubmitted = allStudents.filter(s => !submittedIds.includes(s._id.toString()));
    res.json({ total: notSubmitted.length, notSubmitted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE deadline
router.delete('/:id', authMiddleware, requireRole('teacher'), async (req, res) => {
  try {
    await Deadline.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;