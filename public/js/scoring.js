/* ============================================
 *  scoring.js — Scoring, Evaluation, Charts
 * ============================================ */
(function () {
  'use strict';

  var Scoring = {
    init: function () {
      this.setupStarRatings();
    },

    setupStarRatings: function () {
      var self = this;
      var starGroups = document.querySelectorAll('.star-rating');
      
      starGroups.forEach(function (group) {
        var stars = group.querySelectorAll('.star');
        
        stars.forEach(function (star) {
          // Click handler
          star.addEventListener('click', function () {
            var value = parseInt(star.dataset.value);
            self.handleStarClick(group, value);
          });

          // Hover handler
          star.addEventListener('mouseenter', function () {
            var value = parseInt(star.dataset.value);
            stars.forEach(function (s) {
              var val = parseInt(s.dataset.value);
              if (val <= value) {
                s.classList.add('hovered');
              } else {
                s.classList.remove('hovered');
              }
            });
          });
        });

        // Reset hover on mouse leave
        group.addEventListener('mouseleave', function () {
          stars.forEach(function (s) {
            s.classList.remove('hovered');
          });
        });
      });
    },

    handleStarClick: function (group, value) {
      var stars = group.querySelectorAll('.star');
      var labelId = 'score-' + group.dataset.field + '-label';
      var label = document.getElementById(labelId);

      group.dataset.score = value;

      stars.forEach(function (s) {
        var val = parseInt(s.dataset.value);
        if (val <= value) {
          s.classList.add('filled');
        } else {
          s.classList.remove('filled');
        }
      });

      if (label) {
        label.textContent = this.getScoreText(value);
      }
    },

    getScoreText: function (value) {
      switch (value) {
        case 1: return 'Poor';
        case 2: return 'Fair';
        case 3: return 'Good';
        case 4: return 'Very Good';
        case 5: return 'Excellent';
        default: return 'Not rated';
      }
    },

    getScores: function () {
      var scores = {};
      var starGroups = document.querySelectorAll('.star-rating');
      
      starGroups.forEach(function (group) {
        var score = parseInt(group.dataset.score || 0);
        scores[group.dataset.field] = score;
      });

      return scores;
    },

    resetScores: function () {
      var starGroups = document.querySelectorAll('.star-rating');
      starGroups.forEach(function (group) {
        group.dataset.score = '0';
        var stars = group.querySelectorAll('.star');
        stars.forEach(function (s) {
          s.classList.remove('filled', 'hovered');
        });
        
        var labelId = 'score-' + group.dataset.field + '-label';
        var label = document.getElementById(labelId);
        if (label) {
          label.textContent = 'Not rated';
        }
      });
    },

    calculateOverall: function (scores) {
      // Weighted average: Structure (30%), Analysis (30%), Communication (20%), Creativity (20%)
      var structure = scores.structure || 0;
      var analysis = scores.analysis || 0;
      var communication = scores.communication || 0;
      var creativity = scores.creativity || 0;

      var overall = (structure * 0.3) + (analysis * 0.3) + (communication * 0.2) + (creativity * 0.2);
      return parseFloat(overall.toFixed(1));
    },

    animateScoreRing: function (element, score, maxScore) {
      if (!element) return;
      
      // Circumference of r=54 circle is 339.292
      var circumference = 339.292;
      var ratio = score / maxScore;
      var offset = circumference * (1 - ratio);
      
      element.style.strokeDasharray = circumference;
      element.style.strokeDashoffset = circumference;
      
      // Stagger animation slightly
      setTimeout(function () {
        element.style.strokeDashoffset = offset;
      }, 100);
    },

    animateBreakdownBar: function (element, score, maxScore) {
      if (!element) return;
      var percentage = (score / maxScore) * 100;
      element.style.width = '0%';
      
      setTimeout(function () {
        element.style.width = percentage + '%';
      }, 200);
    },

    // ==========================================
    // CHART RENDERING (CSS-based)
    // ==========================================

    renderResultsChart: function (sessions) {
      var chartContainer = document.getElementById('recent-performance');
      if (!chartContainer) return;

      if (!sessions || sessions.length === 0) {
        chartContainer.innerHTML = '<p class="empty-state">Complete your first mock interview to see performance trends!</p>';
        return;
      }

      // Reverse list to display chronologically from left to right
      var trendData = sessions.slice(0, 7).reverse();

      var chartHtml = '<div style="display: flex; align-items: flex-end; justify-content: space-around; width: 100%; height: 120px; padding-top: var(--space-4);">';
      
      trendData.forEach(function (s, idx) {
        // Average score is 1-5 scale. Map to percentage.
        var scorePercentage = (s.avg_score / 5) * 100;
        var displayScore = parseFloat(s.avg_score.toFixed(1));
        var formattedDate = new Date(s.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        
        // Highlight last bar
        var barColor = idx === trendData.length - 1 ? 'var(--accent-gradient)' : 'rgba(99, 102, 241, 0.4)';
        
        chartHtml += `
          <div style="display: flex; flex-direction: column; align-items: center; flex: 1; max-width: 40px; height: 100%; justify-content: flex-end;">
            <span class="text-xs text-muted" style="margin-bottom: var(--space-1); font-weight: 600;">${displayScore}</span>
            <div style="width: 16px; height: ${scorePercentage}%; background: ${barColor}; border-radius: var(--radius-sm) var(--radius-sm) 0 0; transition: height 0.5s ease-out;" title="Score: ${displayScore} (${s.type.toUpperCase()})"></div>
            <span class="text-xs text-muted" style="margin-top: var(--space-2); font-size: 0.65rem; white-space: nowrap;">${formattedDate}</span>
          </div>
        `;
      });

      chartHtml += '</div>';
      chartContainer.innerHTML = chartHtml;
    }
  };

  window.Scoring = Scoring;
})();
