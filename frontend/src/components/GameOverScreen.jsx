import React, { useState, useEffect } from 'react';

const GameOverScreen = ({ score, currentUser, activeTournament, onRestart, onMenu, onTournamentEnd }) => {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-submit if it's a tournament
  useEffect(() => {
    if (activeTournament && currentUser && !submitted && !loading) {
      const submitTournamentScore = async () => {
        setLoading(true);
        try {
          const res = await fetch('http://localhost:8000/api/tournament/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              tournament_id: activeTournament, 
              username: currentUser.username, 
              score 
            })
          });
          const data = await res.json();
          if (res.ok) {
            onTournamentEnd(data); // Pass full data to App to determine if 'open' or 'finished'
          } else {
            setError(data.detail || "Failed to submit tournament score");
          }
        } catch(e) {
          setError("Network Error");
        } finally {
          setLoading(false);
        }
      };
      
      submitTournamentScore();
    }
  }, [activeTournament, currentUser, score, submitted, loading, onTournamentEnd]);

  const handleStandardSubmit = async (e) => {
    e.preventDefault();
    if (submitted || loading || !currentUser) return;
    
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUser.username, score })
      });
      if (response.ok) {
        setSubmitted(true);
      }
    } catch (err) {
      setError("Failed to submit score");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/60 backdrop-blur-md z-20">
      <div className="bg-gray-900 p-8 rounded-2xl shadow-[0_0_30px_rgba(239,68,68,0.3)] border border-red-500/30 flex flex-col items-center text-center max-w-[85%] w-[350px]">
        
        {activeTournament ? (
          <>
            <h2 className="text-4xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-br from-red-400 to-orange-500 uppercase tracking-widest drop-shadow-sm">
              Run Complete
            </h2>
            <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-gray-300">Sending score to tournament...</p>
            {error && <p className="text-red-500 mt-4">{error}</p>}
          </>
        ) : (
          <>
            <h2 className="text-4xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-br from-red-400 to-orange-500 uppercase tracking-widest drop-shadow-sm">
              Game Over
            </h2>
            
            <div className="text-gray-400 mb-6 font-semibold uppercase tracking-widest text-sm">
              Final Score <br/>
              <span className="text-5xl font-black text-white">{score}</span>
            </div>

            {!submitted ? (
              <form onSubmit={handleStandardSubmit} className="w-full mb-6">
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-50 text-white font-bold rounded-lg shadow-lg flex justify-center uppercase tracking-wide"
                >
                  {loading ? 'Saving...' : `Save as ${currentUser?.username}`}
                </button>
              </form>
            ) : (
              <div className="text-green-400 font-bold mb-6 bg-green-900/30 px-4 py-3 rounded-lg border border-green-500/30 w-full animate-pulse">
                ✅ Score Saved!
              </div>
            )}

            <div className="flex gap-4 w-full">
              <button 
                onClick={onMenu}
                className="flex-1 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold rounded-xl border border-gray-700 shadow-md transition-all duration-200 uppercase text-sm tracking-widest"
              >
                Menu
              </button>
              <button 
                onClick={onRestart}
                className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-[0_0_15px_rgba(59,130,246,0.5)] transition-all duration-200 uppercase text-sm tracking-widest"
              >
                Retry
              </button>
            </div>
            {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
          </>
        )}

      </div>
    </div>
  );
};

export default GameOverScreen;
