/* ============================================
 *  app.js — Core SPA App Controller
 * ============================================ */
(function () {
  'use strict';

  var App = {
    currentUser: null,
    currentView: 'dashboard',

    init: async function () {
      this.setupGlobalListeners();
      
      try {
        // Check if user is already logged in
        var res = await window.API.auth.me();
        if (res.success && res.data && res.data.user) {
          this.onAuthSuccess(res.data.user);
        } else {
          this.showAuthScreen();
        }
      } catch (err) {
        // User not logged in, show auth screens
        this.showAuthScreen();
      } finally {
        this.hideLoadingScreen();
      }
    },

    onAuthSuccess: function (user) {
      this.currentUser = user;

      // 1. Setup UI displays
      var authView = document.getElementById('auth-view');
      var appView = document.getElementById('app-view');
      if (authView) authView.style.display = 'none';
      if (appView) appView.style.display = '';

      // Update user details in header / footer
      var userNameEl = document.getElementById('user-name');
      var userRoleEl = document.getElementById('user-role');
      var avatarEl = document.getElementById('user-avatar');
      
      if (userNameEl) userNameEl.textContent = user.name;
      if (userRoleEl) {
        userRoleEl.textContent = user.role === 'admin' ? 'Administrator' : 'Standard Member';
      }
      if (avatarEl) {
        // Initials
        var initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        avatarEl.textContent = initials || 'U';
      }

      // 2. Initialize submodules
      window.Auth.init();
      window.Study.init();
      window.Interview.init();
      window.Scoring.init();
      window.Admin.init();
      window.Canvas.init();

      // 3. Set up Router & Navigation
      this.setupNavigation();

      // Check current hash or navigate to dashboard
      var initialHash = window.location.hash.replace('#', '') || 'dashboard';
      this.navigate(initialHash);
    },

    showAuthScreen: function () {
      var authView = document.getElementById('auth-view');
      var appView = document.getElementById('app-view');
      if (authView) authView.style.display = '';
      if (appView) appView.style.display = 'none';
      
      window.Auth.init();
      window.Auth.showLogin();
    },

    setupNavigation: function () {
      var self = this;

      // Sidebar links
      var navItems = document.querySelectorAll('.sidebar-nav .nav-item');
      navItems.forEach(function (item) {
        item.addEventListener('click', function (e) {
          e.preventDefault();
          var targetView = item.dataset.view;
          if (targetView) self.navigate(targetView);
        });
      });

      // Mobile nav links
      var mobileNavItems = document.querySelectorAll('.mobile-nav .mobile-nav-item');
      mobileNavItems.forEach(function (item) {
        item.addEventListener('click', function (e) {
          e.preventDefault();
          var targetView = item.dataset.view;
          if (targetView) self.navigate(targetView);
        });
      });

      // Browser back/forward support using hashchange
      window.addEventListener('hashchange', function () {
        var view = window.location.hash.replace('#', '') || 'dashboard';
        if (self.currentUser && view !== self.currentView) {
          self.navigate(view);
        }
      });
    },

    navigate: function (viewName) {
      if (!this.currentUser) return;
      this.currentView = viewName;
      
      // Update URL hash
      window.location.hash = viewName;

      // Hide all content views, show targeted one
      var views = document.querySelectorAll('main .content-view');
      views.forEach(function (v) {
        v.classList.remove('active');
      });

      var activeView = document.getElementById('view-' + viewName);
      if (activeView) {
        activeView.classList.add('active');
      }

      // Update Navigation Active State
      var navItems = document.querySelectorAll('.sidebar-nav .nav-item, .mobile-nav .mobile-nav-item');
      navItems.forEach(function (item) {
        if (item.dataset.view === viewName) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });

      // Lazy load view-specific data
      this.loadViewData(viewName);
    },

    loadViewData: function (viewName) {
      switch (viewName) {
        case 'dashboard':
          this.loadDashboardData();
          break;
        case 'study-frameworks':
          window.Study.renderFrameworks();
          break;
        case 'study-questions':
          window.Study.renderQuestions();
          break;
        case 'study-tips':
          window.Study.renderTips();
          break;
        case 'learning-roadmap':
          window.Study.renderRoadmap();
          break;
        case 'case-canvas':
          window.Canvas.updateSVG();
          break;
        case 'session-history':
          this.loadHistoryAndStats();
          break;
        case 'admin-questions':
          window.Admin.loadQuestions();
          break;
        case 'admin-frameworks':
          window.Admin.loadFrameworks();
          break;
        case 'admin-users':
          window.Admin.loadUsers();
          break;
      }
    },

    loadDashboardData: async function () {
      this.updateGreeting();
      
      try {
        var res = await window.API.sessions.stats();
        if (res.success && res.data) {
          var stats = res.data;
          
          var sessCount = document.getElementById('stat-sessions');
          var qCount = document.getElementById('stat-questions-practiced');
          var avgScore = document.getElementById('stat-avg-score');
          var streak = document.getElementById('stat-streak');

          if (sessCount) sessCount.textContent = stats.totalSessions;
          if (qCount) qCount.textContent = stats.totalQuestions;
          if (avgScore) avgScore.textContent = stats.totalSessions > 0 ? stats.avgOverall : '—';
          if (streak) streak.textContent = stats.streak;

          // Render Chart
          window.Scoring.renderResultsChart(stats.trend);
        }

        // Load recent sessions list
        var historyRes = await window.API.sessions.history();
        if (historyRes.success && historyRes.data && historyRes.data.sessions) {
          this.renderRecentSessions(historyRes.data.sessions);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      }
    },

    renderRecentSessions: function (sessions) {
      var container = document.getElementById('recent-sessions');
      if (!container) return;

      if (sessions.length === 0) {
        container.innerHTML = '<p class="empty-state">No sessions yet. Start a mock interview to begin tracking your progress!</p>';
        return;
      }

      var self = this;
      var listHtml = '<div style="display:flex; flex-direction:column; gap:var(--space-2);">';
      
      sessions.slice(0, 5).forEach(function (s) {
        var dateFormatted = new Date(s.completed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        var score = parseFloat(s.avg_score.toFixed(1));
        var label = s.type === 'mixed' ? 'Mixed Case' : (s.type === 'pm' ? 'PM Interview' : 'Consulting Case');
        
        listHtml += `
          <div class="session-entry">
            <div class="session-entry-info">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0; color:var(--text-muted);"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>
              <div>
                <strong style="display:block; font-size:0.875rem;">${label}</strong>
                <span class="text-xs text-muted">${dateFormatted} • ${s.difficulty.toUpperCase()}</span>
              </div>
            </div>
            <div class="session-entry-score text-accent">${score} <span style="font-size:0.7rem; font-weight:normal; color:var(--text-muted);">/ 5</span></div>
          </div>
        `;
      });

      listHtml += '</div>';
      container.innerHTML = listHtml;
    },

    loadHistoryAndStats: async function () {
      var grid = document.getElementById('history-stats-grid');
      var list = document.getElementById('history-list');
      
      try {
        var res = await window.API.sessions.stats();
        if (res.success && res.data && grid) {
          var stats = res.data;
          
          grid.innerHTML = `
            <div class="stat-card stat-card-primary">
              <div class="stat-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>
              </div>
              <div class="stat-info">
                <span class="stat-value">${stats.totalSessions}</span>
                <span class="stat-label">Total Sessions</span>
              </div>
            </div>
            <div class="stat-card stat-card-success">
              <div class="stat-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              </div>
              <div class="stat-info">
                <span class="stat-value">${stats.totalSessions > 0 ? stats.avgOverall : '—'}</span>
                <span class="stat-label">Average Score</span>
              </div>
            </div>
            <div class="stat-card stat-card-warning">
              <div class="stat-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/><path d="M12 6v6l4 2"/></svg>
              </div>
              <div class="stat-info">
                <span class="stat-value">${stats.streak} Days</span>
                <span class="stat-label">Daily Streak</span>
              </div>
            </div>
          `;
        }

        var historyRes = await window.API.sessions.history();
        if (historyRes.success && historyRes.data && historyRes.data.sessions && list) {
          var sessions = historyRes.data.sessions;
          if (sessions.length === 0) {
            list.innerHTML = '<p class="empty-state">No sessions recorded yet. Start your first mock interview!</p>';
            return;
          }

          list.innerHTML = '';
          sessions.forEach(function (s) {
            var entry = document.createElement('div');
            entry.className = 'history-entry';
            
            var dateFormatted = new Date(s.completed_at).toLocaleDateString(undefined, { 
              month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });
            var score = parseFloat(s.avg_score.toFixed(1));
            var typeLabel = s.type === 'mixed' ? 'Mixed PM & Consulting' : (s.type === 'pm' ? 'Product Manager' : 'Management Consulting');
            
            entry.innerHTML = `
              <div class="history-entry-info">
                <span class="history-entry-title">${typeLabel} Session</span>
                <span class="history-entry-meta">${dateFormatted} • ${s.difficulty.toUpperCase()} • ${s.total_questions} Questions</span>
              </div>
              <span class="history-entry-score">${score} <span style="font-size:0.75rem; font-weight:normal; color:var(--text-muted);">/ 5</span></span>
            `;

            list.appendChild(entry);
          });
        }
      } catch (err) {
        console.error('Failed to load stats history:', err);
      }
    },

    updateGreeting: function () {
      var greetingEl = document.getElementById('dashboard-greeting');
      if (!greetingEl || !this.currentUser) return;

      var hour = new Date().getHours();
      var greeting = 'Good evening';
      
      if (hour >= 5 && hour < 12) {
        greeting = 'Good morning';
      } else if (hour >= 12 && hour < 17) {
        greeting = 'Good afternoon';
      }

      var firstName = this.currentUser.name.split(' ')[0];
      greetingEl.textContent = greeting + ', ' + firstName;
    },

    setupGlobalListeners: function () {
      var self = this;

      // Logout trigger
      var logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function (e) {
          e.preventDefault();
          self.handleLogout();
        });
      }

      // Close modals on Escape key
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          var modals = document.querySelectorAll('.modal');
          modals.forEach(m => m.style.display = 'none');
          
          var confirmOverlay = document.querySelector('.confirm-overlay');
          if (confirmOverlay) confirmOverlay.remove();
        }
      });

      // Quick actions triggers on dashboard
      document.body.addEventListener('click', function (e) {
        var target = e.target.closest('.quick-action-btn');
        if (!target) return;
        
        var action = target.dataset.action;
        switch (action) {
          case 'start-interview':
            self.navigate('interview-setup');
            break;
          case 'random-question':
            self.navigate('study-questions');
            // Select random question from list and open it
            setTimeout(function () {
              if (window.Study.questionsData.length > 0) {
                var randomIdx = Math.floor(Math.random() * window.Study.questionsData.length);
                window.Study.openQuestionModal(window.Study.questionsData[randomIdx]);
              }
            }, 100);
            break;
          case 'browse-frameworks':
            self.navigate('study-frameworks');
            break;
        }
      });
    },

    showToast: function (message, type) {
      var container = document.getElementById('toast-container');
      if (!container) return;

      var toast = document.createElement('div');
      toast.className = 'toast toast-' + (type || 'success');
      
      var iconSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>';
      if (type === 'error') iconSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      else if (type === 'warning') iconSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
      else if (type === 'info') iconSvg = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

      toast.innerHTML = `<span class="toast-icon">${iconSvg}</span> <span>${message}</span>`;
      container.appendChild(toast);

      // Fade out and remove
      setTimeout(function () {
        toast.classList.add('fade-out');
        setTimeout(function () {
          toast.remove();
        }, 300);
      }, 3000);
    },

    handleLogout: async function () {
      try {
        await window.API.auth.logout();
      } catch (err) {
        console.error('Logout error:', err);
      } finally {
        this.currentUser = null;
        window.location.hash = '';
        this.showAuthScreen();
      }
    },

    hideLoadingScreen: function () {
      var loader = document.getElementById('loading-screen');
      if (!loader) return;
      
      loader.classList.add('fade-out');
      setTimeout(function () {
        loader.style.display = 'none';
      }, 500);
    }
  };

  window.App = App;

  // Initialize once DOM is ready
  document.addEventListener('DOMContentLoaded', function () {
    window.App.init();
  });
})();
