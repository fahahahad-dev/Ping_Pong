(function (Pong) {
  const Config = Pong.Config;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function predictContactY(ball, seconds) {
    let y = ball.y + ball.s / 2;
    let vy = ball.vy;
    const top = 8;
    const bottom = Config.H - 8;
    const step = 1 / 50;
    let time = 0;

    while (time < seconds) {
      const dt = Math.min(step, seconds - time);
      y += vy * dt;
      if (y < top) {
        y = top + (top - y);
        vy = Math.abs(vy);
      } else if (y > bottom) {
        y = bottom - (y - bottom);
        vy = -Math.abs(vy);
      }
      time += dt;
    }

    return y;
  }

  function createOpponent() {
    let profile = Config.levels.normal;
    let aim = Config.H / 2;
    let timer = 0;
    let error = 0;
    let approaching = false;
    let serveY = Config.H / 2;

    function moveToward(cpu, centerY, dt, speed) {
      const current = cpu.y + cpu.h / 2;
      const maxStep = speed * dt;
      cpu.y += clamp(centerY - current, -maxStep, maxStep);
    }

    function desiredCenter(world) {
      const ball = world.ball;
      const cpu = world.cpu;
      if (ball.vx <= 0) return Config.H / 2;

      const timeToPaddle = (cpu.x - (ball.x + ball.s)) / ball.vx;
      if (timeToPaddle < 0) return cpu.y + cpu.h / 2;

      const horizon = Math.min(profile.lookahead, Math.max(0.02, timeToPaddle));
      let place = 0;
      if (profile.punish && timeToPaddle > 0.45) {
        const playerMid = world.player.y + world.player.h / 2;
        place = playerMid < Config.H / 2 ? 0.8 : -0.8;
      }

      return predictContactY(ball, horizon) - place * (cpu.h / 2);
    }

    return {
      setProfile: function (next) {
        profile = next;
      },
      setServeTarget: function (y) {
        serveY = y;
      },
      reset: function () {
        aim = Config.H / 2;
        timer = 0;
        error = 0;
        approaching = false;
      },
      update: function (dt, world) {
        const cpu = world.cpu;

        if (world.mode === "serve" && world.server === "cpu") {
          moveToward(cpu, serveY, dt, profile.speed);
          return;
        }

        if (world.mode !== "play" || world.ball.vx <= 0) {
          approaching = false;
          moveToward(cpu, Config.H / 2, dt, profile.speed * 0.55);
          return;
        }

        if (!approaching) {
          approaching = true;
          error = (Math.random() - 0.5) * 2 * profile.error;
          timer = profile.reaction;
        }

        timer -= dt;
        if (timer <= 0) {
          timer = profile.reaction;
          const half = cpu.h / 2;
          aim = clamp(
            desiredCenter(world) + error,
            half + 5,
            Config.H - half - 5
          );
        }

        moveToward(cpu, aim, dt, profile.speed);
      },
    };
  }

  Pong.createOpponent = createOpponent;
})(window.Pong = window.Pong || {});
