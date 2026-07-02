/* ============================================
 *  timer.js — Countdown Timer Logic
 * ============================================ */
(function () {
  'use strict';

  var Timer = {
    totalSeconds: 0,
    remainingSeconds: 0,
    interval: null,
    isPaused: false,
    onComplete: null,
    
    start: function (seconds, onCompleteCb) {
      this.reset();
      this.totalSeconds = seconds;
      this.remainingSeconds = seconds;
      this.onComplete = onCompleteCb;
      this.isPaused = false;

      this.updateDisplay();

      // Start tick interval
      var self = this;
      this.interval = setInterval(function () {
        self.tick();
      }, 1000);
    },

    pause: function () {
      var pauseBtn = document.getElementById('timer-pause-btn');
      if (this.isPaused) {
        this.isPaused = false;
        if (pauseBtn) pauseBtn.textContent = '⏸️ Pause';
      } else {
        this.isPaused = true;
        if (pauseBtn) pauseBtn.textContent = '▶️ Resume';
      }
    },

    stop: function () {
      var elapsed = this.getElapsed();
      this.reset();
      return elapsed;
    },

    tick: function () {
      if (this.isPaused) return;

      this.remainingSeconds--;
      this.updateDisplay();

      if (this.remainingSeconds <= 0) {
        this.stop();
        if (this.onComplete) {
          this.onComplete();
        }
      }
    },

    updateDisplay: function () {
      var timerText = document.getElementById('timer-text');
      var timerCircle = document.getElementById('timer-circle');

      if (!timerText) return;

      var minutes = Math.floor(this.remainingSeconds / 60);
      var seconds = this.remainingSeconds % 60;
      
      // Zero-pad seconds
      var displaySeconds = seconds < 10 ? '0' + seconds : seconds;
      timerText.textContent = minutes + ':' + displaySeconds;

      // Animate SVG circle stroke
      // Circumference = 2 * PI * 54 = 339.292
      var circumference = 339.292;
      if (timerCircle) {
        var ratio = this.remainingSeconds / this.totalSeconds;
        var offset = circumference * (1 - ratio);
        timerCircle.style.strokeDashoffset = offset;
        
        // Add color alerts
        if (this.remainingSeconds < 10) {
          timerCircle.classList.remove('warning');
          timerCircle.classList.add('danger');
          timerText.classList.remove('warning');
          timerText.classList.add('danger');
        } else if (this.remainingSeconds < 30) {
          timerCircle.classList.remove('danger');
          timerCircle.classList.add('warning');
          timerText.classList.remove('danger');
          timerText.classList.add('warning');
        } else {
          timerCircle.classList.remove('warning', 'danger');
          timerText.classList.remove('warning', 'danger');
        }
      }
    },

    getElapsed: function () {
      return this.totalSeconds - this.remainingSeconds;
    },

    reset: function () {
      if (this.interval) {
        clearInterval(this.interval);
        this.interval = null;
      }
      this.totalSeconds = 0;
      this.remainingSeconds = 0;
      this.isPaused = false;
      
      var pauseBtn = document.getElementById('timer-pause-btn');
      if (pauseBtn) pauseBtn.textContent = '⏸️ Pause';

      var timerText = document.getElementById('timer-text');
      var timerCircle = document.getElementById('timer-circle');
      if (timerText) {
        timerText.textContent = '0:00';
        timerText.classList.remove('warning', 'danger');
      }
      if (timerCircle) {
        timerCircle.style.strokeDashoffset = 0;
        timerCircle.classList.remove('warning', 'danger');
      }
    }
  };

  window.Timer = Timer;
})();
