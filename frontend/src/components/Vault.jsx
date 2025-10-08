import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { encrypt, decrypt } from '../utils/crypto.js';
import toast from 'react-hot-toast';

const Vault = ({ generatedPassword }) => {
  const { user, vaultAccess } = useAuth();
  const [vaultItems, setVaultItems] = useState([]);
  const [website, setWebsite] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [addShowPassword, setAddShowPassword] = useState(false);
  const [visibleMap, setVisibleMap] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (generatedPassword) {
      setPassword(generatedPassword);
    }
  }, [generatedPassword]);

  const fetchVault = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL}/api/vault/${vaultAccess.vaultId}`, { withCredentials: true });
      if (!Array.isArray(data) || data.length === 0) {
        // Nothing to show
        setVaultItems([]);
      } else {
        const decryptedItems = data.map(item => {
          try {
            const decrypted = item && item.encryptedData ? JSON.parse(decrypt(item.encryptedData, vaultAccess.key)) : {};
            return { ...item, ...decrypted };
          } catch (e) {
            console.error('Failed to decrypt vault item', e, item);
            // Skip malformed items
            return null;
          }
        }).filter(Boolean);
        setVaultItems(decryptedItems);
      }
    } catch (err) {
      console.error('Failed to fetch vault', err);
      setVaultItems([]);
      const msg = err?.response?.data?.message || 'Could not fetch vault data. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (vaultAccess) {
      fetchVault();
    }
  }, [vaultAccess]);

  const handleAnalyzePassword = async () => {
    setAnalyzing(true);
    try {
      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/analyze-strength`,
        { password },
        { withCredentials: true }
      );
      setAnalysis(res.data);
    } catch (err) {
      console.error('Password analysis failed', err);
      toast.error('Failed to analyze password');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    const dataToEncrypt = JSON.stringify({ username, password });
    const encryptedData = encrypt(dataToEncrypt, vaultAccess.key);

    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/vault/${vaultAccess.vaultId}/items`, 
        { 
          website, 
          encryptedData 
        }, 
        { withCredentials: true }
      );
      fetchVault(); // Re-fetch to update the list with correct IDs
      setWebsite('');
      setUsername('');
      setPassword('');
      toast.success('Credential saved successfully!');
    } catch (err) {
      console.error('Failed to add item', err);
      setError('Could not save new item.');
      toast.error('Could not save new item.');
    }
  };
  const handleDeleteItem = async (id) => {
    const originalVaultItems = [...vaultItems];
    setVaultItems(vaultItems.filter(item => item._id !== id));
    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/vault/${vaultAccess.vaultId}/items/${id}`, 
        { withCredentials: true }
      );
      toast.success('Credential deleted successfully!');
    } catch (err) {
      console.error('Failed to delete item', err);
      setError('Could not delete item.');
      setVaultItems(originalVaultItems);
      toast.error('Could not delete item.');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const toggleItemVisibility = (id) => {
    setVisibleMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div>
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <h2 className="text-2xl font-bold mb-4">Add New Credential</h2>
        <form onSubmit={handleAddItem} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <input type="text" value={website} onChange={e => setWebsite(e.target.value)} placeholder="Website (e.g., google.com)" className="p-2 border rounded md:col-span-1" required />
          <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Username or Email" className="p-2 border rounded md:col-span-1" required />
          <div className="md:col-span-1 flex items-center gap-2">
            <div className="flex-1 flex items-center">
              <input type={addShowPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="p-2 border rounded w-full" required />
              <button type="button" onClick={() => setAddShowPassword(s => !s)} className="ml-2 bg-white border px-2 rounded" title={addShowPassword ? 'Hide password' : 'Show password'}>
                {addShowPassword ? '🙈' : '👁️'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleAnalyzePassword}
              className="bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded whitespace-nowrap"
              disabled={analyzing || !password}
            >
              {analyzing ? 'Analyzing...' : 'Analyze'}
            </button>
          </div>
          <button type="submit" className="bg-blue-500 text-white p-2 rounded hover:bg-blue-600 md:col-span-1">Add to Vault</button>
        </form>
        {analysis && (
          <div className="mt-4 p-4 bg-gray-50 rounded">
            <h4 className="font-semibold">Password Analysis</h4>
            <p>Strength Score: <span className="font-medium">{analysis.strengthScore}</span></p>
            <p>{analysis.feedback}</p>
            {analysis.suggestions?.length > 0 && (
              <ul className="list-disc ml-5 mt-2">
                {analysis.suggestions.map((suggestion, idx) => (
                  <li key={idx}>{suggestion}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <h2 className="text-2xl font-bold mb-4">Your Vault</h2>
      {error && <p className="text-red-500 bg-red-100 p-3 rounded mb-4">{error}</p>}
      {loading ? (
        <p>Loading vault...</p>
      ) : (
        <div className="bg-white p-6 rounded-lg shadow-md">
          {vaultItems.length > 0 ? (
            <ul>
              {vaultItems.map(item => (
                <li key={item._id} className="flex justify-between items-center border-b py-3">
                  <div>
                    <p className="font-bold text-lg">{item.website}</p>
                    <p className="text-gray-600 flex items-center">
                      {item.username}
                      <button onClick={() => copyToClipboard(item.username)} className="ml-2 text-sm text-blue-500 hover:text-blue-700">Copy</button>
                    </p>
                    <p className="text-gray-600 flex items-center">
                      {visibleMap[item._id] ? item.password : '********'}
                      <button onClick={() => toggleItemVisibility(item._id)} className="ml-2 text-sm text-gray-600 hover:text-gray-800">{visibleMap[item._id] ? '🙈' : '👁️'}</button>
                      <button onClick={() => copyToClipboard(item.password)} className="ml-2 text-sm text-blue-500 hover:text-blue-700">Copy</button>
                    </p>
                  </div>
                  <button onClick={() => handleDeleteItem(item._id)} className="text-red-500 hover:text-red-700">Delete</button>
                </li>
              ))}
            </ul>
          ) : <p>Your vault is empty. Add a new credential to get started!</p>}
        </div>
      )}
    </div>
  );
};

export default Vault;