import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const HomePage = () => {
  const { checkUser } = useAuth();

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  return (
    <div className="text-center h-[calc(100vh-12rem)] flex flex-col items-center justify-center">
      <div>
        <h1 className="text-4xl font-bold mb-4">Welcome to IntelliSafe</h1>
        <p className="text-lg mb-8">
          Your secure, AI-powered password manager.
        </p>
        <div className="flex justify-center">
          <Link to="/login" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded">Login</Link>
        </div>
      </div>
    </div>
  );
};

export default HomePage;