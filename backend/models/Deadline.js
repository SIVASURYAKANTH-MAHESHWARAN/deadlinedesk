const mongoose = require('mongoose');
const submissionSchema = new mongoose.Schema({
  student:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  studentName:  { type: String, required: true },
  studentEmail: { type: String, required: true },
  submittedAt:  { type: Date, default: Date.now }
});
const deadlineSchema = new mongoose.Schema({
  title:        { type: String, required: true },
  description:  { type: String, default: '' },
  fileLink:     { type: String, default: '' },
  dueDate:      { type: Date, required: true },
  postedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  postedByName: { type: String, required: true },
  targets:      [{ department: String, section: String }],
  submissions:  [submissionSchema]
}, { timestamps: true });
module.exports = mongoose.model('Deadline', deadlineSchema);