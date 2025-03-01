
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameProvider, useGame } from '../context/GameContext';
import Player from '../components/Player';
import Zombie from '../components/Zombie';
import Weapon from '../components/Weapon';
import GameUI from '../components/GameUI';
import { nanoid } from 'nanoid';

const GameCanvas: React.FC = () => {
  const { gameState, dispatch, setKeysPressed, setMousePosition } = useGame();
  const navigate = useNavigate();
  const [bloodSplatters, setBloodSplatters] = useState<{ id: string; x: number; y: number; size: number }[]>([]);

  // Initialize game on mount
  useEffect(() => {
    const handleResize = () => {
      // Reset player position on resize
      dispatch({
        type: 'UPDATE_PLAYER',
        payload: {
          x: window.innerWidth / 2 - gameState.player.width / 2,
          y: window.innerHeight / 2 - gameState.player.height / 2,
        },
      });
    };

    // Set up keyboard events
    const handleKeyDown = (e: KeyboardEvent) => {
      setKeysPressed(prev => ({ ...prev, [e.key.toLowerCase()]: true }));
      
      // Prevent scrolling with arrow keys and WASD
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setKeysPressed(prev => ({ ...prev, [e.key.toLowerCase()]: false }));
    };

    // Set up mouse events
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };

    // Set up touch events for mobile
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        setMousePosition({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      }
    };

    // Set up obstacle positions with unique IDs
    const obstacles = [
      { id: nanoid(), x: 100, y: 100, width: 100, height: 100 },
      { id: nanoid(), x: window.innerWidth - 200, y: 100, width: 100, height: 100 },
      { id: nanoid(), x: 100, y: window.innerHeight - 200, width: 100, height: 100 },
      { id: nanoid(), x: window.innerWidth - 200, y: window.innerHeight - 200, width: 100, height: 100 },
      { id: nanoid(), x: window.innerWidth / 2 - 150, y: window.innerHeight / 2 - 200, width: 75, height: 150 },
      { id: nanoid(), x: window.innerWidth / 2 + 75, y: window.innerHeight / 2 - 200, width: 75, height: 150 },
      { id: nanoid(), x: window.innerWidth / 2 - 150, y: window.innerHeight / 2 + 50, width: 75, height: 150 },
      { id: nanoid(), x: window.innerWidth / 2 + 75, y: window.innerHeight / 2 + 50, width: 75, height: 150 },
    ];

    // Set up spawn points
    const spawnPoints = [
      { id: nanoid(), x: 0, y: 0, lastSpawned: 0 },
      { id: nanoid(), x: window.innerWidth, y: 0, lastSpawned: 0 },
      { id: nanoid(), x: 0, y: window.innerHeight, lastSpawned: 0 },
      { id: nanoid(), x: window.innerWidth, y: window.innerHeight, lastSpawned: 0 },
      { id: nanoid(), x: window.innerWidth / 2, y: 0, lastSpawned: 0 },
      { id: nanoid(), x: window.innerWidth / 2, y: window.innerHeight, lastSpawned: 0 },
      { id: nanoid(), x: 0, y: window.innerHeight / 2, lastSpawned: 0 },
      { id: nanoid(), x: window.innerWidth, y: window.innerHeight / 2, lastSpawned: 0 },
    ];

    // Setup game
    dispatch({
      type: 'RESET_GAME',
    });

    setTimeout(() => {
      // Add obstacles to the game
      obstacles.forEach(obstacle => {
        dispatch({
          type: 'ADD_OBSTACLE',
          payload: obstacle,
        });
      });

      // Add spawn points to the game
      spawnPoints.forEach(spawnPoint => {
        dispatch({
          type: 'ADD_SPAWN_POINT',
          payload: spawnPoint,
        });
      });

      // Start game
      dispatch({ type: 'START_GAME' });
      dispatch({ type: 'START_WAVE' });
    }, 100);

    // Add event listeners
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [dispatch, setKeysPressed, setMousePosition]);

  // Game loop
  useEffect(() => {
    if (gameState.paused || gameState.gameOver) return;

    const gameLoop = () => {
      // Update timer
      const now = Date.now();
      const delta = now - gameState.lastTick;
      
      dispatch({
        type: 'UPDATE_TIMER',
        payload: { delta },
      });

      // Update bullets
      gameState.bullets.forEach(bullet => {
        const dx = Math.cos(bullet.direction) * (bullet.speed / 60);
        const dy = Math.sin(bullet.direction) * (bullet.speed / 60);
        const newX = bullet.x + dx;
        const newY = bullet.y + dy;
        const newDistance = bullet.distance + Math.sqrt(dx * dx + dy * dy);

        // Check if bullet hit an obstacle
        const hitObstacle = gameState.obstacles.some(obstacle => (
          newX >= obstacle.x && 
          newX <= obstacle.x + obstacle.width && 
          newY >= obstacle.y && 
          newY <= obstacle.y + obstacle.height
        ));

        // Check if bullet is out of range or hit obstacle
        if (newDistance >= bullet.range || hitObstacle) {
          dispatch({
            type: 'REMOVE_BULLET',
            payload: { id: bullet.id },
          });
          return;
        }

        // Check if bullet hit a zombie
        let hitZombie = false;
        gameState.zombies.forEach(zombie => {
          const zombieCenterX = zombie.x + zombie.width / 2;
          const zombieCenterY = zombie.y + zombie.height / 2;
          const distance = Math.sqrt(
            Math.pow(newX - zombieCenterX, 2) + Math.pow(newY - zombieCenterY, 2)
          );

          if (distance <= zombie.width / 2) {
            hitZombie = true;
            
            // Damage zombie
            dispatch({
              type: 'DAMAGE_ZOMBIE',
              payload: { id: zombie.id, damage: bullet.damage },
            });

            // Create blood splatter
            setBloodSplatters(prev => [
              ...prev,
              {
                id: nanoid(),
                x: newX,
                y: newY,
                size: Math.random() * 10 + 5,
              },
            ]);

            // Check if zombie is dead
            if (zombie.health - bullet.damage <= 0) {
              // Award points based on zombie type
              let points = 0;
              switch (zombie.type) {
                case 'basic':
                  points = 10;
                  break;
                case 'runner':
                  points = 20;
                  break;
                case 'tank':
                  points = 50;
                  break;
              }
              
              dispatch({
                type: 'INCREMENT_SCORE',
                payload: { points },
              });
              
              // Remove zombie
              dispatch({
                type: 'REMOVE_ZOMBIE',
                payload: { id: zombie.id },
              });
              
              // Spawn ammo pickup with 20% chance
              if (Math.random() < 0.2) {
                const weaponTypes: ['shotgun', 'rifle'] = ['shotgun', 'rifle'];
                const randomWeaponType = weaponTypes[Math.floor(Math.random() * weaponTypes.length)];
                
                dispatch({
                  type: 'ADD_PICKUP',
                  payload: {
                    id: nanoid(),
                    type: 'ammo',
                    x: zombie.x + zombie.width / 2,
                    y: zombie.y + zombie.height / 2,
                    ammoType: randomWeaponType,
                    amount: randomWeaponType === 'shotgun' ? 4 : 10,
                  },
                });
              }
            }
          }
        });

        // Remove bullet if it hit a zombie (unless it's a rifle bullet which can penetrate)
        if (hitZombie && bullet.weaponType !== 'rifle') {
          dispatch({
            type: 'REMOVE_BULLET',
            payload: { id: bullet.id },
          });
          return;
        }

        // Update bullet position
        dispatch({
          type: 'UPDATE_BULLET',
          payload: {
            id: bullet.id,
            x: newX,
            y: newY,
            distance: newDistance,
          },
        });
      });

      // Update pickups - check if player collected
      gameState.pickups.forEach(pickup => {
        const pickupCenterX = pickup.x;
        const pickupCenterY = pickup.y;
        const playerCenterX = gameState.player.x + gameState.player.width / 2;
        const playerCenterY = gameState.player.y + gameState.player.height / 2;
        
        const distance = Math.sqrt(
          Math.pow(pickupCenterX - playerCenterX, 2) + Math.pow(pickupCenterY - playerCenterY, 2)
        );
        
        if (distance <= gameState.player.width) {
          // Collect pickup
          if (pickup.type === 'ammo') {
            dispatch({
              type: 'ADD_AMMO',
              payload: {
                weaponType: pickup.ammoType,
                amount: pickup.amount,
              },
            });
          }
          
          dispatch({
            type: 'REMOVE_PICKUP',
            payload: { id: pickup.id },
          });
        }
      });

      // Clean up old blood splatters (after 3 seconds)
      setBloodSplatters(prev => {
        if (prev.length > 100) {
          return prev.slice(prev.length - 100);
        }
        return prev;
      });

      // Spawn zombies
      if (gameState.wave.started && !gameState.wave.completed) {
        // Check if we should spawn a zombie
        const activeZombiesCount = gameState.zombies.length;
        const waveTotalZombies = 
          gameState.wave.zombieTypes.basic + 
          gameState.wave.zombieTypes.runner + 
          gameState.wave.zombieTypes.tank;
        
        console.log('Active zombies:', activeZombiesCount);
        console.log('Wave total zombies:', waveTotalZombies);
        console.log('Wave zombie types:', gameState.wave.zombieTypes);
        
        // Fixed zombie spawning conditions - ensure we have zombies to spawn and limit the active count
        if (waveTotalZombies > 0 && activeZombiesCount < 10) {
          // Pick a random spawn point
          const availableSpawnPoints = gameState.spawnPoints.filter(
            sp => now - sp.lastSpawned > 1000
          );
          
          if (availableSpawnPoints.length > 0) {
            const spawnPoint = availableSpawnPoints[Math.floor(Math.random() * availableSpawnPoints.length)];
            
            // Determine zombie type to spawn
            let zombieType: 'basic' | 'runner' | 'tank' = 'basic';
            const types = ['basic', 'runner', 'tank'];
            const weights = [
              gameState.wave.zombieTypes.basic,
              gameState.wave.zombieTypes.runner,
              gameState.wave.zombieTypes.tank,
            ];
            
            // Weighted random selection
            const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
            if (totalWeight > 0) {
              let random = Math.random() * totalWeight;
              
              for (let i = 0; i < types.length; i++) {
                if (random < weights[i] && weights[i] > 0) {
                  zombieType = types[i] as 'basic' | 'runner' | 'tank';
                  break;
                }
                random -= weights[i];
              }
              
              // Create zombie based on type
              let zombieConfig = {
                width: 30,
                height: 30,
                speed: 80,
                health: 20,
                maxHealth: 20,
                damage: 10,
                attackCooldown: 1000,
              };
              
              if (zombieType === 'runner') {
                zombieConfig = {
                  ...zombieConfig,
                  width: 25,
                  height: 25,
                  speed: 140,
                  health: 10,
                  maxHealth: 10,
                  damage: 5,
                  attackCooldown: 800,
                };
              } else if (zombieType === 'tank') {
                zombieConfig = {
                  ...zombieConfig,
                  width: 40,
                  height: 40,
                  speed: 50,
                  health: 60,
                  maxHealth: 60,
                  damage: 20,
                  attackCooldown: 1500,
                };
              }
              
              console.log('Spawning zombie:', zombieType, 'at', spawnPoint.x, spawnPoint.y);
              
              // Generate unique ID for each zombie
              const zombieId = `zombie-${nanoid()}`;
              
              // Spawn the zombie with corrected positioning
              dispatch({
                type: 'ADD_ZOMBIE',
                payload: {
                  id: zombieId,
                  type: zombieType,
                  x: spawnPoint.x - zombieConfig.width / 2, // Center at spawn point
                  y: spawnPoint.y - zombieConfig.height / 2,
                  ...zombieConfig,
                  direction: 0,
                  lastAttack: 0,
                },
              });
              
              // Update spawn point last spawned time
              dispatch({
                type: 'UPDATE_SPAWN_POINT',
                payload: {
                  id: spawnPoint.id,
                  lastSpawned: now,
                },
              });
              
              // Update wave zombie counts
              const updatedTypes = { ...gameState.wave.zombieTypes };
              updatedTypes[zombieType] -= 1;
              
              dispatch({
                type: 'UPDATE_WAVE',
                payload: {
                  zombieTypes: updatedTypes,
                },
              });
            }
          }
        }
        
        // Check if wave is complete
        const remainingZombies = 
          gameState.wave.zombieTypes.basic + 
          gameState.wave.zombieTypes.runner + 
          gameState.wave.zombieTypes.tank;
        
        if (remainingZombies === 0 && gameState.zombies.length === 0) {
          dispatch({ type: 'COMPLETE_WAVE' });
          
          // Start next wave after a delay
          setTimeout(() => {
            dispatch({ type: 'START_WAVE' });
          }, 3000);
        }
      }
    };
    
    const gameLoopInterval = setInterval(gameLoop, 1000 / 60); // 60 FPS
    
    return () => {
      clearInterval(gameLoopInterval);
    };
  }, [gameState, dispatch]);

  return (
    <div className="game-container relative w-screen h-screen overflow-hidden">
      {/* Arena */}
      <div className="arena">
        {/* Obstacles */}
        {gameState.obstacles.map(obstacle => (
          <div
            key={obstacle.id}
            className="obstacle"
            style={{
              width: `${obstacle.width}px`,
              height: `${obstacle.height}px`,
              left: `${obstacle.x}px`,
              top: `${obstacle.y}px`,
            }}
          />
        ))}

        {/* Blood splatters */}
        {bloodSplatters.map(splatter => (
          <div
            key={splatter.id}
            className="blood-splatter"
            style={{
              width: `${splatter.size}px`,
              height: `${splatter.size}px`,
              left: `${splatter.x - splatter.size / 2}px`,
              top: `${splatter.y - splatter.size / 2}px`,
            }}
          />
        ))}

        {/* Bullets */}
        {gameState.bullets.map(bullet => (
          <div
            key={bullet.id}
            className="bullet"
            style={{
              left: `${bullet.x}px`,
              top: `${bullet.y}px`,
              backgroundColor: bullet.weaponType === 'pistol' 
                ? '#94A3B8' 
                : bullet.weaponType === 'shotgun' 
                  ? '#F97316' 
                  : '#8B5CF6',
              boxShadow: `0 0 5px ${
                bullet.weaponType === 'pistol' 
                  ? '#94A3B8' 
                  : bullet.weaponType === 'shotgun' 
                    ? '#F97316' 
                    : '#8B5CF6'
              }`,
            }}
          />
        ))}

        {/* Pickups */}
        {gameState.pickups.map(pickup => (
          <div
            key={pickup.id}
            className="pickup"
            style={{
              width: '20px',
              height: '20px',
              left: `${pickup.x - 10}px`,
              top: `${pickup.y - 10}px`,
              backgroundColor: pickup.ammoType === 'shotgun' ? '#F97316' : '#8B5CF6',
              boxShadow: `0 0 10px ${pickup.ammoType === 'shotgun' ? '#F97316' : '#8B5CF6'}`,
            }}
          />
        ))}

        {/* Zombies - Make sure this renders correctly */}
        {gameState.zombies.length > 0 && gameState.zombies.map(zombie => (
          <Zombie key={zombie.id} zombie={zombie} />
        ))}

        {/* Player */}
        <Player player={gameState.player} />

        {/* Weapons */}
        {gameState.player.weapons.map((_, index) => (
          <Weapon
            key={`weapon-${index}`}
            weaponIndex={index}
            isActive={index === gameState.player.currentWeaponIndex}
          />
        ))}
      </div>

      {/* Game UI */}
      <GameUI />
    </div>
  );
};

const Game: React.FC = () => {
  return (
    <GameProvider>
      <GameCanvas />
    </GameProvider>
  );
};

export default Game;
