/* ============================================
 *  auth.js — Authentication UI Logic
 * ============================================ */
(function () {
  'use strict';

  var Auth = {
    init: function () {
      var loginForm = document.getElementById('login-form-el');
      var registerForm = document.getElementById('register-form-el');
      var showRegisterLink = document.getElementById('show-register');
      var showLoginLink = document.getElementById('show-login');

      if (loginForm) {
        loginForm.addEventListener('submit', this.handleLogin.bind(this));
      }
      if (registerForm) {
        registerForm.addEventListener('submit', this.handleRegister.bind(this));
      }
      if (showRegisterLink) {
        showRegisterLink.addEventListener('click', function (e) {
          e.preventDefault();
          Auth.showRegister();
        });
      }
      if (showLoginLink) {
        showLoginLink.addEventListener('click', function (e) {
          e.preventDefault();
          Auth.showLogin();
        });
      }
    },

    handleLogin: async function (e) {
      e.preventDefault();
      var emailEl = document.getElementById('login-email');
      var passwordEl = document.getElementById('login-password');
      var errorEl = document.getElementById('login-error');
      var submitBtn = e.target.querySelector('button[type="submit"]');

      if (!emailEl || !passwordEl) return;

      var email = emailEl.value.trim();
      var password = passwordEl.value;

      this.clearError(errorEl);
      this.setLoading(submitBtn, true);

      try {
        var res = await window.API.auth.login(email, password);
        if (res.success && res.data && res.data.user) {
          window.App.onAuthSuccess(res.data.user);
        } else {
          this.showError(errorEl, 'Invalid response from server');
        }
      } catch (err) {
        console.error('Login error:', err);
        this.showError(errorEl, err.message || 'Login failed. Please check your credentials.');
      } finally {
        this.setLoading(submitBtn, false);
      }
    },

    handleRegister: async function (e) {
      e.preventDefault();
      var nameEl = document.getElementById('register-name');
      var emailEl = document.getElementById('register-email');
      var passwordEl = document.getElementById('register-password');
      var confirmEl = document.getElementById('register-confirm');
      var errorEl = document.getElementById('register-error');
      var submitBtn = e.target.querySelector('button[type="submit"]');

      if (!nameEl || !emailEl || !passwordEl || !confirmEl) return;

      var name = nameEl.value.trim();
      var email = emailEl.value.trim();
      var password = passwordEl.value;
      var confirm = confirmEl.value;

      this.clearError(errorEl);

      if (password.length < 8) {
        this.showError(errorEl, 'Password must be at least 8 characters');
        return;
      }

      if (password !== confirm) {
        this.showError(errorEl, 'Passwords do not match');
        return;
      }

      this.setLoading(submitBtn, true);

      try {
        var res = await window.API.auth.register(name, email, password);
        if (res.success && res.data && res.data.user) {
          window.App.onAuthSuccess(res.data.user);
        } else {
          this.showError(errorEl, 'Invalid response from server');
        }
      } catch (err) {
        console.error('Registration error:', err);
        this.showError(errorEl, err.message || 'Registration failed.');
      } finally {
        this.setLoading(submitBtn, false);
      }
    },

    showLogin: function () {
      var loginWrapper = document.getElementById('login-form');
      var registerWrapper = document.getElementById('register-form');
      if (loginWrapper) loginWrapper.style.display = '';
      if (registerWrapper) registerWrapper.style.display = 'none';
      
      // Clear inputs and errors
      var loginError = document.getElementById('login-error');
      this.clearError(loginError);
      var form = document.getElementById('login-form-el');
      if (form) form.reset();
    },

    showRegister: function () {
      var loginWrapper = document.getElementById('login-form');
      var registerWrapper = document.getElementById('register-form');
      if (loginWrapper) loginWrapper.style.display = 'none';
      if (registerWrapper) registerWrapper.style.display = '';
      
      // Clear inputs and errors
      var registerError = document.getElementById('register-error');
      this.clearError(registerError);
      var form = document.getElementById('register-form-el');
      if (form) form.reset();
    },

    showError: function (el, msg) {
      if (!el) return;
      el.textContent = msg;
      el.style.display = '';
    },

    clearError: function (el) {
      if (!el) return;
      el.textContent = '';
      el.style.display = 'none';
    },

    setLoading: function (btn, isLoading) {
      if (!btn) return;
      var textEl = btn.querySelector('.btn-text');
      var loaderEl = btn.querySelector('.btn-loader');
      
      if (isLoading) {
        btn.disabled = true;
        if (textEl) textEl.style.opacity = '0.5';
        if (loaderEl) loaderEl.style.display = '';
      } else {
        btn.disabled = false;
        if (textEl) textEl.style.opacity = '1';
        if (loaderEl) loaderEl.style.display = 'none';
      }
    }
  };

  window.Auth = Auth;
})();
