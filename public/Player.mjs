class Player {
  constructor({ x, y, score, id }) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
    this.rank = 0;
    this.width = 30;
    this.height = 30;
  }

  draw(context, isMainPlayer = false) {
    // Draw player as a colored square
    context.fillStyle = isMainPlayer ? '#00ff00' : '#0000ff';
    context.fillRect(this.x, this.y, this.width, this.height);
    
    // Draw player border
    context.strokeStyle = 'white';
    context.lineWidth = 2;
    context.strokeRect(this.x, this.y, this.width, this.height);

    // Draw player ID (shortened)
    context.fillStyle = 'white';
    context.font = '10px Arial';
    context.textAlign = 'center';
    const shortId = this.id.substring(0, 4);
    context.fillText(shortId, this.x + this.width / 2, this.y - 5);
    
    // Reset text align
    context.textAlign = 'left';
  }

  movePlayer(dir, speed) {
    switch(dir) {
      case 'up':
        this.y -= speed;
        break;
      case 'down':
        this.y += speed;
        break;
      case 'left':
        this.x -= speed;
        break;
      case 'right':
        this.x += speed;
        break;
    }
  }

  collision(item) {
    return (
      this.x < item.x + item.width &&
      this.x + this.width > item.x &&
      this.y < item.y + item.height &&
      this.y + this.height > item.y
    );
  }

  calculateRank(players) {
    const allPlayers = [this, ...players];
    const sorted = allPlayers.sort((a, b) => b.score - a.score);
    return sorted.findIndex(p => p.id === this.id) + 1;
  }
}

export default Player;