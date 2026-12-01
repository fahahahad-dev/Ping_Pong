(function (Pong) {
  const keys = { up: false, down: false };

  function attach(onPress) {
    window.addEventListener("keydown", function (event) {
      if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === " ") {
        event.preventDefault();
      }
      if (event.key === "ArrowUp") keys.up = true;
      if (event.key === "ArrowDown") keys.down = true;
      if (event.repeat) return;
      onPress(event.key);
    });

    window.addEventListener("keyup", function (event) {
      if (event.key === "ArrowUp") keys.up = false;
      if (event.key === "ArrowDown") keys.down = false;
    });

    window.addEventListener("blur", function () {
      keys.up = false;
      keys.down = false;
    });
  }

  Pong.keys = keys;
  Pong.attachInput = attach;
})(window.Pong = window.Pong || {});
