
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const Index = () => {
  const navigate = useNavigate();
  const [animate, setAnimate] = useState(false);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    // Set initial animation state
    setTimeout(() => {
      setAnimate(true);
    }, 100);

    // Load high score from localStorage
    const savedHighScore = localStorage.getItem('zombieRushHighScore');
    if (savedHighScore) {
      setHighScore(parseInt(savedHighScore, 10));
    }
  }, []);

  const handleStartGame = () => {
    setAnimate(false);
    setTimeout(() => {
      navigate('/game');
    }, 500);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-game-bg overflow-hidden p-4">
      {/* Floating zombies in background */}
      <div className="absolute inset-0 overflow-hidden opacity-10 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-game-zombie animate-bounce-light"
            style={{
              width: `${Math.random() * 30 + 20}px`,
              height: `${Math.random() * 30 + 20}px`,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${Math.random() * 3 + 2}s`,
              opacity: Math.random() * 0.5 + 0.5,
            }}
          />
        ))}
      </div>

      {/* Game title and menu */}
      <div className="menu-container z-10">
        <div 
          className={`menu-panel text-center ${
            animate 
              ? 'opacity-100 transform-none' 
              : 'opacity-0 transform rotate-x-90'
          }`}
          style={{ 
            transition: 'opacity 0.5s ease, transform 0.5s ease',
            boxShadow: '0 10px 50px rgba(0, 0, 0, 0.3)'
          }}
        >
          <h1 className="menu-title mb-2 tracking-tight">
            <span className="block text-6xl font-bold text-game-health">ZOMBIE RUSH</span>
            <span className="block text-3xl mt-1 text-primary/80">SURVIVAL</span>
          </h1>
          
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">
            Survive waves of zombies in this fast-paced top-down shooter. Can you last the full 5 minutes?
          </p>
          
          {highScore > 0 && (
            <div className="mb-6 py-2 px-4 rounded-md bg-card/50 inline-block">
              <span className="text-muted-foreground">High Score:</span>{' '}
              <span className="text-game-score font-bold">{highScore}</span>
            </div>
          )}
          
          <div className="flex flex-col gap-4 max-w-xs mx-auto">
            <Button 
              className="menu-button bg-primary hover:bg-primary/90 text-primary-foreground text-lg py-6"
              onClick={handleStartGame}
            >
              Start Game
            </Button>
            
            <div className="grid grid-cols-2 gap-4">
              <Button 
                className="menu-button bg-muted hover:bg-muted/90 text-muted-foreground"
                onClick={() => window.open('https://github.com/your-repo', '_blank')}
                variant="outline"
              >
                How to Play
              </Button>
              
              <Button 
                className="menu-button bg-muted hover:bg-muted/90 text-muted-foreground"
                onClick={() => alert('Credits: Created with the help of Lovable AI')}
                variant="outline"
              >
                Credits
              </Button>
            </div>
          </div>
          
          <div className="mt-8 text-xs text-muted-foreground">
            Use WASD to move and mouse to aim. Click to shoot. Press 1-3 to switch weapons.
          </div>
        </div>
      </div>
      
      {/* Version number */}
      <div className="absolute bottom-4 right-4 text-xs text-muted-foreground/50">
        v1.0.0
      </div>
    </div>
  );
};

export default Index;
