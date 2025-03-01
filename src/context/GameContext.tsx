import React, { createContext, useContext, useEffect, useReducer, useState } from 'react';

// Game types
export type WeaponType = 'pistol' | 'shotgun' | 'rifle';
export type ZombieType = 'basic' | 'runner' | 'tank';

export interface Weapon {
  type: WeaponType;
  damage: number;
  fireRate: number; // in milliseconds
  ammo: number;
  maxAmmo: number;
  projectileSpeed: number;
  spread: number; // in degrees
  projectileCount: number;
  range: number;
  canFire: boolean;
  lastFired: number;
  icon: string;
  color: string;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  health: number;
  maxHealth: number;
  direction: number; // in radians
  invulnerable: boolean;
  weapons: Weapon[];
  currentWeaponIndex: number;
}

export interface Zombie {
  id: string;
  type: ZombieType;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  health: number;
  maxHealth: number;
  damage: number;
  direction: number; // in radians
  lastAttack: number;
  attackCooldown: number;
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  speed: number;
  direction: number;
  damage: number;
  range: number;
  distance: number;
  weaponType: WeaponType;
}

export interface Pickup {
  id: string;
  type: 'ammo';
  x: number;
  y: number;
  ammoType: WeaponType;
  amount: number;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SpawnPoint {
  id: string;
  x: number;
  y: number;
  lastSpawned: number;
}

export interface Wave {
  number: number;
  zombieCount: number;
  zombieTypes: {
    basic: number;
    runner: number;
    tank: number;
  };
  duration: number; // in milliseconds
  started: boolean;
  completed: boolean;
}

export interface GameState {
  started: boolean;
  paused: boolean;
  gameOver: boolean;
  player: Player;
  zombies: Zombie[];
  bullets: Bullet[];
  pickups: Pickup[];
  obstacles: Obstacle[];
  spawnPoints: SpawnPoint[];
  score: number;
  highScore: number;
  wave: Wave;
  timer: number; // in milliseconds
  lastTick: number;
}

// Actions
type GameAction =
  | { type: 'START_GAME' }
  | { type: 'PAUSE_GAME' }
  | { type: 'RESUME_GAME' }
  | { type: 'END_GAME' }
  | { type: 'RESET_GAME' }
  | { type: 'UPDATE_PLAYER', payload: Partial<Player> }
  | { type: 'MOVE_PLAYER', payload: { dx: number; dy: number } }
  | { type: 'DAMAGE_PLAYER', payload: { damage: number } }
  | { type: 'HEAL_PLAYER', payload: { amount: number } }
  | { type: 'SWITCH_WEAPON', payload: { index: number } }
  | { type: 'FIRE_WEAPON' }
  | { type: 'ADD_AMMO', payload: { weaponType: WeaponType; amount: number } }
  | { type: 'ADD_ZOMBIE', payload: Zombie }
  | { type: 'UPDATE_ZOMBIE', payload: { id: string } & Partial<Zombie> }
  | { type: 'DAMAGE_ZOMBIE', payload: { id: string; damage: number } }
  | { type: 'REMOVE_ZOMBIE', payload: { id: string } }
  | { type: 'ADD_BULLET', payload: Bullet }
  | { type: 'UPDATE_BULLET', payload: { id: string } & Partial<Bullet> }
  | { type: 'REMOVE_BULLET', payload: { id: string } }
  | { type: 'ADD_PICKUP', payload: Pickup }
  | { type: 'REMOVE_PICKUP', payload: { id: string } }
  | { type: 'INCREMENT_SCORE', payload: { points: number } }
  | { type: 'UPDATE_WAVE', payload: Partial<Wave> }
  | { type: 'START_WAVE' }
  | { type: 'COMPLETE_WAVE' }
  | { type: 'UPDATE_TIMER', payload: { delta: number } }
  | { type: 'ADD_OBSTACLE', payload: Obstacle }
  | { type: 'ADD_SPAWN_POINT', payload: SpawnPoint }
  | { type: 'UPDATE_SPAWN_POINT', payload: { id: string } & Partial<SpawnPoint> };

// Initial state
const initialWeapons: Weapon[] = [
  {
    type: 'pistol',
    damage: 10,
    fireRate: 400,
    ammo: Infinity,
    maxAmmo: Infinity,
    projectileSpeed: 800,
    spread: 5,
    projectileCount: 1,
    range: 500,
    canFire: true,
    lastFired: 0,
    icon: '🔫',
    color: '#94A3B8',
  },
  {
    type: 'shotgun',
    damage: 8,
    fireRate: 800,
    ammo: 12,
    maxAmmo: 24,
    projectileSpeed: 600,
    spread: 25,
    projectileCount: 5,
    range: 300,
    canFire: true,
    lastFired: 0,
    icon: '🔫',
    color: '#F97316',
  },
  {
    type: 'rifle',
    damage: 15,
    fireRate: 150,
    ammo: 30,
    maxAmmo: 90,
    projectileSpeed: 1000,
    spread: 3,
    projectileCount: 1,
    range: 800,
    canFire: true,
    lastFired: 0,
    icon: '🔫',
    color: '#8B5CF6',
  },
];

const initialGameState: GameState = {
  started: false,
  paused: false,
  gameOver: false,
  player: {
    x: 0,
    y: 0,
    width: 30,
    height: 30,
    speed: 200,
    health: 100,
    maxHealth: 100,
    direction: 0,
    invulnerable: false,
    weapons: initialWeapons,
    currentWeaponIndex: 0,
  },
  zombies: [],
  bullets: [],
  pickups: [],
  obstacles: [],
  spawnPoints: [],
  score: 0,
  highScore: 0,
  wave: {
    number: 1,
    zombieCount: 5,
    zombieTypes: {
      basic: 5,
      runner: 0,
      tank: 0,
    },
    duration: 30000, // 30 seconds
    started: false,
    completed: false,
  },
  timer: 300000, // 5 minutes in milliseconds
  lastTick: 0,
};

// Game reducer
const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'START_GAME':
      return {
        ...state,
        started: true,
        paused: false,
        gameOver: false,
        lastTick: Date.now(),
      };
    case 'PAUSE_GAME':
      return {
        ...state,
        paused: true,
      };
    case 'RESUME_GAME':
      return {
        ...state,
        paused: false,
        lastTick: Date.now(),
      };
    case 'END_GAME':
      return {
        ...state,
        gameOver: true,
        paused: false,
        highScore: Math.max(state.score, state.highScore),
      };
    case 'RESET_GAME':
      return {
        ...initialGameState,
        highScore: state.highScore,
        player: {
          ...initialGameState.player,
          x: window.innerWidth / 2 - initialGameState.player.width / 2,
          y: window.innerHeight / 2 - initialGameState.player.height / 2,
        },
        obstacles: state.obstacles,
        spawnPoints: state.spawnPoints,
      };
    case 'UPDATE_PLAYER':
      return {
        ...state,
        player: {
          ...state.player,
          ...action.payload,
        },
      };
    case 'MOVE_PLAYER': {
      const { dx, dy } = action.payload;
      const newX = state.player.x + dx;
      const newY = state.player.y + dy;
      
      // Boundary checks
      const minX = 0;
      const minY = 0;
      const maxX = window.innerWidth - state.player.width;
      const maxY = window.innerHeight - state.player.height;

      // Collision detection with obstacles
      const hasCollision = state.obstacles.some(obstacle => {
        return (
          newX < obstacle.x + obstacle.width &&
          newX + state.player.width > obstacle.x &&
          newY < obstacle.y + obstacle.height &&
          newY + state.player.height > obstacle.y
        );
      });

      if (hasCollision) {
        return state;
      }

      return {
        ...state,
        player: {
          ...state.player,
          x: Math.max(minX, Math.min(maxX, newX)),
          y: Math.max(minY, Math.min(maxY, newY)),
        },
      };
    }
    case 'DAMAGE_PLAYER': {
      const { damage } = action.payload;
      const newHealth = Math.max(0, state.player.health - damage);
      
      if (newHealth === 0 && !state.gameOver) {
        return {
          ...state,
          player: {
            ...state.player,
            health: newHealth,
          },
          gameOver: true,
          highScore: Math.max(state.score, state.highScore),
        };
      }
      
      return {
        ...state,
        player: {
          ...state.player,
          health: newHealth,
          invulnerable: true,
        },
      };
    }
    case 'HEAL_PLAYER': {
      const { amount } = action.payload;
      return {
        ...state,
        player: {
          ...state.player,
          health: Math.min(state.player.maxHealth, state.player.health + amount),
        },
      };
    }
    case 'SWITCH_WEAPON': {
      const { index } = action.payload;
      if (index >= 0 && index < state.player.weapons.length) {
        return {
          ...state,
          player: {
            ...state.player,
            currentWeaponIndex: index,
          },
        };
      }
      return state;
    }
    case 'FIRE_WEAPON': {
      const currentWeapon = state.player.weapons[state.player.currentWeaponIndex];
      
      // Check if weapon can fire and has ammo
      if (!currentWeapon.canFire || (currentWeapon.ammo === 0 && currentWeapon.ammo !== Infinity)) {
        return state;
      }
      
      const now = Date.now();
      const timeSinceLastFire = now - currentWeapon.lastFired;
      
      if (timeSinceLastFire < currentWeapon.fireRate) {
        return state;
      }
      
      // Update weapon state
      const updatedWeapons = [...state.player.weapons];
      updatedWeapons[state.player.currentWeaponIndex] = {
        ...currentWeapon,
        lastFired: now,
        ammo: currentWeapon.ammo === Infinity ? Infinity : currentWeapon.ammo - 1,
      };
      
      return {
        ...state,
        player: {
          ...state.player,
          weapons: updatedWeapons,
        },
      };
    }
    case 'ADD_AMMO': {
      const { weaponType, amount } = action.payload;
      const updatedWeapons = state.player.weapons.map(weapon => {
        if (weapon.type === weaponType && weapon.ammo !== Infinity) {
          return {
            ...weapon,
            ammo: Math.min(weapon.maxAmmo, weapon.ammo + amount),
          };
        }
        return weapon;
      });
      
      return {
        ...state,
        player: {
          ...state.player,
          weapons: updatedWeapons,
        },
      };
    }
    case 'ADD_ZOMBIE':
      return {
        ...state,
        zombies: [...state.zombies, action.payload],
      };
    case 'UPDATE_ZOMBIE': {
      const { id } = action.payload;
      const updatedZombies = state.zombies.map(zombie => {
        if (zombie.id === id) {
          return {
            ...zombie,
            ...action.payload,
          };
        }
        return zombie;
      });
      
      return {
        ...state,
        zombies: updatedZombies,
      };
    }
    case 'DAMAGE_ZOMBIE': {
      const { id, damage } = action.payload;
      const updatedZombies = state.zombies.map(zombie => {
        if (zombie.id === id) {
          return {
            ...zombie,
            health: Math.max(0, zombie.health - damage),
          };
        }
        return zombie;
      });
      
      return {
        ...state,
        zombies: updatedZombies,
      };
    }
    case 'REMOVE_ZOMBIE':
      return {
        ...state,
        zombies: state.zombies.filter(zombie => zombie.id !== action.payload.id),
      };
    case 'ADD_BULLET':
      return {
        ...state,
        bullets: [...state.bullets, action.payload],
      };
    case 'UPDATE_BULLET': {
      const { id } = action.payload;
      const updatedBullets = state.bullets.map(bullet => {
        if (bullet.id === id) {
          return {
            ...bullet,
            ...action.payload,
          };
        }
        return bullet;
      });
      
      return {
        ...state,
        bullets: updatedBullets,
      };
    }
    case 'REMOVE_BULLET':
      return {
        ...state,
        bullets: state.bullets.filter(bullet => bullet.id !== action.payload.id),
      };
    case 'ADD_PICKUP':
      return {
        ...state,
        pickups: [...state.pickups, action.payload],
      };
    case 'REMOVE_PICKUP':
      return {
        ...state,
        pickups: state.pickups.filter(pickup => pickup.id !== action.payload.id),
      };
    case 'INCREMENT_SCORE':
      return {
        ...state,
        score: state.score + action.payload.points,
      };
    case 'UPDATE_WAVE':
      return {
        ...state,
        wave: {
          ...state.wave,
          ...action.payload,
        },
      };
    case 'START_WAVE':
      const waveNumber = state.wave.number;
      const basicCount = Math.floor(5 + waveNumber * 2);
      const runnerCount = Math.max(0, Math.floor(waveNumber - 2) * 2);
      const tankCount = Math.max(0, Math.floor((waveNumber - 4) / 2));
      
