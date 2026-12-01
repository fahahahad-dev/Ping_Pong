(function (Pong) {
  Pong.Config = {
    W: 480,
    H: 270,
    PADDLE_W: 7,
    PLAYER_H: 46,
    BALL: 6,
    WIN: 11,
    PLAYER_SPEED: 270,
    SERVE_SPEED: 158,
    MAX_SPEED: 330,
    levels: {
      easy: {
        speed: 128,
        reaction: 0.2,
        error: 20,
        lookahead: 0.05,
        punish: false,
        paddleH: 56,
      },
      normal: {
        speed: 176,
        reaction: 0.1,
        error: 12,
        lookahead: 0.26,
        punish: false,
        paddleH: 44,
      },
      hard: {
        speed: 208,
        reaction: 0.05,
        error: 6,
        lookahead: 0.4,
        punish: true,
        paddleH: 34,
      },
    },
  };

  Pong.speedColor = function (speed) {
    const config = Pong.Config;
    const span = config.MAX_SPEED - config.SERVE_SPEED;
    const t = Math.max(0, Math.min(1, (speed - config.SERVE_SPEED) / span));
    if (t < 0.45) return "#f4fff0";
    if (t < 0.75) return "#ffe08a";
    return "#ff6b3d";
  };
})(window.Pong = window.Pong || {});
