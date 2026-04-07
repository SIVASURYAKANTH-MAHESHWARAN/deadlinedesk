const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, department, section, sections } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    const hashed = await bcrypt.hash(password, 10);
    const userData = { name, email, password: hashed, role };
    if (role === 'student') {
      userData.department = department;
      userData.section = section;
    } else {
      userData.sections = sections || [];
    }
    const user = new User(userData);
    await user.save();
    const token = jwt.sign(
      { userId: user._id, role: user.role, name: user.name,
        department: user.department, section: user.section,
        sections: user.sections },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.status(201).json({
      token,
      user: { id: user._id, name, email, role,
              department: user.department, section: user.section,
              sections: user.sections }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign(
      { userId: user._id, role: user.role, name: user.name,
        department: user.department, section: user.section,
        sections: user.sections },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email,
              role: user.role, department: user.department,
              section: user.section, sections: user.sections }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/students', authMiddleware, requireRole('teacher'), async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }, 'name email department section');
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;