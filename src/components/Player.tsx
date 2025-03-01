
import React, { useEffect, useRef } from 'react';
import { useGame, Player as PlayerType } from '../context/GameContext';

interface PlayerProps {
  player: PlayerType;
}

const Player: React.FC<PlayerProps> = ({ player }) => {
  const { dispatch, keysPressed, mousePosition } = useGame();
  const playerRef = useRef<HTMLDivElement>(null);
  const lastMovementRef = useRef({ dx: 0, dy: 0 });
  const invulnerableTimerRef = useRef<number | null>(null);

  // Handle player movement
  useEffect(() => {
    const movePlayer = () => {
      if (!playerRef.current) return;

      const speed = player.speed / 60; // Adjust for 60 fps
      let dx = 0;
      let dy = 0;

      if (keysPressed['w'] || keysPressed['ArrowUp']) {
        dy -= speed;
      }
      if (keysPressed['s'] || keysPressed['ArrowDown']) {
        dy += speed;
      }
      if (keysPressed['a'] || keysPressed['ArrowLeft']) {
        dx -= speed;
      }
      if (keysPressed['d'] || keysPressed['ArrowRight']) {
        dx += speed;
      }

      // Normalize diagonal movement
      if (dx !== 0 && dy !== 0) {
        const magnitude = Math.sqrt(dx * dx + dy * dy);
        dx = (dx / magnitude) * speed;
        dy = (dy / magnitude) * speed;
      }

      if (dx !== 0 || dy !== 0) {
        lastMovementRef.current = { dx, dy };
        dispatch({ type: 'MOVE_PLAYER', payload: { dx, dy } });
      }
    };

    const interval = setInterval(movePlayer, 1000 / 60); // 60 FPS
    return () => clearInterval(interval);
  }, [keysPressed, player.speed, dispatch]);

  // Handle player direction (facing mouse)
  useEffect(() => {
    if (!playerRef.current) return;

    const playerCenterX = player.x + player.width / 2;
    const playerCenterY = player.y + player.height / 2;
    
    // Calculate angle between player and mouse
    const angle = Math.atan2(
      mousePosition.y - playerCenterY,
      mousePosition.x - playerCenterX
    );

    dispatch({
      type: 'UPDATE_PLAYER',
      payload: { direction: angle },
    });
  }, [mousePosition, player.x, player.y, player.width, player.height, dispatch]);

  // Handle invulnerability timer
  useEffect(() => {
    if (player.invulnerable && invulnerableTimerRef.current === null) {
      invulnerableTimerRef.current = window.setTimeout(() => {
        dispatch({
          type: 'UPDATE_PLAYER',
          payload: { invulnerable: false },
        });
        invulnerableTimerRef.current = null;
      }, 500); // 500ms of invulnerability
    }

    return () => {
      if (invulnerableTimerRef.current !== null) {
        clearTimeout(invulnerableTimerRef.current);
      }
    };
  }, [player.invulnerable, dispatch]);

  // Render player
  return (
    <div
      ref={playerRef}
      className={`player ${player.invulnerable ? 'animate-pulse' : ''}`}
      style={{
        width: `${player.width}px`,
        height: `${player.height}px`,
        backgroundColor: player.invulnerable ? 'rgba(255, 255, 255, 0.7)' : 'white',
        borderRadius: '50%',
        transform: `translate(${player.x}px, ${player.y}px) rotate(${player.direction}rad)`,
        boxShadow: '0 0 10px rgba(255, 255, 255, 0.7)',
        zIndex: 10,
      }}
    >
      <div
        className="absolute top-0 left-0 w-full h-full flex items-center justify-center"
        style={{ transform: 'rotate(-90deg)' }}
      >
        <div
          className="absolute bg-white"
          style={{
            width: '20px',
            height: '8px',
            borderRadius: '4px',
            transform: 'translateX(15px)',
          }}
        />
      </div>
    </div>
  );
};

export default Player;
