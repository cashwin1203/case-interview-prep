/* ============================================
 *  storage.js — LocalStorage wrapper
 *  Offline caching & user preferences
 * ============================================ */
(function () {
  'use strict';

  var PREFIX = 'caseprep_';

  var Storage = {
    /* ---- Core CRUD ---- */
    get: function (key) {
      try {
        var raw = localStorage.getItem(PREFIX + key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        console.warn('[Storage] get error:', e);
        return null;
      }
    },

    set: function (key, value) {
      try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value));
      } catch (e) {
        console.warn('[Storage] set error:', e);
      }
    },

    remove: function (key) {
      try {
        localStorage.removeItem(PREFIX + key);
      } catch (e) {
        console.warn('[Storage] remove error:', e);
      }
    },

    clear: function () {
      try {
        var keysToRemove = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) keysToRemove.push(k);
        }
        keysToRemove.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {
        console.warn('[Storage] clear error:', e);
      }
    },

    /* ---- Cache with TTL ---- */
    cacheData: function (key, data) {
      this.set('cache_' + key, { data: data, timestamp: Date.now() });
    },

    getCachedData: function (key, maxAge) {
      if (maxAge === undefined) maxAge = 3600000; // 1 hour
      var cached = this.get('cache_' + key);
      if (!cached) return null;
      if (Date.now() - cached.timestamp > maxAge) {
        this.remove('cache_' + key);
        return null;
      }
      return cached.data;
    },

    /* ---- Preferences ---- */
    getPreferences: function () {
      var defaults = {
        sidebarCollapsed: false,
        lastView: 'dashboard',
        interviewDefaults: {
          type: 'mixed',
          difficulty: 'medium',
          count: 5,
          timePerQuestion: 300
        }
      };
      var stored = this.get('preferences');
      if (!stored) return defaults;
      // Merge to fill any missing keys
      return {
        sidebarCollapsed: stored.sidebarCollapsed !== undefined ? stored.sidebarCollapsed : defaults.sidebarCollapsed,
        lastView: stored.lastView || defaults.lastView,
        interviewDefaults: Object.assign({}, defaults.interviewDefaults, stored.interviewDefaults || {})
      };
    },

    setPreference: function (key, value) {
      var prefs = this.getPreferences();
      prefs[key] = value;
      this.set('preferences', prefs);
    }
  };

  window.Storage = Storage;
})();
