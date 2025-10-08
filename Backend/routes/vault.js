const router = require('express').Router();
const User = require('../models/user.model');
const VaultItem = require('../models/vault-item.model');
const { protect } = require('../middleware');

// In-memory fallback store when DB is unavailable
const inMemoryStore = {
  users: {} // userId -> { vaults: [vaultId], items: { vaultId: [items] } }
};

// Each user can have multiple vaults
router.post('/access', protect, async (req, res) => {
  console.log('[vault] POST /access called for user', req.userId);
  const { vaultId } = req.body;
  if (!vaultId) {
    return res.status(400).json({ message: 'Vault ID is required' });
  }

  try {
    const user = await User.findById(req.userId).exec();
    if (!user) {
      // fallback to in-memory
      const uid = req.userId;
      if (!inMemoryStore.users[uid]) inMemoryStore.users[uid] = { vaults: [], items: {} };
      if (!inMemoryStore.users[uid].vaults.includes(vaultId)) inMemoryStore.users[uid].vaults.push(vaultId);
      return res.json({ message: 'Vault access granted (in-memory)', vaultId });
    }

    if (!user.vaults) user.vaults = [];
    if (!user.vaults.includes(vaultId)) {
      user.vaults.push(vaultId);
      await user.save();
    }

    res.json({ message: 'Vault access granted', vaultId });
  } catch (error) {
    console.error('Vault access error:', error);
    // fallback to in-memory on error
    const uid = req.userId;
    if (!inMemoryStore.users[uid]) inMemoryStore.users[uid] = { vaults: [], items: {} };
    if (!inMemoryStore.users[uid].vaults.includes(vaultId)) inMemoryStore.users[uid].vaults.push(vaultId);
    return res.json({ message: 'Vault access granted (in-memory)', vaultId });
  }
});

// Get vault contents
router.get('/:vaultId', protect, async (req, res) => {
  console.log('[vault] GET /:vaultId called for user', req.userId, 'vaultId', req.params.vaultId);
  const { vaultId } = req.params;

  try {
    const user = await User.findById(req.userId).exec();
    if (!user) {
      // fallback to in-memory
      const uid = req.userId;
      const userMem = inMemoryStore.users[uid];
      if (!userMem || !userMem.vaults.includes(vaultId)) {
        return res.status(403).json({ message: 'Vault access denied' });
      }
      const items = (userMem.items[vaultId] || []);
      return res.json(items);
    }

    if (!user.vaults || !user.vaults.includes(vaultId)) {
      return res.status(403).json({ message: 'Vault access denied' });
    }

    const vault = await VaultItem.find({ 
      userId: req.userId,
      vaultId: vaultId
    }).exec();

    res.json(vault);
  } catch (error) {
    console.error('Vault fetch error:', error);
    // try in-memory on error
    const uid = req.userId;
    const userMem = inMemoryStore.users[uid];
    if (!userMem || !userMem.vaults.includes(vaultId)) {
      return res.status(500).json({ message: 'Failed to fetch vault' });
    }
    return res.json(userMem.items[vaultId] || []);
  }
});

// Add item to vault
router.post('/:vaultId/items', protect, async (req, res) => {
  console.log('[vault] POST /:vaultId/items called for user', req.userId, 'vaultId', req.params.vaultId);
  const { vaultId } = req.params;
  const { encryptedData } = req.body;

  try {
    const user = await User.findById(req.userId).exec();
    if (!user) {
      // fallback to in-memory
      const uid = req.userId;
      if (!inMemoryStore.users[uid]) inMemoryStore.users[uid] = { vaults: [], items: {} };
      if (!inMemoryStore.users[uid].vaults.includes(vaultId)) {
        return res.status(403).json({ message: 'Vault access denied' });
      }
      const item = {
        _id: Date.now().toString(36),
        website: req.body.website || 'unknown',
        encryptedData
      };
      if (!inMemoryStore.users[uid].items[vaultId]) inMemoryStore.users[uid].items[vaultId] = [];
      inMemoryStore.users[uid].items[vaultId].push(item);
      return res.json(item);
    }

    if (!user.vaults || !user.vaults.includes(vaultId)) {
      return res.status(403).json({ message: 'Vault access denied' });
    }

    const vaultItem = new VaultItem({
      userId: req.userId,
      vaultId: vaultId,
      website: req.body.website,
      encryptedData
    });

    await vaultItem.save();
    res.json(vaultItem);
  } catch (error) {
    console.error('Add vault item error:', error);
    res.status(500).json({ message: 'Failed to add item to vault' });
  }
});

// Delete an item from a vault
router.delete('/:vaultId/items/:itemId', protect, async (req, res) => {
  console.log('[vault] DELETE /:vaultId/items/:itemId called for user', req.userId, 'vaultId', req.params.vaultId, 'itemId', req.params.itemId);
  const { vaultId, itemId } = req.params;
  try {
    const user = await User.findById(req.userId).exec();
    if (!user) {
      // fallback to in-memory
      const uid = req.userId;
      const userMem = inMemoryStore.users[uid];
      if (!userMem || !userMem.vaults.includes(vaultId)) {
        return res.status(403).json({ message: 'Vault access denied' });
      }
      const items = userMem.items[vaultId] || [];
      const idx = items.findIndex(it => it._id === itemId);
      if (idx === -1) return res.status(404).json({ message: 'Item not found' });
      const [deleted] = items.splice(idx, 1);
      return res.json({ message: 'Item deleted', item: deleted });
    }

    if (!user.vaults || !user.vaults.includes(vaultId)) {
      return res.status(403).json({ message: 'Vault access denied' });
    }

    const deleted = await VaultItem.findOneAndDelete({ _id: itemId, userId: req.userId, vaultId }).exec();
    if (!deleted) return res.status(404).json({ message: 'Item not found' });
    return res.json({ message: 'Item deleted', item: deleted });
  } catch (error) {
    console.error('Delete vault item error:', error);
    return res.status(500).json({ message: 'Failed to delete item' });
  }
});

module.exports = router;