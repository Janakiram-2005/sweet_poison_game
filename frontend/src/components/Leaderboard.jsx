import React, { useEffect, useState } from 'react';

const Leaderboard = ({ onBack }) => {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScores = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/leaderboard');
        const data = await response.json();
        setScores(data.leaderboard || []);
      } catch (err) {
        console.error("Failed to fetch leaderboard", err);
      } finally {
        setLoading(false);
      }
    };
    fetchScores();
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-start bg-gray-900 z-30 pt-16">
      <div className="flex flex-col items-center w-full px-8 max-w-[90%]">
        <h2 className="text-3xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-600 uppercase tracking-widest drop-shadow-md pb-2 border-b-2 border-amber-500/30 w-full text-center">
          Top Jumpers
        </h2>
        
        <div className="w-full h-[350px] overflow-y-auto mb-6 pr-2 scrollbar-thin scrollbar-thumb-amber-500 scrollbar-track-gray-800">
          {loading ? (
            <div className="text-center text-gray-400 animate-pulse mt-10 font-bold">Loading Scores...</div>
          ) : scores.length === 0 ? (
            <div className="text-center text-gray-400 mt-10 font-bold">No scores yet. Be the first!</div>
          ) : (
            <ul className="flex flex-col gap-2">
              {scores.map((score, index) => (
                <li 
                  key={index} 
                  className="flex justify-between items-center bg-gray-800 p-3 rounded-lg border border-gray-700 shadow-sm hover:border-amber-500/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`font-black text-lg ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-gray-300' : index === 2 ? 'text-amber-600' : 'text-gray-500'}`}>
                      #{index + 1}
                    </span>
                    <span className="font-bold text-white truncate max-w-[150px]">
                      {score.username}
                    </span>
                  </div>
                  <span className="font-black text-emerald-400 text-lg">
                    {score.score}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button 
          onClick={onBack}
          className="w-full py-4 bg-gray-800 hover:bg-gray-700 text-white font-bold rounded-xl shadow-[0_0_10px_rgba(255,255,255,0.1)] border border-gray-600 transform hover:-translate-y-0.5 transition-all duration-200 uppercase tracking-wide"
        >
          ← Back to Menu
        </button>
      </div>
    </div>
  );
};

export default Leaderboard;
