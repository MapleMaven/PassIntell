import React from 'react';

const LoginPage = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md">
        <form className="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
          <div className="mb-4">
            <h1 className="text-center text-2xl font-bold">Login</h1>
          </div>
          <div className="mb-6">
            <a
              href="http://localhost:5000/auth/google"
              role="button"
              aria-label="Sign in with Google"
              className="block bg-blue-500 hover:bg-blue-700 text-white font-bold py-4 px-4 rounded focus:outline-none focus:shadow-outline w-full text-center text-lg"
            >
              Sign in with Google
            </a>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;