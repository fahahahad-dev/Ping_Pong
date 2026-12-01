(function (Pong) {
  const Config = Pong.Config;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function clampPaddle(paddle) {
    paddle.y = clamp(paddle.y, 5, Config.H - paddle.h - 5);
  }

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      /* ignore private-mode storage failures */
    }
  }

  function matchOver(a, b) {
    return Math.max(a, b) >= Config.WIN && Math.abs(a - b) >= 2;
  }

  function serveVelocity(paddle, direction) {
    const offset = clamp((paddle.y + paddle.h / 2 - Config.H / 2) / (Config.H / 2), -1, 1);
    const angle = offset * 0.8;
    return {
      vx: Math.cos(angle) * Config.SERVE_SPEED * direction,
      vy: Math.sin(angle) * Config.SERVE_SPEED,
    };
  }

  function start() {
    const canvas = document.getElementById("court");
    const ctx = canvas.getContext("2d");
    const messageEl = document.getElementById("message");
    const playerScoreEl = document.getElementById("player-score");
    const cpuScoreEl = document.getElementById("cpu-score");
    const playerCard = document.getElementById("player-card");
    const cpuCard = document.getElementById("cpu-card");
    const statusEl = document.getElementById("status");
    const detailEl = document.getElementById("detail");
    const lampEl = document.getElementById("lamp");
    const muteEl = document.getElementById("mute");
    const heatBars = Array.from(document.querySelectorAll("#heat i"));
    const levelButtons = Array.from(document.querySelectorAll("[data-level]"));

    const audio = Pong.createAudio();
    const effects = Pong.createEffects();
    const opponent = Pong.createOpponent();

    const player = {
      x: 24,
      y: (Config.H - Config.PLAYER_H) / 2,
      w: Config.PADDLE_W,
      h: Config.PLAYER_H,
      vy: 0,
      flash: 0,
    };
    const cpu = {
      x: Config.W - 24 - Config.PADDLE_W,
      y: (Config.H - Config.levels.normal.paddleH) / 2,
      w: Config.PADDLE_W,
      h: Config.levels.normal.paddleH,
      vy: 0,
      flash: 0,
    };
    const ball = { x: 0, y: 0, vx: 0, vy: 0, s: Config.BALL };
    const trail = [];

    let mode = "ready";
    let pausedFrom = "ready";
    let server = "player";
    let level = "normal";
    let playerScore = 0;
    let cpuScore = 0;
    let rally = 0;
    let best = Number(readStorage("pong-best-rally")) || 0;
    let serveDeadline = 0;
    let serveLeft = 0;
    let flash = 0;
    let shake = 0;

    function parkBall() {
      ball.x = (Config.W - ball.s) / 2;
      ball.y = (Config.H - ball.s) / 2;
      ball.vx = 0;
      ball.vy = 0;
    }

    function centerPaddles() {
      player.y = (Config.H - player.h) / 2;
      cpu.y = (Config.H - cpu.h) / 2;
      player.vy = 0;
      cpu.vy = 0;
    }

    function remember(rallyCount) {
      if (rallyCount <= best) return;
      best = rallyCount;
      writeStorage("pong-best-rally", String(best));
    }

    function setText(node, text) {
      if (node.textContent !== text) node.textContent = text;
    }

    function showMessage(html) {
      if (!html) {
        messageEl.hidden = true;
        messageEl.innerHTML = "";
        return;
      }
      messageEl.hidden = false;
      if (messageEl.innerHTML !== html) messageEl.innerHTML = html;
    }

    function syncMessage() {
      if (mode === "paused") {
        showMessage('PAUSED<br><span class="blink">PRESS P</span>');
        return;
      }
      if (mode === "ready") {
        showMessage('READY<br><span class="blink">PRESS SPACE</span>');
        return;
      }
      if (mode === "over") {
        const win = playerScore > cpuScore;
        showMessage((win ? "YOU WIN" : "CPU WINS") + '<br><span class="blink">SPACE REMATCH</span>');
        return;
      }
      if (mode === "serve") {
        showMessage(server === "player"
          ? 'YOUR SERVE<br><span class="blink">ARROWS + SPACE</span>'
          : 'CPU SERVE<br><span class="blink">GET READY</span>');
        return;
      }
      showMessage("");
    }

    function liveCall() {
      if (mode === "paused") return "PAUSED";
      if (mode === "over") return playerScore > cpuScore ? "YOU WIN" : "CPU WINS";
      if (mode === "ready") return "READY";
      if (playerScore === cpuScore && playerScore >= Config.WIN - 1) return "DEUCE";
      if (matchOver(playerScore + 1, cpuScore) || matchOver(playerScore, cpuScore + 1)) {
        return "MATCH POINT";
      }
      if (mode === "serve") return server === "player" ? "YOUR SERVE" : "CPU SERVE";
      if (mode === "play") return "RALLY " + pad(rally);
      return "READY";
    }

    function bump(node) {
      node.classList.remove("pop");
      void node.offsetWidth;
      node.classList.add("pop");
    }

    function syncHud() {
      setText(playerScoreEl, pad(playerScore));
      setText(cpuScoreEl, pad(cpuScore));
      playerCard.classList.toggle("lead", playerScore > cpuScore);
      cpuCard.classList.toggle("lead", cpuScore > playerScore);

      const call = liveCall();
      setText(statusEl, call);
      statusEl.classList.toggle("hot", call === "DEUCE" || call === "MATCH POINT");
      setText(detailEl, "BEST RALLY " + pad(best));

      const speed = mode === "play" ? Math.hypot(ball.vx, ball.vy) : 0;
      const lit = speed
        ? Math.round(clamp((speed - Config.SERVE_SPEED) / (Config.MAX_SPEED - Config.SERVE_SPEED), 0, 1) * heatBars.length)
        : 0;
      heatBars.forEach(function (bar, index) {
        bar.classList.toggle("on", index < lit);
      });

      let lamp = "";
      if (mode === "paused") lamp = "pause";
      else if (call === "DEUCE" || call === "MATCH POINT") lamp = "hot";
      else if (mode === "play" || mode === "serve") lamp = "live";
      lampEl.className = lamp ? "lamp " + lamp : "lamp";

      const soundOn = audio.isEnabled();
      setText(muteEl, soundOn ? "SOUND ON" : "MUTED");
      muteEl.setAttribute("aria-pressed", soundOn ? "false" : "true");
    }

    function setLevel(name) {
      const profile = Config.levels[name];
      if (!profile) return;
      level = name;
      const mid = cpu.y + cpu.h / 2;
      cpu.h = profile.paddleH;
      cpu.y = mid - cpu.h / 2;
      clampPaddle(cpu);
      opponent.setProfile(profile);
      levelButtons.forEach(function (button) {
        const on = button.dataset.level === name;
        button.classList.toggle("active", on);
        button.setAttribute("aria-pressed", on ? "true" : "false");
      });
      writeStorage("pong-level", name);
    }

    function beginServe() {
      mode = "serve";
      parkBall();
      trail.length = 0;
      const delay = server === "player" ? 1300 : 950;
      serveLeft = delay;
      serveDeadline = performance.now() + delay;
      if (server === "cpu") {
        const offset = Math.random() * 1.2 - 0.6;
        opponent.setServeTarget(Config.H / 2 + offset * (Config.H * 0.42));
      }
      syncMessage();
    }

    function launch() {
      const paddle = server === "player" ? player : cpu;
      const direction = server === "player" ? 1 : -1;
      const velocity = serveVelocity(paddle, direction);
      parkBall();
      ball.vx = velocity.vx;
      ball.vy = velocity.vy;
      rally = 0;
      trail.length = 0;
      mode = "play";
      syncMessage();
      audio.serve();
    }

    function startMatch() {
      playerScore = 0;
      cpuScore = 0;
      rally = 0;
      server = "player";
      flash = 0;
      shake = 0;
      opponent.reset();
      centerPaddles();
      audio.unlock();
      beginServe();
      syncHud();
    }

    function togglePause() {
      if (mode === "paused") {
        mode = pausedFrom;
        if (mode === "serve") serveDeadline = performance.now() + serveLeft;
        syncMessage();
        return;
      }
      if (mode !== "play" && mode !== "serve") return;
      pausedFrom = mode;
      if (mode === "serve") serveLeft = Math.max(0, serveDeadline - performance.now());
      mode = "paused";
      Pong.keys.up = false;
      Pong.keys.down = false;
      syncMessage();
    }

    function bounce(paddle, direction) {
      const ballMid = ball.y + ball.s / 2;
      const paddleMid = paddle.y + paddle.h / 2;
      const offset = clamp((ballMid - paddleMid) / (paddle.h / 2), -1, 1);
      const incoming = Math.hypot(ball.vx, ball.vy);
      const speed = Math.min(Config.MAX_SPEED, incoming * 1.065 + 9);
      let vy = offset * speed * 0.92 + paddle.vy * 0.3;
      const maxVy = speed * 0.9;
      vy = clamp(vy, -maxVy, maxVy);
      ball.vx = direction * Math.sqrt(Math.max(36, speed * speed - vy * vy));
      ball.vy = vy;
      ball.x = direction > 0 ? paddle.x + paddle.w + 1 : paddle.x - ball.s - 1;
      rally += 1;
      remember(rally);
      paddle.flash = 1;
      shake = Math.min(5.5, 2 + incoming / 90);
      effects.burst(ball.x + ball.s / 2, ballMid, Pong.speedColor(speed), 10, 170);
      audio.hit(speed, direction > 0);
    }

    function hitWall(side) {
      if (side === "top") {
        ball.y = 5;
        ball.vy = Math.abs(ball.vy);
      } else {
        ball.y = Config.H - 5 - ball.s;
        ball.vy = -Math.abs(ball.vy);
      }
      effects.burst(ball.x + ball.s / 2, ball.y + ball.s / 2, "#d8ffc8", 5, 80);
      audio.wall();
    }

    function score(by) {
      remember(rally);
      rally = 0;
      if (by === "player") playerScore += 1;
      else cpuScore += 1;
      bump(by === "player" ? playerScoreEl : cpuScoreEl);
      flash = 1;
      shake = 7;
      const goalX = by === "player" ? Config.W - 10 : 10;
      effects.burst(goalX, ball.y + ball.s / 2, by === "player" ? "#ffe08a" : "#ff8d7a", 18, 210);
      parkBall();
      trail.length = 0;

      if (matchOver(playerScore, cpuScore)) {
        mode = "over";
        audio.match(playerScore > cpuScore);
        syncMessage();
        syncHud();
        return;
      }

      audio.point(by === "player");
      server = server === "player" ? "cpu" : "player";
      beginServe();
      syncHud();
    }

    function overlaps(paddle) {
      return ball.x < paddle.x + paddle.w
        && ball.x + ball.s > paddle.x
        && ball.y < paddle.y + paddle.h
        && ball.y + ball.s > paddle.y;
    }

    function stepBall(dt) {
      const distance = Math.hypot(ball.vx, ball.vy) * dt;
      const steps = Math.max(1, Math.ceil(distance / 2));
      const slice = dt / steps;

      for (let i = 0; i < steps; i += 1) {
        ball.x += ball.vx * slice;
        ball.y += ball.vy * slice;

        if (ball.y <= 5) hitWall("top");
        else if (ball.y + ball.s >= Config.H - 5) hitWall("bottom");

        if (ball.vx < 0 && overlaps(player)) bounce(player, 1);
        else if (ball.vx > 0 && overlaps(cpu)) bounce(cpu, -1);

        if (ball.x + ball.s < 0) {
          score("cpu");
          return;
        }
        if (ball.x > Config.W) {
          score("player");
          return;
        }
      }
    }

    function update(dt) {
      const playerBefore = player.y;
      if (Pong.keys.up) player.y -= Config.PLAYER_SPEED * dt;
      if (Pong.keys.down) player.y += Config.PLAYER_SPEED * dt;
      clampPaddle(player);
      player.vy = dt > 0 ? (player.y - playerBefore) / dt : 0;

      const cpuBefore = cpu.y;
      opponent.update(dt, {
        mode: mode,
        server: server,
        player: player,
        cpu: cpu,
        ball: ball,
      });
      clampPaddle(cpu);
      cpu.vy = dt > 0 ? (cpu.y - cpuBefore) / dt : 0;

      if (mode === "serve" && performance.now() >= serveDeadline) launch();
      if (mode === "play") stepBall(dt);

      player.flash = Math.max(0, player.flash - dt * 5);
      cpu.flash = Math.max(0, cpu.flash - dt * 5);
      flash = Math.max(0, flash - dt * 1.6);
      shake *= Math.pow(0.04, dt);

      if (mode === "play") {
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 7) trail.shift();
      }
    }

    function aimVector() {
      const showing = mode === "serve" || (mode === "paused" && pausedFrom === "serve");
      if (!showing) return null;
      const paddle = server === "player" ? player : cpu;
      const direction = server === "player" ? 1 : -1;
      const velocity = serveVelocity(paddle, direction);
      return {
        x: Config.W / 2,
        y: Config.H / 2,
        vx: velocity.vx,
        vy: velocity.vy,
      };
    }

    function draw() {
      const speed = Math.hypot(ball.vx, ball.vy);
      const magnitude = shake;
      Pong.drawCourt(ctx, {
        player: player,
        cpu: cpu,
        ball: ball,
        trail: trail,
        particles: effects.list,
        aim: aimVector(),
        flash: flash,
        shakeX: magnitude ? (Math.random() - 0.5) * magnitude : 0,
        shakeY: magnitude ? (Math.random() - 0.5) * magnitude : 0,
        ballColor: mode === "play" ? Pong.speedColor(speed) : "#f4fff0",
      });
    }

    function onPress(key) {
      const name = key === " " ? " " : key.toLowerCase();
      if (name === " " || name === "p" || name === "m" || name === "r" || name === "1" || name === "2" || name === "3") {
        audio.unlock();
      }

      if (name === "1") setLevel("easy");
      if (name === "2") setLevel("normal");
      if (name === "3") setLevel("hard");
      if (name === "m") {
        audio.toggle();
        syncHud();
      }
      if (name === "p") togglePause();
      if (name === "r" && mode !== "ready") startMatch();

      if (name !== " ") return;
      if (mode === "ready" || mode === "over") startMatch();
      else if (mode === "paused") togglePause();
      else if (mode === "serve" && server === "player") launch();
    }

    levelButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setLevel(button.dataset.level);
      });
    });
    muteEl.addEventListener("click", function () {
      audio.unlock();
      audio.toggle();
      syncHud();
    });

    Pong.attachInput(onPress);
    setLevel(Config.levels[readStorage("pong-level")] ? readStorage("pong-level") : "normal");
    parkBall();
    syncMessage();
    syncHud();

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      if (mode !== "paused") {
        update(dt);
        effects.update(dt);
      }
      draw();
      syncHud();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})(window.Pong = window.Pong || {});
