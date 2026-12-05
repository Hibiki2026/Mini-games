# MINI GAMES

12 games bundled locally under `games/`, played inside this site's game screen.

Open `index.html` through a static HTTP server. No build step or API key is required.
The GitHub Pages workflow publishes the collection on pushes to main.

Games: Suika, Garden-GNOME, pacman, floppy2048, Floppy-Bird, Tetris, block-blast, 2048.
Original source repositories: https://github.com/Hibiki2026
The imported game code retains its existing features and save behavior. Suika requires the Matter.js CDN used by its source.

The collection loads only the selected game, unloads it when returning to the lobby,
and supports category filters, direct game hashes, restart and fullscreen.

Board games: Shogi, Othello and Chess imported from https://github.com/Hibiki2026/Syougi and enhanced with CSS 3D boards and victory/defeat effects. Chess retains its chess.js CDN dependency.

Sway Fruit (横揺れフルーツ): a local, dependency-free fruit merge game with a weight-driven tilting boat, three difficulty boards, and progress transfer. Run physics tests with `node games/sway-fruit/physics.test.cjs`. For shared rankings, add `sway-fruit:harbor`, `sway-fruit:ocean`, and `sway-fruit:storm` to the existing GAS ranking board allowlist and redeploy; local personal records work without the server.
