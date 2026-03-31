export const CANVAS_WIDTH = 400;
export const CANVAS_HEIGHT = 600;
export const GRAVITY = 0.4;
export const JUMP_FORCE = -10;
export const MAX_FALL_SPEED = 12;
export const PLAYER_SPEED = 5;

// Power-up durations in milliseconds
export const POWERUP_DURATIONS = {
  lightning: 5000,
  slowMo: 4000
};

// Types
export const ENEMY_TYPES = ['static', 'moving', 'tracking'];
export const POWERUP_TYPES = ['lightning', 'shield', 'doubleJump', 'slowMo'];
export const PLATFORM_TYPES = ['normal', 'moving', 'fragile'];
