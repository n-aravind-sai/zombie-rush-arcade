
import React, { useEffect, useRef } from 'react';
import { useGame, Weapon as WeaponType, Bullet } from '../context/GameContext';
import { nanoid } from 'nanoid';

interface WeaponProps {
  weaponIndex: number;
  isActive: boolean;
}

const Weapon: React.FC<WeaponProps> = ({ weaponIndex, isActive }) => {
  const { gameState, dispatch, mousePosition } = useGame();
  const { player } = gameState;
  const weapon = player.weapons[weaponIndex];
  const firingRef = useRef<boolean>(false);
  const lastFiredRef = useRef<number>(weapon.lastFired);

  // Handle weapon switching with keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.paused || gameState.gameOver) return;
      
      // Switch weapons with number keys 1-3
      if (e.key >= '1' && e.key <= '3') {
        const index = parseInt(e.key) - 1;
        if (index < player.weapons.length) {
          dispatch({ type: 'SWITCH_WEAPON', payload: { index } });
        }
      }
      
      // Switch weapons with mouse wheel (handled separately)
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameState.paused, gameState.gameOver, player.weapons.length, dispatch]);

  // Handle weapon firing
  useEffect(() => {
    if (!isActive || gameState.paused || gameState.gameOver) return;

    const handleMouseDown = () => {
      firingRef.current = true;
    };

    const handleMouseUp = () => {
      firingRef.current = false;
    };

    const fireWeapon = () => {
      if (!firingRef.current) return;

      const now = Date.now();
      const currentWeapon = player.weapons[player.currentWeaponIndex];
      
      if (
        now - lastFiredRef.current >= currentWeapon.fireRate &&
        (currentWeapon.ammo > 0 || currentWeapon.ammo === Infinity)
      ) {
        // Fire weapon
        dispatch({ type: 'FIRE_WEAPON' });
        lastFiredRef.current = now;

        // Calculate bullet direction
        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;
        
        // Base direction toward mouse
        const baseAngle = Math.atan2(
          mousePosition.y - playerCenterY,
          mousePosition.x - playerCenterX
        );

        // Create bullets
        for (let i = 0; i < currentWeapon.projectileCount; i++) {
          // Apply spread
          let spreadAngle = 0;
          if (currentWeapon.projectileCount > 1) {
            const spreadRange = (currentWeapon.spread * Math.PI) / 180; // Convert to radians
            spreadAngle = ((i / (currentWeapon.projectileCount - 1)) * spreadRange) - (spreadRange / 2);
          } else if (currentWeapon.spread > 0) {
            // Random spread for single bullet weapons
            spreadAngle = (Math.random() * currentWeapon.spread - currentWeapon.spread / 2) * (Math.PI / 180);
          }
          
          const bulletAngle = baseAngle + spreadAngle;
          
          const bullet: Bullet = {
            id: nanoid(),
            x: playerCenterX + Math.cos(bulletAngle) * 20, // Start slightly away from player
            y: playerCenterY + Math.sin(bulletAngle) * 20,
            speed: currentWeapon.projectileSpeed,
            direction: bulletAngle,
            damage: currentWeapon.damage,
            range: currentWeapon.range,
            distance: 0,
            weaponType: currentWeapon.type,
          };
          
          dispatch({ type: 'ADD_BULLET', payload: bullet });
        }
      }
    };

    // Set up interval for continuous firing
    const interval = setInterval(fireWeapon, 10);
    
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isActive, gameState.paused, gameState.gameOver, player, mousePosition, dispatch]);
  
  if (!isActive) return null;

  return null; // The visual representation of the weapon is on the player
};

export default Weapon;
