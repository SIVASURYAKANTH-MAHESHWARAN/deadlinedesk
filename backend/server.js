const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const documentRoutes = require('./routes/documents');
const authRoutes = require('./routes/auth');
const deadlineRoutes = require('./routes/deadlines');  
require('./scheduler/cronJob');

const app = express();
app.use(cors({ origin: "https://deadlinedesk.vercel.app" }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/deadlines', deadlineRoutes);  // ← ADD THIS

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

app.listen(5000, () => console.log('Server running on port 5000'));