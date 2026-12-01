(function (Pong) {
  const Config = Pong.Config;

  function rect(ctx, x, y, w, h) {
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawAim(ctx, aim) {
    const mag = Math.hypot(aim.vx, aim.vy) || 1;
    const dx = aim.vx / mag;
    const dy = aim.vy / mag;
    ctx.fillStyle = "#ffc14a";
    for (let i = 8; i < 86; i += 7) {
      ctx.globalAlpha = 1 - i / 100;
      rect(ctx, aim.x + dx * i, aim.y + dy * i, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawPaddle(ctx, paddle, fill, glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = paddle.flash > 0 ? 18 : 8;
    ctx.fillStyle = paddle.flash > 0 ? "#ffffff" : fill;
    rect(ctx, paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.shadowBlur = 0;
  }

  Pong.drawCourt = function (ctx, view) {
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, Config.W, Config.H);
    ctx.save();
    ctx.translate(Math.round(view.shakeX), Math.round(view.shakeY));

    ctx.fillStyle = "#071207";
    ctx.fillRect(0, 0, Config.W, Config.H);
    ctx.fillStyle = "#06140c";
    ctx.fillRect(0, 0, 16, Config.H);
    ctx.fillRect(Config.W - 16, 0, 16, Config.H);

    ctx.fillStyle = "#1d5a32";
    for (let y = 10; y < Config.H - 8; y += 16) {
      rect(ctx, Config.W / 2 - 1, y, 2, 8);
    }
    ctx.fillStyle = "#245c38";
    rect(ctx, 0, 3, Config.W, 2);
    rect(ctx, 0, Config.H - 5, Config.W, 2);

    view.trail.forEach(function (spot, index) {
      const fade = (index + 1) / (view.trail.length + 1);
      ctx.globalAlpha = fade * 0.45;
      ctx.fillStyle = view.ballColor;
      rect(ctx, spot.x, spot.y, Config.BALL, Config.BALL);
    });
    ctx.globalAlpha = 1;

    if (view.aim) drawAim(ctx, view.aim);

    drawPaddle(ctx, view.player, "#fff6df", "#ffb000");
    drawPaddle(ctx, view.cpu, "#e9fff1", "#8dffb0");

    ctx.shadowColor = view.ballColor;
    ctx.shadowBlur = 12;
    ctx.fillStyle = view.ballColor;
    rect(ctx, view.ball.x, view.ball.y, view.ball.s, view.ball.s);
    ctx.shadowBlur = 0;

    view.particles.forEach(function (speck) {
      ctx.globalAlpha = Math.max(0, speck.life / speck.max);
      ctx.fillStyle = speck.color;
      rect(ctx, speck.x, speck.y, speck.s, speck.s);
    });
    ctx.globalAlpha = 1;

    if (view.flash > 0) {
      ctx.fillStyle = "rgba(230, 255, 220, " + (view.flash * 0.32).toFixed(3) + ")";
      ctx.fillRect(0, 0, Config.W, Config.H);
    }

    ctx.restore();
  };
})(window.Pong = window.Pong || {});
