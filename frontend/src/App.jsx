import React, { useState, useEffect, useRef } from 'react';
import StartScreen from './components/StartScreen';
import GameOverScreen from './components/GameOverScreen';
import Leaderboard from './components/Leaderboard';
import LoginScreen from './components/LoginScreen';
import TournamentList from './components/TournamentList';
import TournamentResult from './components/TournamentResult';
import { GameEngine } from './game/GameEngine';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './game/constants';
import './App.css';

function App() {
  const [gameState, setGameState] = useState('login'); // login, menu, playing, gameover, leaderboard, tournament_list, tournament_result
  const [currentUser, setCurrentUser] = useState(null); // {username, coins}
  const [activeTournament, setActiveTournament] = useState(null); // tournamentId
  const [tournamentResultData, setTournamentResultData] = useState(null); // To store the end summary if p2
  const [score, setScore] = useState(0);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [activePowerUp, setActivePowerUp] = useState(null);

  const canvasRef = useRef(null);
  const gameEngineRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const userParam = params.get('user');
    if (userParam) {
      fetch(`/api/user/${userParam}`)
        .then(res => res.json())
        .then(data => {
          if(data.username) {
            setCurrentUser({ username: data.username, coins: data.coins });
            setGameState('menu');
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        })
        .catch(err => console.error(err));
    }
  }, []);

  useEffect(() => {
    if (gameState === 'playing' && canvasRef.current && !gameEngineRef.current) {
      gameEngineRef.current = new GameEngine(
        canvasRef.current,
        () => setGameState('gameover'),
        setScore,
        setTimeElapsed,
        setActivePowerUp
      );
      gameEngineRef.current.start();
    }

    if (gameState !== 'playing' && gameEngineRef.current) {
      gameEngineRef.current.stop();
      gameEngineRef.current = null;
    }

    return () => {
      if (gameEngineRef.current) {
         gameEngineRef.current.stop();
      }
    };
  }, [gameState]);

  const togglePause = () => {
    if (!gameEngineRef.current) return;
    
    if (isPaused) {
      gameEngineRef.current.resume();
      setIsPaused(false);
    } else {
      gameEngineRef.current.pause();
      setIsPaused(true);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-screen w-full bg-slate-900 flex flex-col items-center justify-center font-sans tracking-wide">
      {(gameState === 'menu' || gameState === 'login') && (
        <h1 className="text-5xl font-black mb-6 text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-yellow-400 tracking-wider">
          SWEET POISON
        </h1>
      )}
      
      <div 
        className="relative bg-[#b74c3a] shadow-2xl ring-4 sm:ring-8 ring-amber-900 rounded-lg overflow-hidden flex-shrink-0 w-full max-w-[400px] sm:w-[400px]"
        style={{ aspectRatio: '400/600', maxHeight: '100dvh' }}
      >
        {/* Game Canvas Container */}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block w-full h-full"
          style={{ display: gameState === 'playing' ? 'block' : 'none' }}
        />

        {/* UI Overlay (Only visible when playing) */}
        {gameState === 'playing' && (
          <div className="absolute inset-0 pointer-events-none z-10 p-4">
            
            {/* Top Score Number Layout */}
            <div className="w-full flex justify-center pt-2 relative">
               <div className="relative">
                 {/* Bouncy Cartoon Text Look */}
                 <span className="absolute -inset-1 text-7xl font-black text-white/90 drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] z-0 block translate-x-[-1px] translate-y-[2px]" 
                       style={{ WebkitTextStroke: '6px white'}}>
                   {score}
                 </span>
                 <span className="relative text-7xl font-black text-amber-500 drop-shadow-md z-10 block"
                       style={{ WebkitTextStroke: '2px #b45309'}}>
                   {score}
                 </span>
               </div>
            </div>

            {/* Active Powerup Banner */}
            {activePowerUp && activePowerUp.time > 0 && (
              <div className="absolute top-[135px] left-1/2 -translate-x-1/2 pointer-events-none mt-2">
                 <div className="bg-indigo-600/90 text-white font-black px-6 py-2 rounded-xl shadow-[0_0_15px_rgba(79,70,229,0.7)] border-2 border-indigo-300 flex items-center justify-center gap-2 animate-pulse">
                   <span className="text-xl">🌟</span> INVINCIBLE: {activePowerUp.time}s
                 </div>
              </div>
            )}

            {/* Timer Pill */}
            <div className="absolute top-[85px] left-1/2 -translate-x-1/2 pointer-events-auto">
               <div className="bg-slate-200 text-slate-900 font-bold px-5 py-2 rounded-full shadow-lg border-2 border-slate-300 flex items-center gap-2 text-xl tracking-widest min-w-[120px] justify-center">
                 <span className="text-xl">🕒</span> {formatTime(timeElapsed)}
               </div>
            </div>

            {/* Pause Button (Top Right) */}
            <button 
              onClick={togglePause}
              style={{pointerEvents: 'auto'}}
              className="absolute top-4 right-4 bg-yellow-400 border-b-4 border-yellow-600 hover:bg-yellow-300 hover:translate-y-1 hover:border-b-0 w-12 h-12 rounded-lg shadow-md flex items-center justify-center transition-all focus:outline-none z-20"
            >
              <div className="flex gap-1">
                 <div className="w-1.5 h-5 bg-yellow-800 rounded-sm"></div>
                 <div className="w-1.5 h-5 bg-yellow-800 rounded-sm"></div>
              </div>
            </button>

            {/* Left Decorator Arrow */}
            <div className="absolute top-28 left-0 opacity-80 pointer-events-auto bg-[#3a221f] text-white p-2 rounded-r-lg border border-white/20 shadow-md flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </div>

            {/* Pause Screen Overlay */}
            {isPaused && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto flex flex-col items-center justify-center z-50">
                 <h2 className="text-5xl font-black text-white mb-8 tracking-widest uppercase shadow-black drop-shadow-lg">Paused</h2>
                 <button 
                   onClick={togglePause}
                   className="px-8 py-4 bg-yellow-400 text-yellow-900 border-b-4 border-yellow-600 font-black rounded-xl text-2xl hover:bg-yellow-300 hover:translate-y-1 hover:border-b-0 transition-all shadow-xl"
                 >
                   RESUME
                 </button>
                 <button 
                   onClick={() => setGameState('menu')}
                   className="mt-4 px-6 py-3 bg-red-500 text-white border-b-4 border-red-700 font-bold rounded-lg hover:bg-red-400 hover:translate-y-1 hover:border-b-0 transition-all shadow-lg uppercase"
                 >
                   Quit Game
                 </button>
              </div>
            )}
          </div>
        )}
        
        {/* State Screens go on top of everything when not playing */}
        {gameState === 'login' && (
          <LoginScreen onLogin={(username, coins) => {
            setCurrentUser({ username, coins });
            setGameState('menu');
          }} />
        )}
        
        {gameState === 'menu' && (
          <StartScreen 
            currentUser={currentUser}
            onStart={() => {
              setScore(0);
              setTimeElapsed(0);
              setIsPaused(false);
              setGameState('playing');
            }} 
            onPlayTournament={() => {
              setGameState('tournament_list');
            }}
            onLeaderboard={() => setGameState('leaderboard')} 
            onSignOut={() => {
               setCurrentUser(null);
               setGameState('login');
               window.history.replaceState({}, document.title, window.location.pathname);
            }}
          />
        )}

        {gameState === 'tournament_list' && (
          <TournamentList 
            currentUser={currentUser}
            onBack={() => setGameState('menu')}
            onCreateChallenge={async () => {
              try {
                const res = await fetch('/api/tournament/create', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ username: currentUser.username })
                });
                const data = await res.json();
                if (res.ok) {
                  setActiveTournament(data.tournament_id);
                  setCurrentUser(prev => ({ ...prev, coins: prev.coins - 100 }));
                  setScore(0);
                  setTimeElapsed(0);
                  setIsPaused(false);
                  setGameState('playing');
                } else {
                  alert(data.detail);
                }
              } catch (e) {
                console.error(e);
              }
            }}
            onJoinChallenge={async (id) => {
              try {
                const res = await fetch('/api/tournament/join', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ tournament_id: id, username: currentUser.username })
                });
                const data = await res.json();
                if (res.ok) {
                  setActiveTournament(id);
                  setCurrentUser(prev => ({ ...prev, coins: prev.coins - 100 }));
                  setScore(0);
                  setTimeElapsed(0);
                  setIsPaused(false);
                  setGameState('playing');
                } else {
                  alert(data.detail || 'Could not join challenge');
                }
              } catch (e) {
                console.error(e);
              }
            }}
          />
        )}
        
        {gameState === 'gameover' && (
          <GameOverScreen 
            score={score} 
            currentUser={currentUser}
            activeTournament={activeTournament}
            onTournamentEnd={(data) => {
               if (data.status === 'open') {
                  // User was P1 and posted the challenge
                  alert("Challenge Successfully Posted!");
                  setActiveTournament(null);
                  setGameState('menu');
               } else {
                  // User was P2 and got a result instantly
                  setTournamentResultData(data);
                  setGameState('tournament_result');
               }
            }}
            onRestart={() => {
              setScore(0);
              setTimeElapsed(0);
              setIsPaused(false);
              setGameState('playing');
            }} 
            onMenu={() => setGameState('menu')} 
          />
        )}

        {gameState === 'tournament_result' && (
          <TournamentResult 
            data={tournamentResultData}
            username={currentUser?.username}
            onMenu={async () => {
              try {
                 const res = await fetch(`/api/user/${currentUser?.username}`);
                 if (res.ok) {
                    const data = await res.json();
                    setCurrentUser({ username: data.username, coins: data.coins });
                 }
              } catch(e){}
              setActiveTournament(null);
              setTournamentResultData(null);
              setGameState('menu');
            }}
          />
        )}
        
        {gameState === 'leaderboard' && (
          <Leaderboard 
            onBack={() => setGameState('menu')} 
          />
        )}
      </div>
      
      {gameState === 'playing' ? (
        <p className="mt-6 text-slate-400 font-medium text-center px-4">Tap, Click, or Up Arrow/Space to jump • Dodge Ghosts</p>
      ) : (
        <p className="mt-4 text-slate-500 text-sm max-w-sm text-center">
           A game matching the "Sweet Poison" style.
        </p>
      )}
    </div>
  );
}

export default App;
