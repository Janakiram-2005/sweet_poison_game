import React from 'react';

const TournamentResult = ({ data, username, onMenu }) => {
  if (!data) return null;

  // The player seeing this screen is ALWAYS Player 2 in the new Challenge flow.
  const myScore = data.score2;
  const oppScore = data.score1;

  let outcome = 'DRAW';
  if (myScore > oppScore) outcome = 'WIN';
  if (myScore < oppScore) outcome = 'LOSS';

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/95 backdrop-blur-md z-30">
        <h2 className="text-4xl font-black mb-8 text-white tracking-widest uppercase drop-shadow-lg">
            Challenge Results
        </h2>
        
        <div className="w-[85%] max-w-[400px] bg-gray-800 p-8 rounded-3xl shadow-2xl border-4 border-gray-700 flex flex-col items-center relative overflow-hidden">
            
            {outcome === 'WIN' && (
                <div className="absolute inset-0 bg-green-500/10 pointer-events-none animate-pulse"></div>
            )}
            {outcome === 'LOSS' && (
                <div className="absolute inset-0 bg-red-500/10 pointer-events-none"></div>
            )}

            <div className={`text-6xl font-black mb-2 uppercase drop-shadow-lg ${
                outcome === 'WIN' ? 'text-green-500' : 
                outcome === 'LOSS' ? 'text-red-500' : 'text-gray-400'
            }`}>
                {outcome === 'WIN' ? 'VICTORY!' : outcome === 'LOSS' ? 'DEFEATED' : 'DRAW'}
            </div>

            {outcome === 'WIN' && <p className="text-green-400 font-bold mb-6 tracking-widest">+180 COINS</p>}
            {outcome === 'LOSS' && <p className="text-red-400 font-bold mb-6 tracking-widest">+0 COINS</p>}
            {outcome === 'DRAW' && <p className="text-gray-300 font-bold mb-6 tracking-widest">+90 COINS (Refund)</p>}

            <div className="w-full flex justify-between items-center bg-gray-900/50 p-4 rounded-xl mb-3 border border-gray-700">
                <span className="text-gray-400 font-bold text-sm uppercase">Their Score</span>
                <span className="text-2xl font-black text-white">{oppScore}</span>
            </div>

            <div className={`w-full flex justify-between items-center p-4 rounded-xl border ${
                outcome === 'WIN' ? 'bg-green-900/30 border-green-500/50' : 
                outcome === 'LOSS' ? 'bg-red-900/30 border-red-500/50' : 'bg-gray-700 border-gray-500'
            }`}>
                <span className="text-gray-100 font-bold text-sm uppercase">Your Score</span>
                <span className={`text-2xl font-black ${
                    outcome === 'WIN' ? 'text-green-400' : 'text-white'
                }`}>{myScore}</span>
            </div>

            <button 
                onClick={onMenu}
                className="mt-8 w-full py-4 bg-gray-200 hover:bg-white text-gray-900 font-black rounded-xl shadow-lg transition-all uppercase tracking-widest text-sm"
            >
                Return to Menu
            </button>
        </div>
    </div>
  );
};

export default TournamentResult;
