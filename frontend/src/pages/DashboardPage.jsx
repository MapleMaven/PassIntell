import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import MasterPasswordModal from '../components/MasterPasswordModal';
import Vault from '../components/Vault';
import PasswordGenerator from '../components/PasswordGenerator';
import Pusher from 'pusher-js';

const DashboardPage = () => {
  const { user, vaultAccess } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [vaultVersion, setVaultVersion] = useState(0);

  useEffect(() => {
    if (user && !vaultAccess) {
      setShowModal(true);
    } else if (user && vaultAccess) {
      setShowModal(false);
    }
  }, [user, vaultAccess]);

  useEffect(() => {
    if (user) {
      const pusher = new Pusher(import.meta.env.VITE_PUSHER_APP_KEY, {
        cluster: import.meta.env.VITE_PUSHER_CLUSTER,
      });

      const channel = pusher.subscribe(`vault-channel-${user.id}`);
      channel.bind('vault-updated', () => {
        setVaultVersion(prevVersion => prevVersion + 1);
      });

      return () => {
        pusher.unsubscribe(`vault-channel-${user.id}`);
      };
    }
  }, [user]);

  const handlePasswordGenerated = (password) => {
    setGeneratedPassword(password);
  };

  return (
    <div>
      {showModal && <MasterPasswordModal onClose={() => setShowModal(false)} />}
      {!showModal && user && (
        <>
          <h1 className="text-3xl font-bold mb-4">Dashboard</h1>
          <PasswordGenerator onPasswordGenerated={handlePasswordGenerated} />
          <Vault generatedPassword={generatedPassword} vaultVersion={vaultVersion} />
        </>
      )}
    </div>
  );
};

export default DashboardPage;