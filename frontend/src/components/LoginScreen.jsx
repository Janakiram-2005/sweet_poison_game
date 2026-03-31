import React, { useState } from 'react';

const LoginScreen = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!username.trim() || !password.trim()) {
       setError("Credentials required");
       return;
    }

    setLoading(true);
    const endpoint = isRegister ? '/api/signup' : '/api/login';
    
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        onLogin(data.username, data.coins);
      } else {
        setError(data.detail || (isRegister ? "Registration failed" : "Invalid credentials!"));
      }
    } catch (err) {
      console.error(err);
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 backdrop-blur-md z-30 p-4">
      <div className="bg-gray-800 p-6 sm:p-8 rounded-2xl shadow-2xl border border-gray-700 flex flex-col items-center w-full max-w-[350px]">
        <h2 className="text-3xl font-black mb-6 text-white uppercase tracking-widest">
          {isRegister ? "Sign Up" : "Login"}
        </h2>
        
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div>
            <label className="block text-gray-400 text-xs font-bold mb-2 uppercase tracking-wider" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              type="text"
              className="w-full px-4 py-3 bg-gray-900 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
              placeholder="Your Name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          
          <div>
            <label className="block text-gray-400 text-xs font-bold mb-2 uppercase tracking-wider" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="w-full px-4 py-3 bg-gray-900 text-white rounded-lg border border-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-colors"
              placeholder="***"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
            />
          </div>

          {error && (
            <p className="text-red-500 text-sm font-bold text-center mt-2 animate-pulse">
              {error}
            </p>
          )}

          <button 
            type="submit"
            disabled={loading}
            className="w-full mt-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-400 hover:to-yellow-400 disabled:opacity-50 text-amber-950 font-black rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.4)] transform hover:-translate-y-1 transition-all duration-200 text-lg tracking-widest uppercase"
          >
            {loading ? (isRegister ? "Creating..." : "Logging in...") : (isRegister ? "Create Account" : "Enter Game")}
          </button>
          
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
              }}
              className="text-gray-400 hover:text-white text-sm transition-colors uppercase tracking-wider font-bold"
            >
              {isRegister ? "Already have an account? Login" : "Need an account? Sign Up"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginScreen;