      console.log(`Starting wave ${waveNumber} with ${basicCount} basic, ${runnerCount} runner, ${tankCount} tank zombies`);
      
      return {
        ...state,
        wave: {
          ...state.wave,
          started: true,
          completed: false,
          zombieTypes: {
            basic: basicCount,
            runner: runnerCount,
            tank: tankCount,
          },
        },
      };
      
    case 'COMPLETE_WAVE': {
      const newWaveNumber = state.wave.number + 1;
      
      return {
        ...state,
        wave: {
          number: newWaveNumber,
          zombieCount: 0, // This will be set in START_WAVE
          zombieTypes: {
            basic: 0,
            runner: 0,
            tank: 0,
          },
          duration: 30000, // 30 seconds
          started: false,
          completed: true,
        },
      };
    }
    case 'UPDATE_TIMER': {
      const { delta } = action.payload;
      const newTimer = Math.max(0, state.timer - delta);
      
      if (newTimer === 0 && !state.gameOver) {
        return {
          ...state,
          timer: newTimer,
          gameOver: true,
          highScore: Math.max(state.score, state.highScore),
        };
      }
      
      return {
        ...state,
        timer: newTimer,
        lastTick: Date.now(),
      };
    }
    case 'ADD_OBSTACLE':
      return {
        ...state,
        obstacles: [...state.obstacles, action.payload],
      };
    case 'ADD_SPAWN_POINT':
      return {
        ...state,
        spawnPoints: [...state.spawnPoints, action.payload],
      };
    case 'UPDATE_SPAWN_POINT': {
      const { id } = action.payload;
      const updatedSpawnPoints = state.spawnPoints.map(spawnPoint => {
        if (spawnPoint.id === id) {
          return {
            ...spawnPoint,
            ...action.payload,
          };
        }
        return spawnPoint;
      });
      
      return {
        ...state,
        spawnPoints: updatedSpawnPoints,
      };
    }
    default:
      return state;
  }
};

