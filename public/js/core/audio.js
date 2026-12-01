(function (Pong) {
  function createAudio() {
    let ctx = null;
    let master = null;
    let enabled = true;

    try {
      enabled = localStorage.getItem("pong-muted") !== "1";
    } catch (error) {
      enabled = true;
    }

    function context() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = enabled ? 0.18 : 0;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }

    function blip(freq, duration, gainValue) {
      const audio = context();
      if (!audio || !enabled) return;
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    function sequence(notes) {
      const audio = context();
      if (!audio || !enabled) return;
      notes.forEach(function (note) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + note.at;
        osc.type = "square";
        osc.frequency.setValueAtTime(note.freq, start);
        gain.gain.setValueAtTime(0.2, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + note.dur);
        osc.connect(gain);
        gain.connect(master);
        osc.start(start);
        osc.stop(start + note.dur + 0.02);
      });
    }

    return {
      unlock: context,
      isEnabled: function () {
        return enabled;
      },
      toggle: function () {
        enabled = !enabled;
        if (master) master.gain.value = enabled ? 0.18 : 0;
        try {
          localStorage.setItem("pong-muted", enabled ? "0" : "1");
        } catch (error) {
          /* storage can be blocked; sound still toggles for this visit */
        }
        return enabled;
      },
      serve: function () {
        blip(300, 0.08, 0.16);
      },
      hit: function (speed, playerHit) {
        blip((playerHit ? 470 : 350) + Math.min(220, speed * 0.35), 0.05, 0.22);
      },
      wall: function () {
        blip(180, 0.03, 0.1);
      },
      point: function (playerScored) {
        if (playerScored) {
          sequence([
            { freq: 523, at: 0, dur: 0.08 },
            { freq: 784, at: 0.09, dur: 0.12 },
          ]);
        } else {
          sequence([
            { freq: 220, at: 0, dur: 0.11 },
            { freq: 146, at: 0.1, dur: 0.15 },
          ]);
        }
      },
      match: function (playerWon) {
        if (playerWon) {
          sequence([
            { freq: 523, at: 0, dur: 0.1 },
            { freq: 659, at: 0.12, dur: 0.1 },
            { freq: 784, at: 0.24, dur: 0.2 },
          ]);
        } else {
          sequence([
            { freq: 392, at: 0, dur: 0.12 },
            { freq: 311, at: 0.14, dur: 0.12 },
            { freq: 196, at: 0.28, dur: 0.22 },
          ]);
        }
      },
    };
  }

  Pong.createAudio = createAudio;
})(window.Pong = window.Pong || {});
