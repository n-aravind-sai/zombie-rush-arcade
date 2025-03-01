
import React from 'react';
import { useGame, WeaponType } from '../context/GameContext';

const GameUI: React.FC = () => {
  const { gameState, dispatch } = useGame();
  const { player, score, wave, timer, paused, gameOver } = gameState;

  // Format time (milliseconds to mm:ss)
  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Calculate weapon icon color
  const getWeaponColor = (type: WeaponType) => {
    switch (type) {
      case 'pistol':
        return '#94A3B8';
      case 'shotgun':
        return '#F97316';
      case 'rifle':
        return '#8B5CF6';
      default:
        return '#FFFFFF';
    }
  };

  // Handle pause button click
  const handlePauseClick = () => {
    if (gameOver) return;
    
    if (paused) {
      dispatch({ type: 'RESUME_GAME' });
    } else {
      dispatch({ type: 'PAUSE_GAME' });
    }
  };

  // Handle restart button click
  const handleRestartClick = () => {
    dispatch({ type: 'RESET_GAME' });
    setTimeout(() => {
      dispatch({ type: 'START_GAME' });
    }, 0);
  };

  // Game over screen
  if (gameOver) {
    return (
      <div className="game-over-overlay">
        <div className="game-over-panel text-center">
          <h2 className="text-3xl font-bold mb-4 text-red-500">Game Over</h2>
          <p className="text-xl mb-4">Your Score: {score}</p>
          <p className="text-lg mb-2">High Score: {gameState.highScore}</p>
          <p className="text-lg mb-6">Waves Survived: {wave.number}</p>
          
          <button
            className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity w-full mb-4"
            onClick={handleRestartClick}
          >
            Play Again
          </button>
          
          <button
            className="bg-muted text-muted-foreground px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity w-full"
            onClick={() => window.location.reload()}
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // Pause screen
  if (paused) {
    return (
      <div className="game-pause-overlay">
        <div className="game-pause-panel text-center">
          <h2 className="text-3xl font-bold mb-6">Game Paused</h2>
          
          <button
            className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity w-full mb-4"
            onClick={() => dispatch({ type: 'RESUME_GAME' })}
          >
            Resume Game
          </button>
          
          <button
            className="bg-muted text-muted-foreground px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity w-full"
            onClick={() => window.location.reload()}
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  // Regular game UI
  return (
    <div className="fixed inset-0 pointer-events-none">
      {/* Top UI */}
      <div className="absolute top-4 left-0 right-0 flex justify-between items-center px-4">
        {/* Timer */}
        <div className="bg-card rounded-lg p-2 shadow-lg backdrop-blur-sm">
          <div className="game-timer text-xl font-bold">{formatTime(timer)}</div>
        </div>
        
        {/* Wave Counter */}
        <div className="bg-card rounded-lg p-2 shadow-lg backdrop-blur-sm">
          <div className="wave-counter text-xl">Wave {wave.number}</div>
        </div>
        
        {/* Score */}
        <div className="bg-card rounded-lg p-2 shadow-lg backdrop-blur-sm">
          <div className="score-counter text-xl">{score}</div>
        </div>
      </div>
      
      {/* Bottom UI */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-between items-end px-4">
        {/* Health Bar */}
        <div className="bg-card rounded-lg p-2 shadow-lg backdrop-blur-sm">
          <div className="text-sm mb-1">Health</div>
          <div className="w-48 h-2 bg-gray-800 rounded">
            <div
              className="health-bar"
              style={{ width: `${(player.health / player.maxHealth) * 100}%` }}
            />
          </div>
        </div>
        
        {/* Weapons */}
        <div className="bg-card rounded-lg p-2 shadow-lg backdrop-blur-sm">
          <div className="text-sm mb-1">Weapons</div>
          <div className="flex space-x-4">
            {player.weapons.map((weapon, index) => (
              <div
                key={weapon.type}
                className={`weapon-item px-3 py-1 rounded cursor-pointer pointer-events-auto ${
                  player.currentWeaponIndex === index
                    ? 'bg-muted border-2 border-primary'
                    : 'bg-card border border-border'
                }`}
                onClick={() => dispatch({ type: 'SWITCH_WEAPON', payload: { index } })}
                style={{ borderColor: player.currentWeaponIndex === index ? getWeaponColor(weapon.type) : undefined }}
              >
                <div className="text-xs font-medium mb-1" style={{ color: getWeaponColor(weapon.type) }}>
                  {weapon.type.charAt(0).toUpperCase() + weapon.type.slice(1)}
                </div>
                <div className="ammo-counter text-xs">
                  {weapon.ammo === Infinity ? '∞' : weapon.ammo}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Pause Button */}
        <div className="pointer-events-auto">
          <button
            className="bg-card hover:bg-muted rounded-lg p-2 shadow-lg transition-colors"
            onClick={handlePauseClick}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameUI;
