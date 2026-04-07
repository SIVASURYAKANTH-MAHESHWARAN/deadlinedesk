require('dotenv').config();
const { sendReminder } = require('./services/notificationService');

async function test() {
  try {
    await sendReminder(
      'sivasuryakanth1@gmail.com',
      'Driving Licence',
      8
    );
    console.log('✅ Email sent successfully! Check your inbox.');
  } catch (err) {
    console.error('❌ Email failed:', err.message);
  }
}

test();