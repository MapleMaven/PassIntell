const router = require('express').Router();
const DataBlob = require('./models/data-blob.model');

// Get a data blob by its identifier
router.get('/blob/:identifier', async (req, res) => {
  try {
    const blob = await DataBlob.findOne({ vaultIdentifier: req.params.identifier });
    if (!blob) {
      return res.status(404).json({ message: 'Blob not found' });
    }
    res.json({ encryptedData: blob.encryptedData });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching blob', error: err.message });
  }
});

// Create a new data blob
router.post('/blob', async (req, res) => {
  try {
    const { vaultIdentifier, encryptedData } = req.body;
    if (!vaultIdentifier || !encryptedData) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    const newBlob = new DataBlob({
      vaultIdentifier,
      encryptedData
    });
    
    const savedBlob = await newBlob.save();
    res.status(201).json(savedBlob);
  } catch (err) {
    if (err.code === 11000) { // Duplicate key error
      return res.status(409).json({ message: 'Vault identifier already exists' });
    }
    res.status(500).json({ message: 'Error creating blob', error: err.message });
  }
});

// Update a data blob
router.put('/blob/:identifier', async (req, res) => {
  try {
    const { encryptedData } = req.body;
    if (!encryptedData) {
      return res.status(400).json({ message: 'Missing encrypted data' });
    }
    
    const updatedBlob = await DataBlob.findOneAndUpdate(
      { vaultIdentifier: req.params.identifier },
      { encryptedData },
      { new: true }
    );
    
    if (!updatedBlob) {
      return res.status(404).json({ message: 'Blob not found' });
    }
    
    res.json(updatedBlob);
  } catch (err) {
    res.status(500).json({ message: 'Error updating blob', error: err.message });
  }
});

// NOTE: export moved to the end of this file so all routes are registered before export

// Simple local password analyzer fallback
function localAnalyzePassword(password) {
  const suggestions = [];
  let score = 0;

  if (!password) {
    return { strengthScore: 0, feedback: 'No password provided', suggestions: ['Provide a password to analyze'] };
  }

  // length based scoring
  if (password.length >= 12) score += 40;
  else if (password.length >= 8) score += 20;
  else score += 5;

  // variety
  if (/[a-z]/.test(password)) score += 15;
  if (/[A-Z]/.test(password)) score += 15;
  if (/[0-9]/.test(password)) score += 15;
  if (/[^A-Za-z0-9]/.test(password)) score += 15;

  // common weak patterns
  const lower = password.toLowerCase();
  if (lower.includes('password') || lower.includes('1234') || lower.includes('qwerty')) {
    suggestions.push('Avoid common words or sequences like "password" or "1234".');
    score = Math.max(0, score - 30);
  }

  if (password.length < 8) suggestions.push('Use at least 8 characters, 12+ recommended.');
  if (!/[A-Z]/.test(password)) suggestions.push('Add uppercase letters.');
  if (!/[0-9]/.test(password)) suggestions.push('Include numbers.');
  if (!/[^A-Za-z0-9]/.test(password)) suggestions.push('Include symbols (e.g., !, @, #).');

  // normalize to 0-100
  score = Math.max(0, Math.min(100, Math.round(score)));

  const feedback = score >= 70 ? 'Strong password' : score >= 40 ? 'Moderate strength' : 'Weak password';

  return { strengthScore: score, feedback, suggestions };
}

// Shared analyze logic (tries external AI if configured, otherwise falls back to localAnalyzePassword)
async function analyzePasswordLogic(password) {
  const apiUrl = process.env.GEMINI_API_URL;
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiUrl && apiKey) {
    try {
      let axios;
      try {
        axios = require('axios');
      } catch (e) {
        console.warn('axios not installed; falling back to local analyzer');
        return localAnalyzePassword(password);
      }

      const prompt = `Analyze the security of the password '${password}'. Return a JSON object with keys: strengthScore (0-100), feedback (brief), suggestions (array of strings). Only output valid JSON.`;

      const response = await axios.post(apiUrl, {
        prompt,
        max_tokens: 300,
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      const body = response.data;
      const result = typeof body === 'string' ? JSON.parse(body) : body;
      return result;
    } catch (err) {
      console.error('AI analyze error, falling back to local analyzer', err && err.message ? err.message : err);
      return localAnalyzePassword(password);
    }
  }

  // No AI configured
  return localAnalyzePassword(password);
}

// Analyze password strength (uses external AI if configured via env, otherwise local analyzer)
router.post('/analyze-password', async (req, res) => {
  const { password } = req.body;
  if (typeof password !== 'string') return res.status(400).json({ message: 'password is required' });
  try {
    const analysis = await analyzePasswordLogic(password);
    return res.json(analysis);
  } catch (err) {
    console.error('analyze-password handler error', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Error analyzing password' });
  }
});

// Alias route so frontend can call /api/analyze-strength
router.post('/analyze-strength', async (req, res) => {
  const { password } = req.body;
  if (typeof password !== 'string') return res.status(400).json({ message: 'password is required' });
  try {
    const analysis = await analyzePasswordLogic(password);
    return res.json(analysis);
  } catch (err) {
    console.error('analyze-strength handler error', err && err.message ? err.message : err);
    return res.status(500).json({ message: 'Error analyzing password' });
  }
});

// GET /api/blob/:identifier
router.get('/blob/:identifier', async (req, res) => {
  const { identifier } = req.params;
  try {
    const blob = await VaultItem.findOne({ vaultId: identifier });
    if (!blob) return res.status(404).json({ message: 'Blob not found' });
    res.json(blob);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/blob
router.post('/blob', async (req, res) => {
  // request logging removed for production
  const { userId, vaultId, website, encryptedData } = req.body;
  if (!userId || !vaultId || !website || !encryptedData) {
    console.log('Validation failed: Missing required fields');
    return res.status(400).json({ message: 'userId, vaultId, website, and encryptedData are required' });
  }
  try {
    const newBlob = new VaultItem({ userId, vaultId, website, encryptedData });
    await newBlob.save();
    res.status(201).json(newBlob);
  } catch (error) {
    console.error('Error saving blob:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/blob/:identifier
router.put('/blob/:identifier', async (req, res) => {
  const { identifier } = req.params;
  const { encryptedData } = req.body;
  if (!encryptedData) {
    return res.status(400).json({ message: 'encryptedData is required' });
  }
  try {
    const updatedBlob = await VaultItem.findOneAndUpdate(
      { vaultId: identifier },
      { encryptedData },
      { new: true }
    );
    if (!updatedBlob) return res.status(404).json({ message: 'Blob not found' });
    res.json(updatedBlob);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});


module.exports = router;