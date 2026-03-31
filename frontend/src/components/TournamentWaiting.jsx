import React, { useEffect, useState } from 'react';

const TournamentWaiting = ({ username, tournamentId, onMatchFound, onCancel }) => {
  const [status, setStatus] = useState('waiting');
  
  useEffect(() => {
    let active = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/tournament/status/${tournamentId}`);
        const data = await res.json();
        
        if (!active) return;

        if (data.status === 'playing') {
          clearInterval(interval);
          onMatchFound();
        } else if (data.status === 'cancelled') {
          clearInterval(interval);
          setStatus('cancelled');
        }
      } catch (e) {
        console.error(e);
      }
    }, 2000);
    
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [tournamentId, onMatchFound]);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/95 backdrop-blur-md z-40">
      <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700 flex flex-col items-center text-center w-[350px]">
        <h2 className="text-3xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500 uppercase tracking-widest">
          Tournament
        </h2>
        
        {status === 'waiting' ? (
          <>
            <div className="text-blue-400 text-lg font-bold mb-6 animate-pulse">
              Waiting for opponent...
            </div>
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-8 text-xs text-gray-400 uppercase tracking-wider">Timeout in 2 minutes</p>
          </>
        ) : (
          <>
            <div className="text-red-400 text-xl font-bold mb-4">
              Cancelled
            </div>
            <p className="mb-8 text-gray-300 text-sm">No opponent found. Your 100 coins have been refunded.</p>
            <button 
              onClick={onCancel}
              className="w-full px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-xl shadow-lg transition-all uppercase tracking-widest"
            >
              Back to Menu
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default TournamentWaiting;
