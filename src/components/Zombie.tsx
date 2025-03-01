
import React, { useEffect, useState } from 'react';
import { useGame, Zombie as ZombieType } from '../context/GameContext';

interface ZombieProps {
  zombie: ZombieType;
}

const Zombie: React.FC<ZombieProps> = ({ zombie }) => {
  const { gameState, dispatch } = useGame();
  const [lastMoveTime, setLastMoveTime] = useState(Date.now());
  const moveInterval = 1000 / 60; // 60 FPS

  // Zombie movement logic
  useEffect(() => {
    if (gameState.paused || gameState.gameOver) return;

    const zombieMovement = setInterval(() => {
      const now = Date.now();
      const deltaTime = now - lastMoveTime;

      if (deltaTime < moveInterval) return;
      setLastMoveTime(now);

      // Calculate direction to player (center of player)
      const playerCenterX = gameState.player.x + gameState.player.width / 2;
      const playerCenterY = gameState.player.y + gameState.player.height / 2;
      const zombieCenterX = zombie.x + zombie.width / 2;
      const zombieCenterY = zombie.y + zombie.height / 2;

      const dx = playerCenterX - zombieCenterX;
      const dy = playerCenterY - zombieCenterY;
      
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance <= (zombie.width + gameState.player.width) / 2) {
        // Zombie is touching player, attack if cooldown is over
        const now = Date.now();
        if (now - zombie.lastAttack >= zombie.attackCooldown && !gameState.player.invulnerable) {
          // Attack player
          dispatch({ type: 'DAMAGE_PLAYER', payload: { damage: zombie.damage } });
          
          // Set last attack time
          dispatch({
            type: 'UPDATE_ZOMBIE',
            payload: {
              id: zombie.id,
              lastAttack: now,
            },
          });
        }
        return;
      }
      
      // Check for obstacles and adjust path
      let newDirection = Math.atan2(dy, dx);
      let canMove = true;
      
      // Simple obstacle avoidance
      const moveDistance = (zombie.speed * deltaTime) / 1000;
      const newX = zombieCenterX + Math.cos(newDirection) * moveDistance;
      const newY = zombieCenterY + Math.sin(newDirection) * moveDistance;
      
      // Check for collision with obstacles
      for (const obstacle of gameState.obstacles) {
        if (
          newX >= obstacle.x - zombie.width / 2 &&
          newX <= obstacle.x + obstacle.width + zombie.width / 2 &&
          newY >= obstacle.y - zombie.height / 2 &&
          newY <= obstacle.y + obstacle.height + zombie.height / 2
        ) {
          canMove = false;
          
          // Try to find a way around the obstacle
          // Simple approach: adjust angle slightly
          newDirection += Math.PI / 4; // Rotate 45 degrees
          break;
        }
      }
      
      if (canMove) {
        // Move towards player
        const newZombieX = zombie.x + (Math.cos(newDirection) * zombie.speed * deltaTime) / 1000;
        const newZombieY = zombie.y + (Math.sin(newDirection) * zombie.speed * deltaTime) / 1000;
        
        // Update zombie position
        dispatch({
          type: 'UPDATE_ZOMBIE',
          payload: {
            id: zombie.id,
            x: newZombieX,
            y: newZombieY,
            direction: newDirection,
          },
        });
      }
    }, moveInterval);
    
    return () => clearInterval(zombieMovement);
  }, [zombie, gameState.player, gameState.obstacles, gameState.paused, gameState.gameOver, dispatch, lastMoveTime]);

  // Calculate zombie color based on type
  const zombieColor = (() => {
    switch (zombie.type) {
      case 'basic':
        return '#4ADE80'; // Green
      case 'runner':
        return '#FB923C'; // Orange
      case 'tank':
        return '#F43F5E'; // Red
      default:
        return '#4ADE80';
    }
  })();

  // Calculate health percentage
  const healthPercentage = (zombie.health / zombie.maxHealth) * 100;

  return (
    <div
      className="zombie absolute"
      style={{
        left: `${zombie.x}px`,
        top: `${zombie.y}px`,
        width: `${zombie.width}px`,
        height: `${zombie.height}px`,
        backgroundColor: zombieColor,
        transform: `rotate(${zombie.direction}rad)`,
        zIndex: 20, // Ensure zombies render above other elements
        borderRadius: '50%', // Make zombies circular
      }}
    >
      {/* Health bar */}
      <div
        className="zombie-health-bar absolute"
        style={{
          width: '100%',
          height: '3px',
          backgroundColor: '#27272A',
          top: '-5px',
          left: '0',
        }}
      >
        <div
          style={{
            width: `${healthPercentage}%`,
            height: '100%',
            backgroundColor: '#EF4444',
          }}
        />
      </div>
    </div>
  );
};

export default Zombie;
