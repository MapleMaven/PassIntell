// GOOGLE_CLIENT_ID logged during development removed for production
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const jwt = require('jsonwebtoken');
const User = require('./models/user.model');
const router = require('express').Router();
const { protect } = require('./middleware');

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_URL}/auth/google/callback`
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ googleId: profile.id });

        if (!user) {
          user = await User.create({
            googleId: profile.id,
            name: profile.displayName,
            email: profile.emails[0].value,
          });
        }

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }
  ));

  router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

  router.get('/google/callback', passport.authenticate('google', { session: false }), (req, res) => {
    const token = jwt.sign({ id: req.user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production' });
    res.redirect(process.env.CLIENT_URL);
  });
} else {
  console.warn('Google OAuth not configured; skipping Google routes');
}

router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.userId).lean(); // Use .lean() for a plain JS object
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Create a payload and explicitly remove the main password hash
    const userPayload = { ...user };
    const hasMasterPassword = !!user.encryptedMasterPassword;
  // remove sensitive encrypted master password but keep verification token
  delete userPayload.encryptedMasterPassword;

  // expose a safe boolean for the frontend to decide which modal to show
  userPayload.hasMasterPassword = hasMasterPassword;

  // keep masterPasswordVerification so the frontend can verify the master password
  // (it's a hash/encrypted token, not the raw password)
  userPayload.masterPasswordVerification = user.masterPasswordVerification;

  res.json(userPayload);
  } catch (error) {
    console.error('Error in /me route:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/logout', (req, res) => {
  res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
  res.sendStatus(200);
});

module.exports = router;
