import React, { useEffect, useState } from 'react';

const TournamentList = ({ currentUser, onCreateChallenge, onJoinChallenge, onBack }) => {
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTournaments = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/tournaments');
      if (res.ok) {
        const data = await res.json();
        setTournaments(data.tournaments);
      }
    } catch (e) {
      console.error("Failed fetching tournaments:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTournaments();
    // Refresh every 3 seconds to update timers and list
    const interval = setInterval(fetchTournaments, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/95 backdrop-blur-md z-30">
        <h2 className="text-3xl font-black mb-4 text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 tracking-widest uppercase drop-shadow-lg">
           Challenges
        </h2>
        <p className="text-gray-300 mb-6 bg-gray-800 px-6 py-2 rounded-xl text-center shadow-md font-medium text-sm border border-gray-700">
           Your Balance: <strong className="text-amber-400 ml-1">{currentUser?.coins} 🪙</strong>
        </p>

        <div className="w-[85%] max-w-[400px] bg-gray-800/80 p-4 rounded-2xl shadow-2xl border border-gray-700 h-[280px] overflow-y-auto mb-6 scrollbar-hide">
            {loading ? (
                <div className="flex justify-center mt-20">
                   <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            ) : tournaments.length === 0 ? (
                <div className="text-center text-gray-400 mt-20 italic font-medium">No open challenges.<br/>Create one!</div>
            ) : (
                tournaments.map((t) => (
                    <div key={t.id} className="bg-gray-900 mb-3 p-4 rounded-xl flex justify-between items-center shadow-lg border border-gray-700 relative overflow-hidden group">
                        
                        {/* Glow indicator if yours */}
                        {t.player1 === currentUser?.username && (
                           <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
                        )}

                        <div className="pl-2">
                            <div className="font-black text-gray-200 uppercase tracking-wider text-xs">{t.player1}'s Score:</div>
                            <div className="text-3xl text-white font-black drop-shadow-md">{t.score1}</div>
                            <div className="text-[10px] text-red-400 font-bold uppercase tracking-widest mt-1">
                               Ends in {Math.floor(t.expires_in_seconds / 60)}m {t.expires_in_seconds % 60}s
                            </div>
                        </div>
                        <button 
                            onClick={() => onJoinChallenge(t.id)}
                            disabled={t.player1 === currentUser?.username || currentUser?.coins < 100}
                            className="bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 disabled:border-transparent text-white font-black py-3 px-4 rounded-xl text-xs uppercase shadow-lg border-b-4 border-green-800 hover:translate-y-1 hover:border-b-0 transition-all flex flex-col items-center"
                        >
                            {t.player1 === currentUser?.username ? (
                                <span>Yours</span>
                            ) : (
                                <><span>Accept</span> <span className="text-[9px] opacity-80 mt-0.5">-100🪙</span></>
                            )}
                        </button>
                    </div>
                ))
            )}
        </div>

        <div className="flex gap-4 w-[85%] max-w-[400px]">
            <button 
               onClick={onBack}
               className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold rounded-xl shadow-lg border border-gray-600 transition-all uppercase tracking-widest text-xs"
            >
               Menu
            </button>
            <button 
               onClick={onCreateChallenge}
               disabled={currentUser?.coins < 100}
               className="flex-[2] py-3 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 disabled:opacity-50 text-amber-950 font-black rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.4)] transition-all uppercase tracking-widest text-xs flex justify-center gap-2 items-center"
            >
               <span>Create Challenge</span> <span className="bg-orange-900/20 px-1.5 py-0.5 rounded text-[10px]">-100 🪙</span>
            </button>
        </div>
    </div>
  );
};
export default TournamentList;
