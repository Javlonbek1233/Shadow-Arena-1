import Phaser from 'phaser';

export default class GameScene extends Phaser.Scene {
  private player: any;
  private otherPlayers: Record<string, any> = {};
  private socket: any;
  private cursors: any;
  private bullets: any;
  private lastFired: number = 0;

  constructor() {
    super('GameScene');
  }

  init(data: { socket: any }) {
    this.socket = data.socket;
  }

  preload() {
    // Basic shapes to represent entities for now (Phaser 4 uses different preload sometimes, but we'll use graphics)
  }

  create() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.bullets = this.add.group();

    this.socket.on('player-moved', (data: any) => {
      this.updateOtherPlayer(data);
    });

    this.socket.on('player-disconnected', (id: string) => {
      if (this.otherPlayers[id]) {
        this.otherPlayers[id].destroy();
        delete this.otherPlayers[id];
      }
    });

    this.socket.on('bullet-fired', (data: any) => {
      this.createBullet(data.x, data.y, data.rotation, false);
    });

    this.socket.on('player-hit', (data: any) => {
      if (data.id === this.socket.id) {
        // Local player hit
        console.log('I got hit!');
      } else if (this.otherPlayers[data.id]) {
        // Other player hit pulse
        this.tweens.add({
          targets: this.otherPlayers[data.id],
          alpha: 0.5,
          duration: 100,
          yoyo: true
        });
      }
    });

    // Create local player representation
    this.player = this.add.container(400, 300);
    const body = this.add.circle(0, 0, 15, 0x00f3ff).setStrokeStyle(2, 0xffffff);
    const gun = this.add.rectangle(15, 0, 10, 4, 0xffffff);
    this.player.add([body, gun]);
    
    // Add text label
    const label = this.add.text(0, -25, 'YOU', { fontSize: '12px', fontStyle: 'bold' }).setOrigin(0,0.5);
    this.player.add(label);
  }

  update(time: number) {
    if (!this.player) return;

    let moved = false;
    const speed = 4;

    if (this.cursors.left.isDown) {
      this.player.x -= speed;
      moved = true;
    } else if (this.cursors.right.isDown) {
      this.player.x += speed;
      moved = true;
    }

    if (this.cursors.up.isDown) {
      this.player.y -= speed;
      moved = true;
    } else if (this.cursors.down.isDown) {
      this.player.y += speed;
      moved = true;
    }

    // Rotate gun to face mouse
    const pointer = this.input.activePointer;
    const rotation = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    this.player.rotation = rotation;

    if (moved || rotation !== 0) {
      this.socket.emit('player-move', {
        x: this.player.x,
        y: this.player.y,
        rotation: this.player.rotation
      });
    }

    // Shooting
    if (this.input.activePointer.isDown && time > this.lastFired) {
      this.fireBullet();
      this.lastFired = time + 200;
    }

    // Update bullets
    this.bullets.getChildren().forEach((bullet: any) => {
      bullet.x += Math.cos(bullet.rotation) * 10;
      bullet.y += Math.sin(bullet.rotation) * 10;

      // Check bounds
      if (bullet.x < 0 || bullet.x > 800 || bullet.y < 0 || bullet.y > 600) {
        bullet.destroy();
      }

      // Simple collision for demo
      if (bullet.isLocal) {
        Object.entries(this.otherPlayers).forEach(([id, other]) => {
          const dist = Phaser.Math.Distance.Between(bullet.x, bullet.y, other.x, other.y);
          if (dist < 20) {
            this.socket.emit('player-damage', { targetId: id, damage: 10 });
            bullet.destroy();
          }
        });
      }
    });
  }

  private updateOtherPlayer(data: any) {
    if (!this.otherPlayers[data.id]) {
      const container = this.add.container(data.x, data.y);
      const b = this.add.circle(0, 0, 15, 0xff00ff).setStrokeStyle(2, 0xffffff);
      const g = this.add.rectangle(15, 0, 10, 4, 0xffffff);
      const l = this.add.text(0, -25, data.displayName, { fontSize: '10px' }).setOrigin(0.5);
      container.add([b, g, l]);
      this.otherPlayers[data.id] = container;
    }

    const p = this.otherPlayers[data.id];
    p.x = data.x;
    p.y = data.y;
    p.rotation = data.rotation;
  }

  private fireBullet() {
    const x = this.player.x + Math.cos(this.player.rotation) * 20;
    const y = this.player.y + Math.sin(this.player.rotation) * 20;
    
    this.createBullet(x, y, this.player.rotation, true);
    this.socket.emit('player-shoot', { x, y, rotation: this.player.rotation });
  }

  private createBullet(x: number, y: number, rotation: number, isLocal: boolean) {
    const bullet = this.add.circle(x, y, 3, isLocal ? 0x00f3ff : 0xff00ff);
    (bullet as any).rotation = rotation;
    (bullet as any).isLocal = isLocal;
    this.bullets.add(bullet);
  }
}