// Context
interface GameContextType {
  gameState: GameState;
  dispatch: React.Dispatch<GameAction>;
  keysPressed: Record<string, boolean>;
  mousePosition: { x: number; y: number };
  setKeysPressed: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  setMousePosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [gameState, dispatch] = useReducer(gameReducer, {
    ...initialGameState,
    player: {
      ...initialGameState.player,
      x: window.innerWidth / 2 - initialGameState.player.width / 2,
      y: window.innerHeight / 2 - initialGameState.player.height / 2,
    },
  });
  const [keysPressed, setKeysPressed] = useState<Record<string, boolean>>({});
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Load high score from localStorage
  useEffect(() => {
    const savedHighScore = localStorage.getItem('zombieRushHighScore');
    if (savedHighScore) {
      const highScore = parseInt(savedHighScore, 10);
      dispatch({
        type: 'RESET_GAME',
      });
      
      // Set obstacles
      const obstacles: Obstacle[] = [
        { id: 'obstacle-1', x: 100, y: 100, width: 100, height: 100 },
        { id: 'obstacle-2', x: window.innerWidth - 200, y: 100, width: 100, height: 100 },
        { id: 'obstacle-3', x: 100, y: window.innerHeight - 200, width: 100, height: 100 },
        { id: 'obstacle-4', x: window.innerWidth - 200, y: window.innerHeight - 200, width: 100, height: 100 },
        { id: 'obstacle-5', x: window.innerWidth / 2 - 50, y: window.innerHeight / 2 - 150, width: 100, height: 50 },
        { id: 'obstacle-6', x: window.innerWidth / 2 - 50, y: window.innerHeight / 2 + 100, width: 100, height: 50 },
      ];
      
      // Set spawn points
      const spawnPoints: SpawnPoint[] = [
        { id: 'spawn-1', x: 0, y: 0, lastSpawned: 0 },
        { id: 'spawn-2', x: window.innerWidth, y: 0, lastSpawned: 0 },
        { id: 'spawn-3', x: 0, y: window.innerHeight, lastSpawned: 0 },
        { id: 'spawn-4', x: window.innerWidth, y: window.innerHeight, lastSpawned: 0 },
        { id: 'spawn-5', x: window.innerWidth / 2, y: 0, lastSpawned: 0 },
        { id: 'spawn-6', x: window.innerWidth / 2, y: window.innerHeight, lastSpawned: 0 },
        { id: 'spawn-7', x: 0, y: window.innerHeight / 2, lastSpawned: 0 },
        { id: 'spawn-8', x: window.innerWidth, y: window.innerHeight / 2, lastSpawned: 0 },
      ];
      
      // Apply obstacles and spawn points
      for (const obstacle of obstacles) {
        dispatch({
          type: 'ADD_OBSTACLE',
          payload: obstacle,
        });
      }
      
      for (const spawnPoint of spawnPoints) {
        dispatch({
          type: 'ADD_SPAWN_POINT',
          payload: spawnPoint,
        });
      }
    }
  }, []);

  // Save high score to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('zombieRushHighScore', gameState.highScore.toString());
  }, [gameState.highScore]);

  const value = {
    gameState,
    dispatch,
    keysPressed,
    mousePosition,
    setKeysPressed,
    setMousePosition,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

// Custom hook
export const useGame = (): GameContextType => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
