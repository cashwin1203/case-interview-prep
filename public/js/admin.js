/* ============================================
 *  admin.js — Admin CMS Controls
 * ============================================ */
(function () {
  'use strict';

  var Admin = {
    init: function () {
      if (!window.App.currentUser || window.App.currentUser.role !== 'admin') {
        var adminNav = document.getElementById('admin-nav-section');
        if (adminNav) adminNav.style.display = 'none';
        return;
      }

      // Show Admin Sidebar nav
      var adminNav = document.getElementById('admin-nav-section');
      if (adminNav) adminNav.style.display = '';

      this.setupEventListeners();
    },

    setupEventListeners: function () {
      var self = this;

      // Add buttons
      var addQBtn = document.getElementById('admin-add-question-btn');
      var addFwBtn = document.getElementById('admin-add-framework-btn');
      if (addQBtn) {
        addQBtn.addEventListener('click', function () {
          self.openQuestionForm(null);
        });
      }
      if (addFwBtn) {
        addFwBtn.addEventListener('click', function () {
          self.openFrameworkForm(null);
        });
      }

      // Modal Close
      var modalClose = document.getElementById('admin-modal-close');
      var adminModal = document.getElementById('admin-modal');
      if (modalClose) {
        modalClose.addEventListener('click', function () {
          if (adminModal) adminModal.style.display = 'none';
        });
      }
      if (adminModal) {
        adminModal.querySelector('.modal-overlay').addEventListener('click', function () {
          adminModal.style.display = 'none';
        });
      }
    },

    // ==========================================
    // QUESTIONS CMS
    // ==========================================

    loadQuestions: async function () {
      try {
        var res = await window.API.admin.getQuestions();
        if (res.success && res.data && res.data.questions) {
          this.renderQuestionsTable(res.data.questions);
        }
      } catch (err) {
        console.error('Admin load questions error:', err);
        window.App.showToast('Failed to load admin questions', 'error');
      }
    },

    renderQuestionsTable: function (questions) {
      var container = document.getElementById('admin-questions-table');
      if (!container) return;

      if (questions.length === 0) {
        container.innerHTML = '<div class="empty-state">No questions found. Add one to get started.</div>';
        return;
      }

      var self = this;
      var tableHtml = `
        <div class="admin-table-wrapper">
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Type</th>
                <th>Category</th>
                <th>Diff</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
      `;

      questions.forEach(function (q) {
        var statusBadge = q.is_active 
          ? '<span class="status-active">Active</span>' 
          : '<span class="status-inactive">Inactive</span>';
        
        var catFormatted = window.Study.formatCategory(q.category);
        
        tableHtml += `
          <tr data-id="${q.id}">
            <td style="font-family:monospace; font-size:0.75rem;">${q.id}</td>
            <td class="truncate" style="font-weight:600;" title="${q.title}">${q.title}</td>
            <td style="text-transform:uppercase; font-size:0.75rem;">${q.type}</td>
            <td>${catFormatted}</td>
            <td><span class="badge badge-difficulty" data-difficulty="${q.difficulty}">${q.difficulty.toUpperCase()}</span></td>
            <td>${statusBadge}</td>
            <td class="actions">
              <button class="btn btn-ghost btn-sm edit-q-btn">✏️ Edit</button>
              <button class="btn btn-ghost btn-sm delete-q-btn" style="color:var(--error);">${q.is_active ? '🗑️ Disable' : '♻️ Enable'}</button>
            </td>
          </tr>
        `;
      });

      tableHtml += '</tbody></table></div>';
      container.innerHTML = tableHtml;

      // Event bindings
      container.querySelectorAll('.edit-q-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var row = e.target.closest('tr');
          var id = row.dataset.id;
          var q = questions.find(item => item.id === id);
          self.openQuestionForm(q);
        });
      });

      container.querySelectorAll('.delete-q-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var row = e.target.closest('tr');
          var id = row.dataset.id;
          var q = questions.find(item => item.id === id);
          
          if (q.is_active) {
            self.showConfirm('Deactivate this question? It will no longer show up in user study pools.', async function () {
              try {
                var res = await window.API.admin.deleteQuestion(id);
                if (res.success) {
                  window.App.showToast('Question deactivated successfully', 'success');
                  self.loadQuestions();
                  // Also reload user-facing lists
                  window.Study.loadQuestions();
                }
              } catch (err) {
                window.App.showToast(err.message || 'Deactivation failed', 'error');
              }
            });
          } else {
            self.reactivateQuestion(q);
          }
        });
      });
    },

    reactivateQuestion: async function (q) {
      try {
        var updated = { ...q, is_active: 1 };
        var res = await window.API.admin.updateQuestion(q.id, updated);
        if (res.success) {
          window.App.showToast('Question reactivated successfully', 'success');
          this.loadQuestions();
          window.Study.loadQuestions();
        }
      } catch (err) {
        window.App.showToast(err.message || 'Reactivation failed', 'error');
      }
    },

    openQuestionForm: function (q) {
      var modal = document.getElementById('admin-modal');
      var body = document.getElementById('admin-modal-body');
      if (!modal || !body) return;

      var isEdit = !!q;
      var title = isEdit ? 'Edit Question' : 'Create Question';

      body.innerHTML = `
        <div class="framework-detail-header" style="margin-bottom: var(--space-5);">
          <h2>${title}</h2>
          <p class="text-secondary">${isEdit ? 'Update details for ' + q.id : 'Add a new case or study question'}</p>
        </div>

        <form id="admin-question-form" class="admin-form">
          <div class="form-row">
            <div class="form-group">
              <label for="qform-id">Question ID (Unique string slug)</label>
              <input type="text" id="qform-id" placeholder="e.g. pm-design-005" required ${isEdit ? 'disabled' : ''} value="${isEdit ? q.id : ''}">
            </div>
            <div class="form-group">
              <label for="qform-title">Short Title</label>
              <input type="text" id="qform-title" placeholder="e.g. Design a Smart Fridge" required value="${isEdit ? q.title : ''}">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="qform-type">Type</label>
              <select id="qform-type" class="select-input" required>
                <option value="pm" ${isEdit && q.type === 'pm' ? 'selected' : ''}>Product Manager (PM)</option>
                <option value="consulting" ${isEdit && q.type === 'consulting' ? 'selected' : ''}>Consulting Case</option>
              </select>
            </div>
            <div class="form-group">
              <label for="qform-difficulty">Difficulty</label>
              <select id="qform-difficulty" class="select-input" required>
                <option value="easy" ${isEdit && q.difficulty === 'easy' ? 'selected' : ''}>Easy</option>
                <option value="medium" ${isEdit && q.difficulty === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="hard" ${isEdit && q.difficulty === 'hard' ? 'selected' : ''}>Hard</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="qform-category">Category</label>
              <select id="qform-category" class="select-input" required>
                <option value="product-design" ${isEdit && q.category === 'product-design' ? 'selected' : ''}>Product Design</option>
                <option value="estimation" ${isEdit && q.category === 'estimation' ? 'selected' : ''}>Estimation / Market Sizing</option>
                <option value="strategy" ${isEdit && q.category === 'strategy' ? 'selected' : ''}>Strategy</option>
                <option value="metrics" ${isEdit && q.category === 'metrics' ? 'selected' : ''}>Metrics & Analytics</option>
                <option value="behavioral" ${isEdit && q.category === 'behavioral' ? 'selected' : ''}>Behavioral</option>
                <option value="profitability" ${isEdit && q.category === 'profitability' ? 'selected' : ''}>Profitability</option>
                <option value="market-entry" ${isEdit && q.category === 'market-entry' ? 'selected' : ''}>Market Entry</option>
                <option value="pricing" ${isEdit && q.category === 'pricing' ? 'selected' : ''}>Pricing</option>
                <option value="growth" ${isEdit && q.category === 'growth' ? 'selected' : ''}>Growth & Retention</option>
                <option value="execution" ${isEdit && q.category === 'execution' ? 'selected' : ''}>Execution / Launch</option>
                <option value="mergers" ${isEdit && q.category === 'mergers' ? 'selected' : ''}>Mergers & Acquisitions</option>
              </select>
            </div>
            <div class="form-group">
              <label for="qform-subcategory">Subcategory (Optional)</label>
              <input type="text" id="qform-subcategory" placeholder="e.g. new-product" value="${isEdit ? q.subcategory || '' : ''}">
            </div>
          </div>

          <div class="form-group">
            <label for="qform-prompt">Interviewer Prompt</label>
            <textarea id="qform-prompt" placeholder="The question details the interviewer asks..." required style="min-height:80px;">${isEdit ? q.prompt : ''}</textarea>
          </div>

          <div class="form-group">
            <label for="qform-ideal">Ideal Solution Walkthrough (Markdown supported)</label>
            <textarea id="qform-ideal" placeholder="Detailed structural answer guide..." required style="min-height:160px;">${isEdit ? q.ideal_answer : ''}</textarea>
          </div>

          <hr style="border-color:var(--border); margin: var(--space-4) 0;"/>
          <h4 style="margin-bottom:var(--space-2);">Arrays Fields (JSON formats)</h4>
          <p class="text-secondary" style="font-size:0.75rem; margin-bottom:var(--space-4);">Enter array strings in valid JSON arrays: e.g. ["Item 1", "Item 2"]</p>

          <div class="form-row">
            <div class="form-group">
              <label for="qform-company">Company Tags</label>
              <textarea id="qform-company" class="json-editor" placeholder='["Google", "Meta"]'>${isEdit ? JSON.stringify(q.company_tags || []) : '[]'}</textarea>
            </div>
            <div class="form-group">
              <label for="qform-frameworks">Linked Frameworks IDs</label>
              <textarea id="qform-frameworks" class="json-editor" placeholder='["jtbd", "4ps"]'>${isEdit ? JSON.stringify(q.frameworks || []) : '[]'}</textarea>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="qform-pitfalls">Common Pitfalls</label>
              <textarea id="qform-pitfalls" class="json-editor" placeholder='["Not asking clarifying questions", "Jumping to solutions"]'>${isEdit ? JSON.stringify(q.pitfalls || []) : '[]'}</textarea>
            </div>
            <div class="form-group">
              <label for="qform-criteria">Evaluation Criteria</label>
              <textarea id="qform-criteria" class="json-editor" placeholder='["Structured approach", "Empathy"]'>${isEdit ? JSON.stringify(q.evaluation_criteria || []) : '[]'}</textarea>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="qform-steps">Key Steps to Solve</label>
              <textarea id="qform-steps" class="json-editor" placeholder='["Identify users", "Prioritize metrics"]'>${isEdit ? JSON.stringify(q.key_steps || []) : '[]'}</textarea>
            </div>
            <div class="form-group">
              <label for="qform-followups">Follow-up Questions</label>
              <textarea id="qform-followups" class="json-editor" placeholder='["How to measure success?", "What for V2?"]'>${isEdit ? JSON.stringify(q.follow_ups || []) : '[]'}</textarea>
            </div>
          </div>

          <div class="admin-form-actions">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('admin-modal').style.display='none';">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Question</button>
          </div>
        </form>
      `;

      // Form Submit
      var form = body.querySelector('#admin-question-form');
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        
        var id = document.getElementById('qform-id').value.trim();
        var title = document.getElementById('qform-title').value.trim();
        var type = document.getElementById('qform-type').value;
        var difficulty = document.getElementById('qform-difficulty').value;
        var category = document.getElementById('qform-category').value;
        var subcategory = document.getElementById('qform-subcategory').value.trim();
        var prompt = document.getElementById('qform-prompt').value.trim();
        var ideal_answer = document.getElementById('qform-ideal').value.trim();

        // Parse JSON array inputs
        var company_tags, frameworks, pitfalls, evaluation_criteria, key_steps, follow_ups;
        try {
          company_tags = JSON.parse(document.getElementById('qform-company').value.trim() || '[]');
          frameworks = JSON.parse(document.getElementById('qform-frameworks').value.trim() || '[]');
          pitfalls = JSON.parse(document.getElementById('qform-pitfalls').value.trim() || '[]');
          evaluation_criteria = JSON.parse(document.getElementById('qform-criteria').value.trim() || '[]');
          key_steps = JSON.parse(document.getElementById('qform-steps').value.trim() || '[]');
          follow_ups = JSON.parse(document.getElementById('qform-followups').value.trim() || '[]');
        } catch (parseErr) {
          window.App.showToast('Invalid JSON format in array fields', 'error');
          return;
        }

        var payload = {
          id, category, subcategory, type, difficulty, title, prompt, ideal_answer,
          company_tags, frameworks, pitfalls, evaluation_criteria, key_steps, follow_ups,
          is_active: isEdit ? q.is_active : 1
        };

        try {
          var res;
          if (isEdit) {
            res = await window.API.admin.updateQuestion(id, payload);
          } else {
            res = await window.API.admin.createQuestion(payload);
          }

          if (res.success) {
            window.App.showToast(isEdit ? 'Question updated' : 'Question created', 'success');
            modal.style.display = 'none';
            // Reload lists
            Admin.loadQuestions();
            window.Study.loadQuestions();
          }
        } catch (err) {
          window.App.showToast(err.message || 'Failed to save question', 'error');
        }
      });

      modal.style.display = '';
    },

    // ==========================================
    // FRAMEWORKS CMS
    // ==========================================

    loadFrameworks: async function () {
      try {
        var res = await window.API.admin.getFrameworks();
        if (res.success && res.data && res.data.frameworks) {
          this.renderFrameworksTable(res.data.frameworks);
        }
      } catch (err) {
        console.error('Admin load frameworks error:', err);
        window.App.showToast('Failed to load admin frameworks', 'error');
      }
    },

    renderFrameworksTable: function (frameworks) {
      var container = document.getElementById('admin-frameworks-table');
      if (!container) return;

      if (frameworks.length === 0) {
        container.innerHTML = '<div class="empty-state">No frameworks found. Add one to get started.</div>';
        return;
      }

      var self = this;
      var tableHtml = `
        <div class="admin-table-wrapper">
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Domain</th>
                <th>Sort Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
      `;

      frameworks.forEach(function (fw) {
        var statusBadge = fw.is_active 
          ? '<span class="status-active">Active</span>' 
          : '<span class="status-inactive">Inactive</span>';
        
        tableHtml += `
          <tr data-id="${fw.id}">
            <td style="font-family:monospace; font-size:0.75rem;">${fw.id}</td>
            <td style="font-weight:600;">${fw.name}</td>
            <td style="text-transform:uppercase; font-size:0.75rem;">${fw.domain}</td>
            <td>${fw.sort_order}</td>
            <td>${statusBadge}</td>
            <td class="actions">
              <button class="btn btn-ghost btn-sm edit-fw-btn">✏️ Edit</button>
              <button class="btn btn-ghost btn-sm delete-fw-btn" style="color:var(--error);">${fw.is_active ? '🗑️ Disable' : '♻️ Enable'}</button>
            </td>
          </tr>
        `;
      });

      tableHtml += '</tbody></table></div>';
      container.innerHTML = tableHtml;

      // Events
      container.querySelectorAll('.edit-fw-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var row = e.target.closest('tr');
          var id = row.dataset.id;
          var fw = frameworks.find(item => item.id === id);
          self.openFrameworkForm(fw);
        });
      });

      container.querySelectorAll('.delete-fw-btn').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          var row = e.target.closest('tr');
          var id = row.dataset.id;
          var fw = frameworks.find(item => item.id === id);
          
          if (fw.is_active) {
            self.showConfirm('Deactivate this framework? It will be hidden from users.', async function () {
              try {
                var res = await window.API.admin.deleteFramework(id);
                if (res.success) {
                  window.App.showToast('Framework deactivated', 'success');
                  self.loadFrameworks();
                  window.Study.loadFrameworks();
                }
              } catch (err) {
                window.App.showToast(err.message || 'Deactivation failed', 'error');
              }
            });
          } else {
            self.reactivateFramework(fw);
          }
        });
      });
    },

    reactivateFramework: async function (fw) {
      try {
        var updated = { ...fw, is_active: 1 };
        var res = await window.API.admin.updateFramework(fw.id, updated);
        if (res.success) {
          window.App.showToast('Framework reactivated successfully', 'success');
          this.loadFrameworks();
          window.Study.loadFrameworks();
        }
      } catch (err) {
        window.App.showToast(err.message || 'Reactivation failed', 'error');
      }
    },

    openFrameworkForm: function (fw) {
      var modal = document.getElementById('admin-modal');
      var body = document.getElementById('admin-modal-body');
      if (!modal || !body) return;

      var isEdit = !!fw;
      var title = isEdit ? 'Edit Framework' : 'Create Framework';

      body.innerHTML = `
        <div class="framework-detail-header" style="margin-bottom: var(--space-5);">
          <h2>${title}</h2>
          <p class="text-secondary">${isEdit ? 'Update details for ' + fw.id : 'Add a new reference case framework'}</p>
        </div>

        <form id="admin-framework-form" class="admin-form">
          <div class="form-row">
            <div class="form-group">
              <label for="fform-id">Framework ID Slug</label>
              <input type="text" id="fform-id" placeholder="e.g. 3cs" required ${isEdit ? 'disabled' : ''} value="${isEdit ? fw.id : ''}">
            </div>
            <div class="form-group">
              <label for="fform-name">Framework Name</label>
              <input type="text" id="fform-name" placeholder="e.g. The 3Cs Strategy Model" required value="${isEdit ? fw.name : ''}">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="fform-domain">Domain</label>
              <input type="text" id="fform-domain" placeholder="e.g. strategy" required value="${isEdit ? fw.domain : ''}">
            </div>
            <div class="form-group">
              <label for="fform-sort">Sort Order Index</label>
              <input type="number" id="fform-sort" placeholder="0" value="${isEdit ? fw.sort_order : '0'}">
            </div>
          </div>

          <div class="form-group">
            <label for="fform-desc">Description</label>
            <textarea id="fform-desc" placeholder="Overview of the framework and what it solves..." required style="min-height:80px;">${isEdit ? fw.description : ''}</textarea>
          </div>

          <div class="form-group">
            <label for="fform-when">When to Use</label>
            <textarea id="fform-when" placeholder="Specific scenarios or case conditions..." required style="min-height:80px;">${isEdit ? fw.when_to_use || '' : ''}</textarea>
          </div>

          <hr style="border-color:var(--border); margin: var(--space-4) 0;"/>
          <h4 style="margin-bottom:var(--space-2);">Arrays & Structures (JSON format)</h4>

          <div class="form-row">
            <div class="form-group">
              <label for="fform-steps">Numbered Steps</label>
              <textarea id="fform-steps" class="json-editor" placeholder='["Step 1...", "Step 2..."]'>${isEdit ? JSON.stringify(fw.steps || []) : '[]'}</textarea>
            </div>
            <div class="form-group">
              <label for="fform-keypoints">Key Points</label>
              <textarea id="fform-keypoints" class="json-editor" placeholder='["Points 1...", "Points 2..."]'>${isEdit ? JSON.stringify(fw.key_points || []) : '[]'}</textarea>
            </div>
          </div>

          <div class="form-group">
            <label for="fform-examples">Application Examples (Array of Objects)</label>
            <textarea id="fform-examples" class="json-editor" placeholder='[{"scenario": "...", "application": "..."}]' style="min-height:100px;">${isEdit ? JSON.stringify(fw.examples || []) : '[]'}</textarea>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="fform-diagram-type">Diagram Type (tree / matrix / funnel / cycle)</label>
              <input type="text" id="fform-diagram-type" placeholder="e.g. tree" value="${isEdit ? fw.diagram_type || '' : ''}">
            </div>
            <div class="form-group">
              <label for="fform-diagram-data">Diagram Data (JSON Schema)</label>
              <textarea id="fform-diagram-data" class="json-editor" placeholder='{"root": "Topic", "children": ["A", "B"]}'>${isEdit ? JSON.stringify(fw.diagram_data || {}) : '{}'}</textarea>
            </div>
          </div>

          <div class="form-group">
            <label for="fform-tips">Pro Tips</label>
            <textarea id="fform-tips" class="json-editor" placeholder='["Tip 1...", "Tip 2..."]'>${isEdit ? JSON.stringify(fw.pro_tips || []) : '[]'}</textarea>
          </div>

          <div class="admin-form-actions">
            <button type="button" class="btn btn-secondary" onclick="document.getElementById('admin-modal').style.display='none';">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Framework</button>
          </div>
        </form>
      `;

      // Submit
      var form = body.querySelector('#admin-framework-form');
      form.addEventListener('submit', async function (e) {
        e.preventDefault();

        var id = document.getElementById('fform-id').value.trim();
        var name = document.getElementById('fform-name').value.trim();
        var domain = document.getElementById('fform-domain').value.trim();
        var sort_order = parseInt(document.getElementById('fform-sort').value || 0);
        var description = document.getElementById('fform-desc').value.trim();
        var when_to_use = document.getElementById('fform-when').value.trim();
        var diagram_type = document.getElementById('fform-diagram-type').value.trim() || null;

        var steps, key_points, examples, diagram_data, pro_tips;
        try {
          steps = JSON.parse(document.getElementById('fform-steps').value.trim() || '[]');
          key_points = JSON.parse(document.getElementById('fform-keypoints').value.trim() || '[]');
          examples = JSON.parse(document.getElementById('fform-examples').value.trim() || '[]');
          diagram_data = JSON.parse(document.getElementById('fform-diagram-data').value.trim() || '{}');
          pro_tips = JSON.parse(document.getElementById('fform-tips').value.trim() || '[]');
        } catch (err) {
          window.App.showToast('Invalid JSON syntax in structure fields', 'error');
          return;
        }

        var payload = {
          id, name, domain, description, when_to_use, sort_order, diagram_type,
          steps, key_points, examples, diagram_data, pro_tips,
          is_active: isEdit ? fw.is_active : 1
        };

        try {
          var res;
          if (isEdit) {
            res = await window.API.admin.updateFramework(id, payload);
          } else {
            res = await window.API.admin.createFramework(payload);
          }

          if (res.success) {
            window.App.showToast(isEdit ? 'Framework updated' : 'Framework created', 'success');
            modal.style.display = 'none';
            Admin.loadFrameworks();
            window.Study.loadFrameworks();
          }
        } catch (saveErr) {
          window.App.showToast(saveErr.message || 'Failed to save framework', 'error');
        }
      });

      modal.style.display = '';
    },

    // ==========================================
    // USER ROLES CMS
    // ==========================================

    loadUsers: async function () {
      try {
        var res = await window.API.admin.getUsers();
        if (res.success && res.data && res.data.users) {
          this.renderUsersTable(res.data.users);
        }
      } catch (err) {
        console.error('Admin load users error:', err);
      }
    },

    renderUsersTable: function (users) {
      var container = document.getElementById('admin-users-table');
      if (!container) return;

      var self = this;
      var tableHtml = `
        <div class="admin-table-wrapper">
          <table class="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
      `;

      users.forEach(function (u) {
        var formattedDate = new Date(u.created_at).toLocaleDateString();
        var lastLoginDate = u.last_login ? new Date(u.last_login).toLocaleString() : 'Never';
        var isSelf = window.App.currentUser && window.App.currentUser.id === u.id;

        tableHtml += `
          <tr data-id="${u.id}">
            <td>${u.id}</td>
            <td style="font-weight:600;">${u.name}</td>
            <td>${u.email}</td>
            <td>
              <select class="role-select" ${isSelf ? 'disabled' : ''}>
                <option value="user" ${u.role === 'user' ? 'selected' : ''}>User</option>
                <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
              </select>
            </td>
            <td>${formattedDate}</td>
            <td>${lastLoginDate}</td>
            <td>
              ${isSelf ? '<span class="text-xs text-muted">You</span>' : '<button class="btn btn-ghost btn-sm save-role-btn">💾 Save Role</button>'}
            </td>
          </tr>
        `;
      });

      tableHtml += '</tbody></table></div>';
      container.innerHTML = tableHtml;

      // Event handlers
      container.querySelectorAll('.save-role-btn').forEach(function (btn) {
        btn.addEventListener('click', async function (e) {
          var row = e.target.closest('tr');
          var id = row.dataset.id;
          var select = row.querySelector('.role-select');
          var newRole = select.value;

          self.showConfirm('Change this user\'s access privileges to ' + newRole.toUpperCase() + '?', async function () {
            try {
              var res = await window.API.admin.updateUserRole(id, newRole);
              if (res.success) {
                window.App.showToast('User role updated successfully', 'success');
                self.loadUsers();
              }
            } catch (err) {
              window.App.showToast(err.message || 'Failed to update role', 'error');
            }
          });
        });
      });
    },

    // ==========================================
    // CONFIRM DIALOG OVERLAY
    // ==========================================

    showConfirm: function (message, onConfirm) {
      // Remove any existing confirm dialogs
      var existing = document.querySelector('.confirm-overlay');
      if (existing) existing.remove();

      var overlay = document.createElement('div');
      overlay.className = 'confirm-overlay';

      overlay.innerHTML = `
        <div class="confirm-dialog">
          <h3>Are you sure?</h3>
          <p>${message}</p>
          <div class="confirm-actions">
            <button class="btn btn-secondary cancel-btn">No, Cancel</button>
            <button class="btn btn-primary confirm-btn" style="background:var(--error);">Yes, Proceed</button>
          </div>
        </div>
      `;

      overlay.querySelector('.cancel-btn').addEventListener('click', function () {
        overlay.remove();
      });

      overlay.querySelector('.confirm-btn').addEventListener('click', function () {
        overlay.remove();
        onConfirm();
      });

      document.body.appendChild(overlay);
    }
  };

  window.Admin = Admin;
})();
