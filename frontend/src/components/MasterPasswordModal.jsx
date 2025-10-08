import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createVaultIdentifier, encrypt, decrypt } from '../utils/crypto';
import axios from 'axios';

const MasterPasswordModal = ({ onClose }) => {
  const { user, setMaster } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const axiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      return setError('Master password must be at least 8 characters long');
    }

    try {
      const vaultIdentifier = createVaultIdentifier(user.googleId, password);
      
      // Try to fetch existing vault
      try {
        const { data } = await axiosInstance.get(`/api/blob/${vaultIdentifier}`);
        try {
          // Try to decrypt - if successful, it's the correct password
          const decryptedString = decrypt(data.encryptedData, password);
          const decrypted = JSON.parse(decryptedString);
          setMaster({ key: password, vaultId: vaultIdentifier });
          await axiosInstance.post('/api/vault/access', { vaultId: vaultIdentifier });
          onClose();
        } catch (decryptError) {
          setError('Incorrect master password');
        }
      } catch (fetchError) {
        if (fetchError.response && fetchError.response.status === 404) {
          // Vault doesn't exist - create new one silently
          const newVault = {
            verify: 'INTELLISAFE_V1',
            credentials: []
          };
          const encryptedData = encrypt(JSON.stringify(newVault), password);
          await axiosInstance.post('/api/blob', {
            vaultIdentifier,
            encryptedData
          });
          setMaster({ key: password, vaultId: vaultIdentifier });
          await axiosInstance.post('/api/vault/access', { vaultId: vaultIdentifier });
          onClose();
        } else {
          setError('Failed to access vault. Please try again.');
        }
      }
    } catch (err) {
      setError('Failed to access vault. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
      <div className="bg-white p-8 rounded-lg">
        <h2 className="text-2xl font-bold mb-4">Enter Master Password</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded mb-4"
            placeholder="Your master password"
            autoFocus
          />
          {error && <p className="text-red-500 mb-4">{error}</p>}
          <button
            type="submit"
            className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
          >
            Access Vault
          </button>
        </form>
      </div>
    </div>
  );
};


export default MasterPasswordModal;