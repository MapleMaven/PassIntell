const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const dataBlobSchema = new Schema({
  vaultIdentifier: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  encryptedData: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

const DataBlob = mongoose.model('DataBlob', dataBlobSchema);

module.exports = DataBlob;