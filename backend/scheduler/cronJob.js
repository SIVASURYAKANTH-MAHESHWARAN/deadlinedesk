const cron = require('node-cron');
const Deadline = require('../models/Deadline');
const User = require('../models/User');
const { sendReminder } = require('../services/notificationService');

cron.schedule('0 8 * * *', async () => {
  try {
    const today = new Date();
    const in2Days = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = await Deadline.find({
      dueDate: { $gte: today, $lte: in2Days }
    });
    if (upcomingDeadlines.length === 0) return;
    for (const deadline of upcomingDeadlines) {
      const orQuery = deadline.targets.map(t => ({
        department: t.department,
        section: t.section
      }));
      const students = orQuery.length > 0
        ? await User.find({ role: 'student', $or: orQuery })
        : [];
      const submittedIds = deadline.submissions.map(s => s.student.toString());
      for (const student of students) {
        if (!submittedIds.includes(student._id.toString())) {
          const daysLeft = Math.ceil((deadline.dueDate - today) / (1000 * 60 * 60 * 24));
          await sendReminder(student.email, deadline.title, daysLeft, 'reminder', student.name);
        }
      }
    }
    console.log('Reminders sent');
  } catch (err) {
    console.error('CronJob error:', err.message);
  }
});