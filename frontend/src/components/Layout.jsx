import React from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // When a user becomes authenticated, automatically navigate to the dashboard
  React.useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user]);

  return (
    <div className="flex flex-col min-h-screen">
      <Toaster />
      <header className="bg-gray-800 text-white py-6 sticky top-0 z-50">
         <nav className="container mx-auto relative">
          <Link to="/" className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 text-2xl font-extrabold">
             IntelliSafe
           </Link>
          <div className="absolute right-0 top-1/2 transform -translate-y-1/2">
             {user ? (
               <>
                 <button onClick={handleLogout}>Logout</button>
               </>
             ) : null}
           </div>
         </nav>
       </header>
      <main className="flex-grow container mx-auto p-4 pt-8">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;