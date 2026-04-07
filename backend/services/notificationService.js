const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function sendReminder(email, docName, daysLeft, type = 'reminder', studentName = 'Student') {
  let subject, text;

  if (type === 'new') {
    subject = `📋 New Deadline Posted: ${docName}`;
    text = `Hi ${studentName},\n\nYour teacher has posted a new deadline:\n\n📌 Title: ${docName}\n⏰ Due in: ${daysLeft} days\n\nPlease log in to DeadlineDesk and submit before the due date.\n\n- DeadlineDesk`;
  } else {
    subject = `⏰ Reminder: "${docName}" due in ${daysLeft} days`;
    text = `Hi ${studentName},\n\nThis is a reminder that "${docName}" is due in ${daysLeft} days.\n\nPlease submit it soon!\n\n- DeadlineDesk`;
  }

  await transporter.sendMail({
    from: `"DeadlineDesk" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text
  });
}

module.exports = { sendReminder };