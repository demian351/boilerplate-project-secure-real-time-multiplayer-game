class Collectible {
  constructor({ x, y, value, id }) {
    this.x = x;
    this.y = y;
    this.value = value;
    this.id = id;
    this.width = 20;
    this.height = 20;
  }

  draw(context) {
    // Draw collectible as a golden circle/coin
    context.fillStyle = '#ffd700'; // Gold color
    context.beginPath();
    context.arc(
      this.x + this.width / 2,
      this.y + this.height / 2,
      this.width / 2,
      0,
      Math.PI * 2
    );
    context.fill();
    
    // Draw border
    context.strokeStyle = '#ffaa00';
    context.lineWidth = 2;
    context.stroke();

    // Draw value in the center
    context.fillStyle = '#000';
    context.font = 'bold 12px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(
      this.value.toString(),
      this.x + this.width / 2,
      this.y + this.height / 2
    );
    
    // Reset text properties
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
  }
}

export default Collectible;