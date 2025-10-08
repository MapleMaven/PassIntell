const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const vaultItemSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    required: true,
    ref: 'User'
  },
  vaultId: {
    type: String,
    required: true
  },
  website: {
    type: String,
    required: true
  },
  encryptedData: {
    type: String,
    required: true
  }
}, {
  timestamps: true,
});

// Compound index to efficiently query items for a specific user's vault
vaultItemSchema.index({ userId: 1, vaultId: 1 });

const VaultItem = mongoose.model('VaultItem', vaultItemSchema);

module.exports = VaultItem;