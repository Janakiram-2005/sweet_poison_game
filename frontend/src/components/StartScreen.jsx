import React from 'react';

const StartScreen = ({ currentUser, onStart, onPlayTournament, onLeaderboard, onSignOut }) => {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 backdrop-blur-md z-20">
      
      {currentUser && (
        <>
          <div className="absolute top-4 left-4 bg-gray-800/80 backdrop-blur-md px-5 py-2 rounded-xl border border-gray-700 shadow-lg">
             <div className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">{currentUser.username}</div>
             <div className="text-amber-500 font-black text-xl flex items-center gap-1.5">
               <span>{currentUser.coins}</span> <span className="text-base leading-none">🪙</span>
             </div>
          </div>
          
          <button 
             onClick={onSignOut}
             className="absolute top-4 right-4 bg-red-600/80 hover:bg-red-500 backdrop-blur-md px-4 py-2 text-xs font-bold text-white rounded-xl border border-red-700 shadow-md uppercase tracking-wider transition-all transform hover:-translate-y-0.5"
          >
             Sign Out
          </button>
        </>
      )}

      <div className="bg-gray-800/80 p-8 rounded-2xl shadow-2xl border border-gray-700 flex flex-col items-center text-center max-w-[85%] mt-12 w-[350px]">
        <h2 className="text-3xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-br from-green-400 to-blue-500 animate-pulse uppercase tracking-widest">
          Ready to Jump?
        </h2>
        <p className="text-gray-400 mb-8 text-sm">
          Watch out for red ghosts. Grab orbs for powers!
        </p>
        
        <button 
          onClick={onStart}
          className="w-full mb-4 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.5)] transform hover:-translate-y-1 transition-all duration-200 text-lg tracking-wide font-black uppercase"
        >
          ► Normal Game
        </button>

        <button 
          onClick={onPlayTournament}
          className="w-full mb-4 px-8 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-amber-950 font-bold rounded-xl shadow-[0_0_20px_rgba(245,158,11,0.4)] transform hover:-translate-y-1 transition-all duration-200 text-lg tracking-wide font-black uppercase flex justify-between items-center"
        >
          <span>🏆 Challenges</span> <span className="text-xs bg-amber-900/20 px-2 py-1 rounded-lg text-amber-950">LIVE</span>
        </button>
        
        <button 
          onClick={onLeaderboard}
          className="w-full px-6 py-3 bg-gray-700/50 hover:bg-gray-700 text-gray-300 font-semibold rounded-xl border border-gray-600 shadow-md transform hover:-translate-y-0.5 transition-all duration-200 uppercase tracking-wider text-sm mt-2"
        >
          📈 High Scores
        </button>
      </div>
    </div>
  );
};

export default StartScreen;
