require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const socket = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();

// Security middleware - Helmet v3.21.3 configuration
app.use(helmet.noSniff()); // Prevent MIME type sniffing
app.use(helmet.xssFilter()); // Prevent XSS attacks
app.use(helmet.noCache()); // Do not cache anything
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' })); // Hide X-Powered-By and set fake value

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// CORS
app.use(cors({ origin: '*' }));

// Index page
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

const portNum = process.env.PORT || 3000;

// Set up server and Socket.io
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV === 'test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

const io = socket(server);

// Game state
const players = {};
const collectibles = [];
let collectibleId = 0;

// Canvas dimensions
const canvasWidth = 640;
const canvasHeight = 480;

// Generate random collectible
function generateCollectible() {
  const value = Math.floor(Math.random() * 3) + 1; // 1, 2, or 3 points
  return {
    id: collectibleId++,
    x: Math.floor(Math.random() * (canvasWidth - 20)) + 10,
    y: Math.floor(Math.random() * (canvasHeight - 20)) + 10,
    value: value
  };
}

// Initialize first collectible
if (collectibles.length === 0) {
  collectibles.push(generateCollectible());
}

io.on('connection', (socket) => {
  console.log(`New player connected: ${socket.id}`);

  // Create new player
  players[socket.id] = {
    id: socket.id,
    x: Math.floor(Math.random() * (canvasWidth - 30)),
    y: Math.floor(Math.random() * (canvasHeight - 30)),
    score: 0,
    rank: 0
  };

  // Calculate ranks
  calculateRanks();

  // Send current game state to new player
  socket.emit('init', {
    id: socket.id,
    players: players,
    collectibles: collectibles
  });

  // Broadcast new player to all other players
  socket.broadcast.emit('newPlayer', players[socket.id]);

  // Handle player movement
  socket.on('movePlayer', (movementData) => {
    if (players[socket.id]) {
      const player = players[socket.id];
      
      // Update position (with boundary checking)
      player.x = Math.max(0, Math.min(canvasWidth - 30, movementData.x));
      player.y = Math.max(0, Math.min(canvasHeight - 30, movementData.y));

      // Broadcast updated position
      io.emit('playerMoved', {
        id: socket.id,
        x: player.x,
        y: player.y
      });

      // Check collision with collectibles
      collectibles.forEach((collectible, index) => {
        if (checkCollision(player, collectible)) {
          // Update score
          player.score += collectible.value;
          
          // Remove collected item
          collectibles.splice(index, 1);
          
          // Generate new collectible
          const newCollectible = generateCollectible();
          collectibles.push(newCollectible);

          // Calculate new ranks
          calculateRanks();

          // Broadcast collectible update and score update
          io.emit('collectibleCollected', {
            playerId: socket.id,
            collectibleId: collectible.id,
            newCollectible: newCollectible,
            newScore: player.score,
            players: players
          });
        }
      });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    delete players[socket.id];
    calculateRanks();
    io.emit('playerDisconnected', socket.id);
  });
});

// Check collision between player and collectible
function checkCollision(player, collectible) {
  const playerSize = 30;
  const collectibleSize = 20;
  
  return (
    player.x < collectible.x + collectibleSize &&
    player.x + playerSize > collectible.x &&
    player.y < collectible.y + collectibleSize &&
    player.y + playerSize > collectible.y
  );
}

// Calculate player ranks based on score
function calculateRanks() {
  const sortedPlayers = Object.values(players).sort((a, b) => b.score - a.score);
  sortedPlayers.forEach((player, index) => {
    player.rank = index + 1;
  });
}

module.exports = app; // For testing