
import React, { useEffect, useRef } from 'react';
import { useGame, Zombie as ZombieType } from '../context/GameContext';

interface ZombieProps {
  zombie: ZombieType;
}

const Zombie: React.FC<ZombieProps> = ({ zombie }) => {
  const { gameState, dispatch } = useGame();
  const { player } = gameState;
  const zombieRef = useRef<HTMLDivElement>(null);
  const lastAttackTimeRef = useRef<number>(zombie.lastAttack);

  // Get zombie color based on type
  const getZombieColor = () => {
    switch (zombie.type) {
      case 'basic':
        return 'bg-game-zombie';
      case 'runner':
        return 'bg-game-zombieRunner';
      case 'tank':
        return 'bg-game-zombieTank';
      default:
        return 'bg-game-zombie';
    }
  };

  // Move zombie towards player
  useEffect(() => {
    if (gameState.paused || gameState.gameOver) return;

    const moveZombie = () => {
      // Calculate angle between zombie and player
      const zombieCenterX = zombie.x + zombie.width / 2;
      const zombieCenterY = zombie.y + zombie.height / 2;
      const playerCenterX = player.x + player.width / 2;
      const playerCenterY = player.y + player.height / 2;

      const dx = playerCenterX - zombieCenterX;
      const dy = playerCenterY - zombieCenterY;
      const angle = Math.atan2(dy, dx);

      // Update zombie direction
      dispatch({
        type: 'UPDATE_ZOMBIE',
        payload: {
          id: zombie.id,
          direction: angle,
        },
      });

      // Move zombie
      const speed = zombie.speed / 60; // Adjust for 60 fps
      const newX = zombie.x + Math.cos(angle) * speed;
      const newY = zombie.y + Math.sin(angle) * speed;

      // Check for collisions with obstacles
      const hasCollision = gameState.obstacles.some(obstacle => {
        return (
          newX < obstacle.x + obstacle.width &&
          newX + zombie.width > obstacle.x &&
          newY < obstacle.y + obstacle.height &&
          newY + zombie.height > obstacle.y
        );
      });

      if (!hasCollision) {
        dispatch({
          type: 'UPDATE_ZOMBIE',
          payload: {
            id: zombie.id,
            x: newX,
            y: newY,
          },
        });
      }

      // Check for collision with player
      const zombieRect = {
        left: zombie.x,
        right: zombie.x + zombie.width,
        top: zombie.y,
        bottom: zombie.y + zombie.height,
      };

      const playerRect = {
        left: player.x,
        right: player.x + player.width,
        top: player.y,
        bottom: player.y + player.height,
      };

      const collision =
        zombieRect.left < playerRect.right &&
        zombieRect.right > playerRect.left &&
        zombieRect.top < playerRect.bottom &&
        zombieRect.bottom > playerRect.top;

      // Attack player if in collision and not invulnerable
      if (collision && !player.invulnerable) {
        const now = Date.now();
        if (now - lastAttackTimeRef.current >= zombie.attackCooldown) {
          dispatch({
            type: 'DAMAGE_PLAYER',
            payload: { damage: zombie.damage },
          });
          
          lastAttackTimeRef.current = now;
          dispatch({
            type: 'UPDATE_ZOMBIE',
            payload: {
              id: zombie.id,
              lastAttack: now,
            },
          });
        }
      }
    };

    const interval = setInterval(moveZombie, 1000 / 60); // 60 FPS
    return () => clearInterval(interval);
  }, [zombie, player, gameState.obstacles, gameState.paused, gameState.gameOver, dispatch]);

  // Health bar
  const healthPercent = (zombie.health / zombie.maxHealth) * 100;

  return (
    <div
      ref={zombieRef}
      className={`zombie ${getZombieColor()}`}
      style={{
        width: `${zombie.width}px`,
        height: `${zombie.height}px`,
        transform: `translate(${zombie.x}px, ${zombie.y}px) rotate(${zombie.direction}rad)`,
        borderRadius: '50%',
        zIndex: 5,
      }}
    >
      {/* Health bar */}
      <div
        className="absolute -top-5 left-0 w-full h-1 bg-gray-800 rounded"
        style={{ opacity: 0.8 }}
      >
        <div
          className="h-full bg-game-health rounded"
          style={{ width: `${healthPercent}%` }}
        />
      </div>
      
      {/* Zombie face */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-full h-full">
          {/* Eyes */}
          <div className="absolute top-1/3 left-1/4 w-2 h-2 bg-black rounded-full" />
          <div className="absolute top-1/3 right-1/4 w-2 h-2 bg-black rounded-full" />
          
          {/* Mouth */}
          <div 
            className="absolute bottom-1/3 left-1/2 transform -translate-x-1/2 w-8 h-2 bg-black rounded"
            style={{ maxWidth: '60%' }}
          />
        </div>
      </div>
    </div>
  );
};

export default Zombie;
