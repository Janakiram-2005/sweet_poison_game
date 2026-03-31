import { CANVAS_WIDTH, CANVAS_HEIGHT, GRAVITY, JUMP_FORCE, MAX_FALL_SPEED, PLAYER_SPEED, ENEMY_TYPES, POWERUP_TYPES, POWERUP_DURATIONS } from './constants';

export class GameEngine {
  constructor(canvas, setGameOver, setScore, setTimeElapsed, setActivePowerUp) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = CANVAS_WIDTH;
    this.height = CANVAS_HEIGHT;
    this.setGameOver = setGameOver;
    this.setScore = setScore;
    this.setTimeElapsed = setTimeElapsed;
    this.setActivePowerUp = setActivePowerUp;

    this.isRunning = false;
    this.isPaused = false;
    this.lastTime = 0;
    this.totalTimeMs = 0;

    this.keys = { left: false, right: false };
    
    // Binding methods
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleJump = this.handleJump.bind(this);
    this.handleJumpRelease = this.handleJumpRelease.bind(this);
    this.loop = this.loop.bind(this);
  }

  init() {
    this.player = {
      x: this.width / 2 - 20,
      y: this.height - 150,
      width: 40,
      height: 45,
      vx: 1.2, // Starts at very low speed
      vy: 0,
      isGrounded: false,
      powerups: {
        lightning: 0,
        shield: false,
        doubleJump: false,
        slowMo: 0
      }
    };
    
    this.lastLightningSecs = 0;
    if (this.setActivePowerUp) this.setActivePowerUp(null);

    this.cameraY = 0;
    this.score = 0;
    this.totalTimeMs = 0;
    this.setTimeElapsed(0);
    this.setScore(0);

    this.platforms = [];
    this.enemies = [];
    this.powerups = [];

    // Ground platform to start
    this.platforms.push({
      x: 0,
      y: this.height - 25,
      width: this.width,
      height: 25,
      type: 'normal',
      direction: 1,
      visited: true // Don't score the ground
    });

    // Generate initial platforms (Floors that span full width)
    for (let i = 0; i < 7; i++) {
      this.platforms.push({
        x: 0,
        y: this.height - 150 - i * 110,
        width: this.width, 
        height: 25,
        type: 'normal',
        direction: 1,
        visited: false
      });
    }

    this.keys = { up: false };
    this.jumpBuffer = 0;
    this.coyoteTime = 0;
    this.jumpHoldTimer = 0;
    
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('mousedown', this.handleJump);
    this.canvas.addEventListener('mouseup', this.handleJumpRelease);
    this.canvas.addEventListener('touchstart', this.handleJump);
    this.canvas.addEventListener('touchend', this.handleJumpRelease);
  }

  start() {
    this.init();
    this.isRunning = true;
    this.isPaused = false;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  stop() {
    this.isRunning = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('mousedown', this.handleJump);
    this.canvas.removeEventListener('mouseup', this.handleJumpRelease);
    this.canvas.removeEventListener('touchstart', this.handleJump);
    this.canvas.removeEventListener('touchend', this.handleJumpRelease);
  }

  pause() {
    if(!this.isRunning) return;
    this.isPaused = true;
  }

  resume() {
    if(!this.isRunning) return;
    this.isPaused = false;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  handleJump(e) {
    if (e && e.cancelable && e.type === 'touchstart') e.preventDefault();
    if (e && (e.type === 'mousedown' || e.type === 'touchstart')) {
        this.keys.up = true;
        this.jumpBuffer = 150; // Buffer jump for 150ms
    }
  }

  handleJumpRelease(e) {
    if (e && e.cancelable && e.type === 'touchend') e.preventDefault();
    if (e && (e.type === 'mouseup' || e.type === 'touchend')) {
        this.keys.up = false;
    }
  }

  handleKeyDown(e) {
    if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') {
        this.keys.up = true;
        this.jumpBuffer = 150;
    }
  }

  handleKeyUp(e) {
    if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') {
        this.keys.up = false;
    }
  }

  spawnEntities(lowestY) {
    if (this.platforms.length < 15) {
      let highestY = this.platforms.reduce((min, p) => Math.min(min, p.y), lowestY);
      
      const pY = highestY - 110; 
      
      const newPlatform = {
        x: 0,
        y: pY,
        width: this.width,
        height: 25,
        type: 'normal',
        direction: 1,
        visited: false
      };
      this.platforms.push(newPlatform);

      if (Math.random() < 0.05) {
        this.powerups.push({
          x: Math.random() * (this.width - 25),
          y: pY - 30,
          width: 25,
          height: 25,
          type: POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)]
        });
      }

      // Span a patrol ghost linked to this specific platform so it stays on it!
      if (Math.random() < 0.3) {
        this.enemies.push({
          platform: newPlatform,
          x: Math.random() * (this.width - 40),
          y: pY - 40,
          width: 40,
          height: 40,
          type: 'patrol',
          vx: Math.random() > 0.5 ? 2.5 : -2.5
        });
      }
    }
  }

  update(dt) {
    this.totalTimeMs += dt;
    if (Math.floor(this.totalTimeMs / 1000) > Math.floor((this.totalTimeMs - dt) / 1000)) {
        this.setTimeElapsed(Math.floor(this.totalTimeMs / 1000));
    }

    // Increase speed every 10 seconds by a noticeable amount
    let timeSpeedFactor = Math.floor(this.totalTimeMs / 10000) * 0.8;
    // Slowly increasing speed based on score + time intervals
    let currentSpeed = Math.min(12.0, 1.2 + (this.score * 0.04) + timeSpeedFactor); 
    let dir = this.player.vx >= 0 ? 1 : -1;
    this.player.vx = dir * currentSpeed;

    // Auto movement at constant speed
    this.player.x += this.player.vx;

    // Hard auto-bounce boundaries 
    if (this.player.x > this.width - this.player.width) {
       this.player.x = this.width - this.player.width;
       this.player.vx = -currentSpeed;
    }
    if (this.player.x < 0) {
       this.player.x = 0;
       this.player.vx = currentSpeed;
    }

    // Update Jump Buffering & Coyote Time
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    
    if (this.player.isGrounded) {
        this.coyoteTime = 100; // 100ms
    } else {
        this.coyoteTime -= dt;
    }
    
    // Jump Execution
    if (this.jumpBuffer > 0 && !this.isPaused) {
        if (this.coyoteTime > 0) {
            // Initial burst for any jump
            this.player.vy = -8.0; 
            this.jumpHoldTimer = 180; // Allow holding for 180ms to go higher
            this.player.isGrounded = false;
            this.coyoteTime = 0;
            this.jumpBuffer = 0;
        } else if (this.player.powerups.doubleJump) {
            this.player.vy = -8.0;
            this.jumpHoldTimer = 180;
            this.player.powerups.doubleJump = false;
            this.jumpBuffer = 0;
        }
    }

    // Additive thrust for holding jump (creates clear difference between tap and hold)
    if (this.keys.up && this.jumpHoldTimer > 0) {
        this.jumpHoldTimer -= dt;
        this.player.vy -= 0.03 * dt; // Keep adding thrust if held
    } else {
        this.jumpHoldTimer = 0;
    }

    // Standard gravity
    this.player.vy += GRAVITY;
    if (this.player.vy > MAX_FALL_SPEED) this.player.vy = MAX_FALL_SPEED;
    
    if (this.player.powerups.lightning > 0) {
        this.player.powerups.lightning -= dt;
        let sec = Math.ceil(this.player.powerups.lightning / 1000);
        if (sec !== this.lastLightningSecs) {
            this.lastLightningSecs = sec;
            if (this.setActivePowerUp) this.setActivePowerUp({ type: 'lightning', time: sec });
        }
    } else {
        if (this.lastLightningSecs > 0) {
            this.lastLightningSecs = 0;
            if (this.setActivePowerUp) this.setActivePowerUp(null);
        }
    }
    
    if (this.player.powerups.slowMo > 0) this.player.powerups.slowMo -= dt;

    let timeScale = this.player.powerups.slowMo > 0 ? 0.3 : 1;

    this.player.y += this.player.vy;
    this.player.isGrounded = false;

    // Platform collision: land ON TOP of them when falling
    if (this.player.vy >= 0) {
      for (const p of this.platforms) {
        if (
          this.player.x + this.player.width * 0.2 < p.x + p.width &&
          this.player.x + this.player.width * 0.8 > p.x &&
          this.player.y + this.player.height >= p.y &&
          this.player.y + this.player.height <= p.y + this.player.vy + 10 // give a generous landing window
        ) {
          this.player.vy = 0;
          this.player.y = p.y - this.player.height;
          this.player.isGrounded = true;
          
          // Score block points logic:
          if (!p.visited) {
             p.visited = true;
             this.score += 1;
             this.setScore(this.score);
          }
        }
      }
    }

    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      if (
        this.player.x < p.x + p.width &&
        this.player.x + this.player.width > p.x &&
        this.player.y < p.y + p.height &&
        this.player.y + this.player.height > p.y
      ) {
        if (p.type === 'lightning') this.player.powerups.lightning = POWERUP_DURATIONS.lightning;
        if (p.type === 'slowMo') this.player.powerups.slowMo = POWERUP_DURATIONS.slowMo;
        if (p.type === 'shield') this.player.powerups.shield = true;
        if (p.type === 'doubleJump') this.player.powerups.doubleJump = true;
        this.powerups.splice(i, 1);
      }
    }
    
    let timeSpeedFactorForPlat = Math.floor(this.totalTimeMs / 10000) * 0.4;
    let platSpeed = Math.min(6.0, 0.5 + (this.score * 0.02) + timeSpeedFactorForPlat);
    for (const p of this.platforms) {
      if (p.type === 'moving') {
        p.x += platSpeed * p.direction * timeScale;
        if (p.x < 0) { p.x = 0; p.direction *= -1; }
        if (p.x + p.width > this.width) { p.x = this.width - p.width; p.direction *= -1; }
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const p = e.platform;
      
      // Bind ghost to platform vertically
      e.y = p.y - e.height;

      // Platform dependent horizontal logic
      if (e.type === 'patrol') {
        let eDir = e.vx >= 0 ? 1 : -1;
        let timeSpeedFactorForEnemy = Math.floor(this.totalTimeMs / 10000) * 0.5;
        let eSpeed = Math.min(8.0, 0.8 + (this.score * 0.03) + timeSpeedFactorForEnemy);
        e.vx = eDir * eSpeed;
        
        e.x += e.vx * timeScale;
        // Bounce off platform edges
        if (e.x <= p.x) { e.x = p.x; e.vx = eSpeed; }
        if (e.x + e.width >= p.x + p.width) { e.x = p.x + p.width - e.width; e.vx = -eSpeed; }
      }

      // Collision
      if (
        this.player.x + 10 < e.x + e.width - 10 &&
        this.player.x + this.player.width - 10 > e.x + 10 &&
        this.player.y + 10 < e.y + e.height - 10 &&
        this.player.y + this.player.height - 10 > e.y + 10
      ) {
         if (this.player.powerups.lightning > 0 || this.player.powerups.shield) {
           // Invincible! Delete ghost.
           this.enemies.splice(i, 1);
           this.player.powerups.shield = false; // consume shield if it wasn't lightning
         } else {
           this.handleGameOver();
         }
      }
    }

    if (this.player.y < this.cameraY + this.height / 2) {
      this.cameraY = this.player.y - this.height / 2;
    }

    const bottomEdge = this.cameraY + this.height;
    
    // Clean up passed platforms
    this.platforms = this.platforms.filter(p => p.y < bottomEdge + 500);
    // Cleanup enemies if their platform is gone
    this.enemies = this.enemies.filter(e => this.platforms.includes(e.platform));
    this.powerups = this.powerups.filter(p => p.y < bottomEdge + 500);

    if (this.player.y > bottomEdge) {
      this.handleGameOver();
    }

    this.spawnEntities(this.cameraY);
  }

  handleGameOver() {
    this.isRunning = false;
    this.setGameOver(true);
  }

  drawBackgroundBrick(yStart, heightSpan) {
    this.ctx.fillStyle = '#b74c3a'; // Primary brick red
    this.ctx.fillRect(0, yStart, this.width, heightSpan);
    
    // Procedural brick lines
    this.ctx.strokeStyle = '#8b3a2a'; // Darker brick crevices
    this.ctx.lineWidth = 1;
    
    const brickH = 20;
    const brickW = 40;
    for (let y = yStart - (yStart%brickH); y < yStart + heightSpan; y += brickH) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
      
      let offsetX = (Math.abs(y/brickH) % 2 === 0) ? 0 : brickW/2;
      for (let x = offsetX; x < this.width; x += brickW) {
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(x, y + brickH);
        this.ctx.stroke();
      }
    }
  }

  drawWindows(yStart, heightSpan) {
    const spaceY = 220; // Exactly 2x platform spacing (110 * 2)
    let firstY = yStart - (yStart % spaceY) - spaceY;
    
    // Offset so windows sit nicely in the middle of the vertical gap between platforms
    const windowOffset = 30; 
    
    for (let y = firstY; y < yStart + heightSpan; y += spaceY) {
      if (y < yStart - spaceY) continue;
      // Draw 3 windows per row
      for (let x = 40; x <= this.width - 60; x += (this.width-120)/2) {
        // Wooden frame
        this.ctx.fillStyle = '#6d4c41'; // Brown frame
        this.ctx.fillRect(x - 5, y + windowOffset, 50, 60);

        // Window pane
        this.ctx.fillStyle = '#1e293b'; // Dark blue glass
        this.ctx.fillRect(x, y + windowOffset + 5, 40, 50);

        // Crossbars
        this.ctx.strokeStyle = '#6d4c41';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(x + 20, y + windowOffset + 5);
        this.ctx.lineTo(x + 20, y + windowOffset + 55);
        this.ctx.moveTo(x, y + windowOffset + 30);
        this.ctx.lineTo(x + 40, y + windowOffset + 30);
        this.ctx.stroke();

        // Bottom sill
        this.ctx.fillStyle = '#dca671'; // Tan stone sill
        this.ctx.fillRect(x - 10, y + windowOffset + 55, 60, 8);
        this.ctx.fillStyle = '#b08358';
        this.ctx.fillRect(x - 10, y + windowOffset + 63, 60, 4);
      }
    }
  }

  drawBoy(x, y, w, h) {
    if (this.player.powerups.lightning > 0) {
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = '#f59e0b';
    } else {
      this.ctx.shadowBlur = 0;
    }

    // Shield effect
    if (this.player.powerups.shield) {
        this.ctx.fillStyle = 'rgba(99, 102, 241, 0.4)';
        this.ctx.beginPath();
        this.ctx.arc(x + w/2, y + h/2, w*0.8, 0, Math.PI*2);
        this.ctx.fill();
    }

    // Body
    this.ctx.fillStyle = '#fde047'; // yellow shirt
    this.ctx.fillRect(x + w * 0.2, y + h * 0.4, w * 0.6, h * 0.35);
    
    // Pants
    this.ctx.fillStyle = '#3b82f6'; // blue pants
    this.ctx.fillRect(x + w * 0.25, y + h * 0.75, w * 0.5, h * 0.25);
    
    // Shoes (facing the direction of vx)
    this.ctx.fillStyle = '#ffffff'; 
    if (this.player.vx >= 0) {
      this.ctx.fillRect(x + w*0.25, y + h*0.9, w*0.2, h*0.1);
      this.ctx.fillRect(x + w*0.55, y + h*0.9, w*0.2, h*0.1);
    } else {
      this.ctx.fillRect(x + w*0.2, y + h*0.9, w*0.2, h*0.1);
      this.ctx.fillRect(x + w*0.5, y + h*0.9, w*0.2, h*0.1);
    }
    
    // Head/Face
    this.ctx.fillStyle = '#fca5a5'; // skin
    this.ctx.beginPath();
    this.ctx.arc(x + w / 2, y + h * 0.25, w * 0.3, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Nose
    this.ctx.beginPath();
    if (this.player.vx >= 0) { // facing right
        this.ctx.arc(x + w*0.75, y + h*0.28, w*0.08, 0, Math.PI*2);
    } else { // facing left
        this.ctx.arc(x + w*0.25, y + h*0.28, w*0.08, 0, Math.PI*2);
    }
    this.ctx.fill();

    // Hat
    this.ctx.fillStyle = '#dc2626'; // red hat
    this.ctx.beginPath();
    this.ctx.arc(x + w / 2, y + h * 0.22, w * 0.3, Math.PI, Math.PI * 2);
    this.ctx.fill();
    
    // Brim
    if (this.player.vx >= 0) {
      this.ctx.fillRect(x + w*0.4, y + h*0.18, w*0.45, h*0.05); // right
    } else {
      this.ctx.fillRect(x + w*0.15, y + h*0.18, w*0.45, h*0.05); // left
    }

    // Eyes
    this.ctx.fillStyle = '#000000';
    if (this.player.vx >= 0) {
      this.ctx.beginPath(); this.ctx.arc(x + w*0.6, y + h*0.2, w*0.05, 0, Math.PI*2); this.ctx.fill();
    } else {
      this.ctx.beginPath(); this.ctx.arc(x + w*0.4, y + h*0.2, w*0.05, 0, Math.PI*2); this.ctx.fill();
    }

    this.ctx.shadowBlur = 0;
  }

  drawGhost(x, y, w, h) {
    this.ctx.fillStyle = '#bae6fd'; // Light blue body (cute)
    this.ctx.beginPath();
    this.ctx.arc(x + w / 2, y + h / 2.5, w / 2, Math.PI, 0); // round head
    
    this.ctx.lineTo(x + w, y + h); // right tail end
    
    // Wavy bottom skirt
    this.ctx.lineTo(x + w * 0.75, y + h * 0.85);
    this.ctx.lineTo(x + w * 0.5, y + h);
    this.ctx.lineTo(x + w * 0.25, y + h * 0.85);
    
    this.ctx.lineTo(x, y + h); // left tail end
    this.ctx.closePath();
    this.ctx.fill();
    
    // Eyes
    this.ctx.fillStyle = '#1e293b'; // dark blue/black
    // left eye
    this.ctx.beginPath();
    this.ctx.arc(x + w * 0.35, y + h * 0.35, w * 0.1, 0, Math.PI*2);
    this.ctx.fill();
    // right eye
    this.ctx.beginPath();
    this.ctx.arc(x + w * 0.65, y + h * 0.35, w * 0.1, 0, Math.PI*2);
    this.ctx.fill();
    
    // Angry eyebrows
    this.ctx.strokeStyle = '#1e293b';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(x + w*0.25, y + h*0.25);
    this.ctx.lineTo(x + w*0.45, y + h*0.3);
    this.ctx.moveTo(x + w*0.75, y + h*0.25);
    this.ctx.lineTo(x + w*0.55, y + h*0.3);
    this.ctx.stroke();

    // Jagged mouth
    this.ctx.beginPath();
    this.ctx.moveTo(x + w*0.4, y + h*0.55);
    this.ctx.lineTo(x + w*0.45, y + h*0.5);
    this.ctx.lineTo(x + w*0.5, y + h*0.55);
    this.ctx.lineTo(x + w*0.55, y + h*0.5);
    this.ctx.lineTo(x + w*0.6, y + h*0.55);
    this.ctx.stroke();
  }

  draw() {
    this.ctx.save();
    
    // Fixed UI layer independent stuff.
    // The camera moves up (negative Y) so we translate canvas inversely.
    this.ctx.translate(0, -this.cameraY);

    // Dynamic background grid rendering covering the full unrolled viewport
    const visibleAreaStart = this.cameraY;
    const visibleAreaHeight = this.height;

    this.drawBackgroundBrick(visibleAreaStart, visibleAreaHeight);
    this.drawWindows(visibleAreaStart, visibleAreaHeight);

    // Draw Platforms (Ledges)
    for (const p of this.platforms) {
      // Top Tan Layer
      this.ctx.fillStyle = p.type === 'moving' ? '#fcd34d' : '#e2b88b'; 
      this.ctx.fillRect(p.x, p.y, p.width, 10);
      
      // Bottom thick layer
      this.ctx.fillStyle = p.type === 'moving' ? '#b45309' : '#a17246';
      this.ctx.fillRect(p.x, p.y + 10, p.width, p.height - 10);
      
      // Lines to make it look like a ledge blocks
      this.ctx.strokeStyle = '#855b33';
      this.ctx.lineWidth = 2;
      for(let lx = p.x + 20; lx < p.x + p.width - 10; lx += 30) {
         this.ctx.beginPath();
         this.ctx.moveTo(lx, p.y + 10);
         this.ctx.lineTo(lx, p.y + p.height);
         this.ctx.stroke();
      }
    }

    // Draw Powerups
    for (const p of this.powerups) {
      if (p.type === 'lightning') this.ctx.fillStyle = '#facc15'; // yellow spark
      if (p.type === 'shield') this.ctx.fillStyle = '#818cf8'; // indigo orb
      if (p.type === 'doubleJump') this.ctx.fillStyle = '#f472b6'; // pink orb
      if (p.type === 'slowMo') this.ctx.fillStyle = '#c084fc'; // purple orb

      this.ctx.beginPath();
      this.ctx.arc(p.x + p.width/2, p.y + p.height/2, p.width/2, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Draw Enemies (Ghosts)
    for (const e of this.enemies) {
      this.drawGhost(e.x, e.y, e.width, e.height);
    }

    // Draw Player
    this.drawBoy(this.player.x, this.player.y, this.player.width, this.player.height);
    
    this.ctx.restore();
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    if (this.isPaused) {
        this.lastTime = timestamp; // Skip delta gathering so objects don't jump when unpaused
        requestAnimationFrame(this.loop);
        return;
    }

    const dt = timestamp - this.lastTime;
    this.lastTime = timestamp;

    // Hard-cap delta time so if the browser stutters, player doesn't fly through the floor
    const safeDt = Math.min(dt, 50);

    this.update(safeDt);
    this.draw();

    if (this.isRunning) {
      requestAnimationFrame(this.loop);
    }
  }
}
