/* ============================================
 *  api.js — API client wrapping fetch
 * ============================================ */
(function () {
  'use strict';

  var API = {
    baseUrl: '',

    /**
     * Core request wrapper
     */
    request: async function (method, path, body) {
      var opts = {
        method: method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      };
      if (body !== null && body !== undefined) {
        opts.body = JSON.stringify(body);
      }

      var res = await fetch(this.baseUrl + path, opts);

      // Handle 401 — redirect to auth
      if (res.status === 401) {
        window.location.hash = '';
        var authView = document.getElementById('auth-view');
        var appView = document.getElementById('app-view');
        if (authView) authView.style.display = '';
        if (appView) appView.style.display = 'none';
        throw new Error('Session expired. Please log in again.');
      }

      var data;
      var contentType = res.headers.get('content-type') || '';
      if (contentType.indexOf('application/json') !== -1) {
        data = await res.json();
      } else {
        data = await res.text();
      }

      if (!res.ok) {
        var msg = (data && data.message) || (data && data.error) || res.statusText || 'Request failed';
        throw new Error(msg);
      }

      return data;
    },

    /* Convenience wrappers */
    get:    function (path)       { return this.request('GET', path, null); },
    post:   function (path, body) { return this.request('POST', path, body); },
    put:    function (path, body) { return this.request('PUT', path, body); },
    delete: function (path)       { return this.request('DELETE', path, null); },

    /* ---- Auth ---- */
    auth: {
      login: function (email, password) {
        return API.post('/api/auth/login', { email: email, password: password });
      },
      register: function (name, email, password) {
        return API.post('/api/auth/register', { name: name, email: email, password: password });
      },
      logout: function () {
        return API.post('/api/auth/logout', {});
      },
      me: function () {
        return API.get('/api/auth/me');
      }
    },

    /* ---- Questions ---- */
    questions: {
      list: function (filters) {
        var params = [];
        if (filters) {
          Object.keys(filters).forEach(function (k) {
            if (filters[k] && filters[k] !== 'all') {
              params.push(encodeURIComponent(k) + '=' + encodeURIComponent(filters[k]));
            }
          });
        }
        var qs = params.length ? '?' + params.join('&') : '';
        return API.get('/api/questions' + qs);
      },
      getById: function (id) {
        return API.get('/api/questions/' + id);
      },
      toggleBookmark: function (id) {
        return API.post('/api/questions/' + id + '/bookmark', {});
      },
      getBookmarks: function () {
        return API.get('/api/questions/bookmarks');
      },
      getTips: function () {
        return API.get('/api/questions/tips');
      }
    },

    /* ---- Frameworks ---- */
    frameworks: {
      list: function () {
        return API.get('/api/frameworks');
      },
      getById: function (id) {
        return API.get('/api/frameworks/' + id);
      }
    },

    /* ---- Sessions ---- */
    sessions: {
      create: function (config) {
        return API.post('/api/sessions', config);
      },
      addResponse: function (sessionId, data) {
        return API.post('/api/sessions/' + sessionId + '/responses', data);
      },
      complete: function (sessionId) {
        return API.post('/api/sessions/' + sessionId + '/complete', {});
      },
      history: function () {
        return API.get('/api/sessions');
      },
      stats: function () {
        return API.get('/api/sessions/stats');
      }
    },

    /* ---- AI ---- */
    ai: {
      getFeedback: function (data) {
        return API.post('/api/ai/feedback', data);
      }
    },

    /* ---- Admin ---- */
    admin: {
      getQuestions: function () {
        return API.get('/api/admin/questions');
      },
      createQuestion: function (data) {
        return API.post('/api/admin/questions', data);
      },
      updateQuestion: function (id, data) {
        return API.put('/api/admin/questions/' + id, data);
      },
      deleteQuestion: function (id) {
        return API.delete('/api/admin/questions/' + id);
      },
      getFrameworks: function () {
        return API.get('/api/admin/frameworks');
      },
      createFramework: function (data) {
        return API.post('/api/admin/frameworks', data);
      },
      updateFramework: function (id, data) {
        return API.put('/api/admin/frameworks/' + id, data);
      },
      deleteFramework: function (id) {
        return API.delete('/api/admin/frameworks/' + id);
      },
      getUsers: function () {
        return API.get('/api/admin/users');
      },
      updateUserRole: function (id, role) {
        return API.put('/api/admin/users/' + id + '/role', { role: role });
      },
      getStats: function () {
        return API.get('/api/admin/stats');
      }
    }
  };

  window.API = API;
})();
