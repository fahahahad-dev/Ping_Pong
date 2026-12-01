(function (Pong) {
  function createEffects() {
    const list = [];

    return {
      list: list,
      burst: function (x, y, color, count, power) {
        for (let i = 0; i < count; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = power * (0.35 + Math.random() * 0.75);
          list.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.18 + Math.random() * 0.2,
            max: 0.38,
            color: color,
            s: Math.random() < 0.4 ? 3 : 2,
          });
        }
        while (list.length > 90) list.shift();
      },
      update: function (dt) {
        if (dt <= 0) return;
        for (let i = list.length - 1; i >= 0; i -= 1) {
          const speck = list[i];
          speck.life -= dt;
          speck.x += speck.vx * dt;
          speck.y += speck.vy * dt;
          if (speck.life <= 0) list.splice(i, 1);
        }
      },
    };
  }

  Pong.createEffects = createEffects;
})(window.Pong = window.Pong || {});
