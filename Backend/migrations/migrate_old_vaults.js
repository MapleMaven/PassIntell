/*
  Migration script: migrate_old_vaults.js
  - Dry-run by default. Use --apply to actually write to DB.
  - Optionally pass --user <userId> to migrate a single user.

  Usage:
    node migrate_old_vaults.js         # dry-run
    node migrate_old_vaults.js --apply # perform migration
    node migrate_old_vaults.js --user 64a... --apply
*/

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const argv = require('minimist')(process.argv.slice(2));
const APPLY = !!argv.apply;
const USER = argv.user || null;

const root = path.join(__dirname, '..');
require('dotenv').config({ path: path.join(root, '.env') });

const User = require('../models/user.model');
const VaultItem = require('../models/vault-item.model');

async function connect() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI not set in .env');
  await mongoose.connect(uri);
}

function makeVaultId(seed) {
  return crypto.createHash('sha256').update(seed).digest('hex');
}

async function main() {
  console.log('Migration dry-run mode:', !APPLY);
  await connect();

  const q = USER ? { _id: USER } : { vault: { $exists: true, $ne: [] } };
  const users = await User.find(q).lean();

  console.log('Users to inspect:', users.length);
  let totalItems = 0;
  for (const u of users) {
    const oldVault = u.vault || [];
    if (!oldVault.length) continue;

    // create deterministic vaultId for legacy data
    const vaultId = makeVaultId(String(u._id) + ':legacy');
    console.log(`User ${u._id} has ${oldVault.length} items -> vaultId ${vaultId}`);

    const items = oldVault.map(it => ({
      userId: u._id,
      vaultId,
      website: it.website || 'unknown',
      encryptedData: it.encryptedData,
      createdAt: it.createdAt || new Date(),
      updatedAt: it.updatedAt || new Date()
    }));

    totalItems += items.length;

    if (APPLY) {
      // insert items
      const res = await VaultItem.insertMany(items);
      console.log(`Inserted ${res.length} items for user ${u._id}`);

      // update user.vaults
      const userDoc = await User.findById(u._id);
      userDoc.vaults = userDoc.vaults || [];
      if (!userDoc.vaults.includes(vaultId)) userDoc.vaults.push(vaultId);
      // optionally remove old vault field
      userDoc.vault = undefined;
      await userDoc.save();
      console.log(`Updated user ${u._id} vaults`);
    } else {
      console.log(`DRY: Would insert ${items.length} VaultItem docs for user ${u._id}`);
      console.log(items.slice(0,3));
    }
  }

  console.log('Total items processed:', totalItems);
  await mongoose.disconnect();
  console.log('Done');
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
