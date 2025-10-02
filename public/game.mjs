import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

// Game state
let player = null;
let players = {};
let collectibles = [];
const keys = {};

// Canvas dimensions
canvas.width = 640;
canvas.height = 480;

// Initialize game when receiving data from server
socket.on('init', (data) => {
  console.log('Game initialized');
  
  // Create local player
  player = new Player({
    x: data.players[data.id].x,
    y: data.players[data.id].y,
    score: data.players[data.id].score,
    id: data.id
  });

  // Store all players
  players = {};
  Object.keys(data.players).forEach(id => {
    if (id !== data.id) {
      players[id] = new Player(data.players[id]);
    }
  });

  // Store collectibles
  collectibles = data.collectibles.map(c => new Collectible(c));

  // Start game loop
  gameLoop();
});

// Handle new player joining
socket.on('newPlayer', (playerData) => {
  players[playerData.id] = new Player(playerData);
});

// Handle player movement
socket.on('playerMoved', (data) => {
  if (players[data.id]) {
    players[data.id].x = data.x;
    players[data.id].y = data.y;
  }
});

// Handle collectible collection
socket.on('collectibleCollected', (data) => {
  // Remove old collectible
  collectibles = collectibles.filter(c => c.id !== data.collectibleId);
  
  // Add new collectible
  collectibles.push(new Collectible(data.newCollectible));

  // Update scores and ranks
  if (player && data.playerId === player.id) {
    player.score = data.newScore;
  }
  
  // Update all player data
  Object.keys(data.players).forEach(id => {
    if (id === player.id) {
      player.score = data.players[id].score;
      player.rank = data.players[id].rank;
    } else if (players[id]) {
      players[id].score = data.players[id].score;
      players[id].rank = data.players[id].rank;
    }
  });
});

// Handle player disconnection
socket.on('playerDisconnected', (playerId) => {
  delete players[playerId];
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
  keys[e.key] = true;
});

document.addEventListener('keyup', (e) => {
  keys[e.key] = false;
});

// Game loop
function gameLoop() {
  if (!player) return;

  // Handle movement
  const speed = 5;
  let moved = false;

  if (keys['w'] || keys['W'] || keys['ArrowUp']) {
    player.y -= speed;
    moved = true;
  }
  if (keys['s'] || keys['S'] || keys['ArrowDown']) {
    player.y += speed;
    moved = true;
  }
  if (keys['a'] || keys['A'] || keys['ArrowLeft']) {
    player.x -= speed;
    moved = true;
  }
  if (keys['d'] || keys['D'] || keys['ArrowRight']) {
    player.x += speed;
    moved = true;
  }

  // Keep player in bounds
  player.x = Math.max(0, Math.min(canvas.width - 30, player.x));
  player.y = Math.max(0, Math.min(canvas.height - 30, player.y));

  // Send movement to server if moved
  if (moved) {
    socket.emit('movePlayer', {
      x: player.x,
      y: player.y
    });
  }

  // Clear canvas
  context.fillStyle = '#220';
  context.fillRect(0, 0, canvas.width, canvas.height);

  // Draw collectibles
  collectibles.forEach(collectible => {
    collectible.draw(context);
  });

  // Draw other players
  Object.values(players).forEach(p => {
    p.draw(context, false);
  });

  // Draw local player
  if (player) {
    player.draw(context, true);
  }

  // Draw controls info
  context.fillStyle = 'white';
  context.font = '14px Arial';
  context.fillText('Controls: WASD or Arrow Keys', 10, 20);

  // Draw score and rank
  if (player) {
    const totalPlayers = Object.keys(players).length + 1;
    context.fillText(`Rank: ${player.rank}/${totalPlayers}`, 10, 40);
    context.fillText(`Score: ${player.score}`, 10, 60);
  }

  // Continue loop
  requestAnimationFrame(gameLoop);
}