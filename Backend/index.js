const result = require('dotenv').config({ silent: true });
if (!result || result.error) {
  // fallback: try to load .env manually from this directory
  const fs = require('fs');
  const path = require('path');
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    content.split('\n').forEach(line => {
      const m = line.match(/^\s*([A-Za-z0-9_]+)=(.*)$/);
      if (m) process.env[m[1]] = m[2].trim();
    });
    console.log('[dotenv] fallback loaded .env');
  }
}

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const cookieParser = require('cookie-parser');
const User = require('./models/user.model');
const authRouter = require('./auth');
const apiRouter = require('./api');
const vaultRouter = require('./routes/vault');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

// Request logging removed for production

const uri = process.env.MONGO_URI;
mongoose.connect(uri, {});
const connection = mongoose.connection;
connection.once('open', () => {
  // MongoDB connection established
})

connection.on('error', err => {~
  console.error('MongoDB connection error:', err && err.message ? err.message : err);
});

// Minimal connection error handling kept
connection.on('error', err => {
  console.error('MongoDB connection error:', err && err.message ? err.message : err);
});

// Mount routes
app.use('/auth', authRouter);
app.use('/api', apiRouter);
app.use('/api/vault', vaultRouter);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Debug routes removed for production

app.listen(port, () => {
    console.log(`Server is running on port: ${port}`);
});