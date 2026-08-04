/* ============================================
 *  study.js — Study Mode Interface Logic
 * ============================================ */
(function () {
  'use strict';

  var Study = {
    frameworksData: [],
    questionsData: [],
    bookmarkedIds: [],
    tipsData: null,
    
    init: async function () {
      this.setupEventListeners();
      
      // Load initial lists
      await Promise.all([
        this.loadFrameworks(),
        this.loadQuestions(),
        this.loadBookmarks(),
        this.loadTips()
      ]);
    },

    setupEventListeners: function () {
      var self = this;
      
      // Framework filters
      var fwDomainFilter = document.getElementById('framework-domain-filter');
      var fwSearchInput = document.getElementById('framework-search');
      if (fwDomainFilter) {
        fwDomainFilter.addEventListener('change', this.filterFrameworks.bind(this));
      }
      if (fwSearchInput) {
        fwSearchInput.addEventListener('input', this.debounce(this.filterFrameworks.bind(this), 300));
      }

      // Question filters
      var qTypeFilter = document.getElementById('question-type-filter');
      var qCategoryFilter = document.getElementById('question-category-filter');
      var qDifficultyFilter = document.getElementById('question-difficulty-filter');
      var qSearchInput = document.getElementById('question-search');
      
      if (qTypeFilter) qTypeFilter.addEventListener('change', this.filterQuestions.bind(this));
      if (qCategoryFilter) qCategoryFilter.addEventListener('change', this.filterQuestions.bind(this));
      if (qDifficultyFilter) qDifficultyFilter.addEventListener('change', this.filterQuestions.bind(this));
      if (qSearchInput) {
        qSearchInput.addEventListener('input', this.debounce(this.filterQuestions.bind(this), 300));
      }

      // Framework Modal Close
      var fwCloseBtn = document.getElementById('framework-modal-close');
      var fwModal = document.getElementById('framework-modal');
      if (fwCloseBtn) {
        fwCloseBtn.addEventListener('click', function () {
          if (fwModal) fwModal.style.display = 'none';
        });
      }
      if (fwModal) {
        fwModal.querySelector('.modal-overlay').addEventListener('click', function () {
          fwModal.style.display = 'none';
        });
      }

      // Question Modal Close
      var qCloseBtn = document.getElementById('question-modal-close');
      var qModal = document.getElementById('question-modal');
      if (qCloseBtn) {
        qCloseBtn.addEventListener('click', function () {
          if (qModal) qModal.style.display = 'none';
        });
      }
      if (qModal) {
        qModal.querySelector('.modal-overlay').addEventListener('click', function () {
          qModal.style.display = 'none';
        });
      }
    },

    // ==========================================
    // DATA LOADING
    // ==========================================

    loadFrameworks: async function () {
      try {
        var res = await window.API.frameworks.list();
        if (res.success && res.data && res.data.frameworks) {
          this.frameworksData = res.data.frameworks;
        }
      } catch (err) {
        console.error('Failed to load frameworks:', err);
      }
    },

    loadQuestions: async function () {
      try {
        var res = await window.API.questions.list();
        if (res.success && res.data && res.data.questions) {
          this.questionsData = res.data.questions;
        }
      } catch (err) {
        console.error('Failed to load questions:', err);
      }
    },

    loadBookmarks: async function () {
      try {
        var res = await window.API.questions.getBookmarks();
        if (res.success && res.data && res.data.bookmarks) {
          this.bookmarkedIds = res.data.bookmarks;
        }
      } catch (err) {
        console.error('Failed to load bookmarks:', err);
      }
    },

    loadTips: async function () {
      try {
        var res = await window.API.questions.getTips();
        if (res.success && res.data) {
          this.tipsData = res.data;
        }
      } catch (err) {
        console.error('Failed to load tips:', err);
      }
    },

    // ==========================================
    // FRAMEWORKS RENDERING
    // ==========================================

    renderFrameworks: function (frameworks) {
      var grid = document.getElementById('frameworks-grid');
      if (!grid) return;
      grid.innerHTML = '';

      var items = frameworks || this.frameworksData;
      if (items.length === 0) {
        grid.innerHTML = '<div class="empty-state">No frameworks match your filters.</div>';
        return;
      }

      var self = this;
      items.forEach(function (fw, idx) {
        var card = document.createElement('div');
        card.className = 'framework-card';
        card.style.animationDelay = (idx * 0.05) + 's';
        
        var stepCount = fw.steps ? fw.steps.length : 0;
        var icon = self.getDomainIcon(fw.domain);

        card.innerHTML = `
          <div class="framework-card-header">
            <span class="framework-card-icon">${icon}</span>
            <span class="badge badge-category">${fw.domain}</span>
          </div>
          <h3 class="framework-card-title">${fw.name}</h3>
          <p class="framework-card-desc">${fw.description}</p>
          <div class="framework-card-meta">
            <span>${stepCount} Steps</span>
            <span class="badge badge-type" style="font-size:0.65rem;">sort: ${fw.sort_order}</span>
          </div>
        `;

        card.addEventListener('click', function () {
          self.openFrameworkModal(fw);
        });

        grid.appendChild(card);
      });
    },

    filterFrameworks: function () {
      var domainFilter = document.getElementById('framework-domain-filter');
      var searchInput = document.getElementById('framework-search');
      
      var selectedDomain = domainFilter ? domainFilter.value : 'all';
      var searchQuery = searchInput ? searchInput.value.toLowerCase().trim() : '';

      var filtered = this.frameworksData.filter(function (fw) {
        var matchesDomain = selectedDomain === 'all' || fw.domain.toLowerCase() === selectedDomain.toLowerCase();
        var matchesSearch = !searchQuery || 
                            fw.name.toLowerCase().includes(searchQuery) || 
                            fw.description.toLowerCase().includes(searchQuery);
        return matchesDomain && matchesSearch;
      });

      this.renderFrameworks(filtered);
    },

    openFrameworkModal: function (fw) {
      var modal = document.getElementById('framework-modal');
      var body = document.getElementById('framework-modal-body');
      if (!modal || !body) return;

      var self = this;
      var icon = this.getDomainIcon(fw.domain);

      // Construct Steps HTML
      var stepsHtml = '';
      if (fw.steps && fw.steps.length > 0) {
        stepsHtml = fw.steps.map(function (step, index) {
          return `
            <div class="framework-step">
              <div class="framework-step-num">${index + 1}</div>
              <div class="framework-step-content">${step}</div>
            </div>
          `;
        }).join('');
      } else {
        stepsHtml = '<p class="text-secondary">No specific steps defined.</p>';
      }

      // Construct Key Points
      var keyPointsHtml = '';
      if (fw.key_points && fw.key_points.length > 0) {
        keyPointsHtml = `
          <div class="framework-section">
            <h4>Key Points</h4>
            <ul style="list-style-type: disc; padding-left: 20px; color: var(--text-secondary); font-size: 0.9rem;">
              ${fw.key_points.map(kp => `<li style="margin-bottom: var(--space-2);">${kp}</li>`).join('')}
            </ul>
          </div>
        `;
      }

      // Construct Examples HTML
      var examplesHtml = '';
      if (fw.examples && fw.examples.length > 0) {
        examplesHtml = fw.examples.map(function (ex) {
          return `
            <div class="framework-example">
              <strong>Scenario:</strong> ${ex.scenario}<br/>
              <p><strong>Application:</strong> ${ex.application}</p>
            </div>
          `;
        }).join('');
      } else {
        examplesHtml = '<p class="text-secondary">No examples provided.</p>';
      }

      // Construct Pro Tips
      var proTipsHtml = '';
      if (fw.pro_tips && fw.pro_tips.length > 0) {
        proTipsHtml = fw.pro_tips.map(function (tip) {
          return `
            <div class="framework-tip">
              <div>${tip}</div>
            </div>
          `;
        }).join('');
      }

      // Diagram visualization placeholder
      var diagramHtml = '';
      if (fw.diagram_type && fw.diagram_data) {
        diagramHtml = `
          <div class="framework-section">
            <h4>Framework Layout (${fw.diagram_type})</h4>
            <div style="background: rgba(0,0,0,0.2); border: var(--glass-border); border-radius: var(--radius-md); padding: var(--space-4); text-align: center; color: var(--text-muted); font-size: 0.85rem; font-family: monospace;">
              ${JSON.stringify(fw.diagram_data, null, 2)}
            </div>
          </div>
        `;
      }

      body.innerHTML = `
        <div class="framework-detail-header">
          <div class="framework-detail-icon">${icon}</div>
          <h2>${fw.name}</h2>
          <span class="badge badge-category" style="margin-bottom: var(--space-3);">${fw.domain}</span>
          <p>${fw.description}</p>
        </div>

        <div class="framework-section">
          <h4>When to Use</h4>
          <p class="text-secondary" style="font-size: 0.95rem; line-height: 1.7;">${fw.when_to_use || 'Universal applicability.'}</p>
        </div>

        <div class="framework-section">
          <h4>Structured Steps</h4>
          <div class="framework-steps">${stepsHtml}</div>
        </div>

        ${keyPointsHtml}

        <div class="framework-section">
          <h4>Case Application Example</h4>
          <div>${examplesHtml}</div>
        </div>

        ${diagramHtml}

        ${proTipsHtml ? `
        <div class="framework-section">
          <h4>Pro Tips</h4>
          <div>${proTipsHtml}</div>
        </div>` : ''}
      `;

      modal.style.display = '';
    },

    // ==========================================
    // QUESTIONS BANK RENDERING
    // ==========================================

    renderQuestions: function (questions) {
      var list = document.getElementById('questions-list');
      if (!list) return;
      list.innerHTML = '';

      var items = questions || this.questionsData;
      if (items.length === 0) {
        list.innerHTML = '<div class="empty-state">No questions found matching your filters.</div>';
        return;
      }

      var self = this;
      items.forEach(function (q, idx) {
        var isBookmarked = self.bookmarkedIds.indexOf(q.id) !== -1;
        var card = document.createElement('div');
        card.className = 'question-card';
        card.style.animationDelay = (idx * 0.04) + 's';

        // Diff badge
        var diffLabel = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
        
        // Category formatter
        var catName = self.formatCategory(q.category);
        
        // Companies list
        var companyHtml = '';
        if (q.company_tags && q.company_tags.length > 0) {
          companyHtml = q.company_tags.map(c => `<span class="badge badge-company">${c}</span>`).join('');
        }

        card.innerHTML = `
          <div class="question-card-header">
            <h3 class="question-card-title">${q.title}</h3>
            <button class="bookmark-btn" style="font-size: 1.2rem; color: ${isBookmarked ? 'var(--warning)' : 'var(--text-muted)'}; padding: var(--space-1);" title="Bookmark question">
              ${isBookmarked ? '★' : '☆'}
            </button>
          </div>
          <div class="question-card-badges">
            <span class="badge badge-type">${q.type.toUpperCase()}</span>
            <span class="badge badge-category">${catName}</span>
            <span class="badge badge-difficulty" data-difficulty="${q.difficulty}">${diffLabel}</span>
            ${companyHtml}
          </div>
          <p class="question-card-prompt">${q.prompt}</p>
          <div class="question-card-footer">
            <span class="text-xs text-muted">Click card to study solutions & frameworks</span>
            <span class="text-xs text-accent" style="font-weight: 600;">Study →</span>
          </div>
        `;

        // Prevent bookmark click triggering card click
        var bookmarkBtn = card.querySelector('.bookmark-btn');
        bookmarkBtn.addEventListener('click', async function (e) {
          e.stopPropagation();
          try {
            var res = await window.API.questions.toggleBookmark(q.id);
            if (res.success) {
              if (res.data.bookmarked) {
                self.bookmarkedIds.push(q.id);
                bookmarkBtn.innerHTML = '★';
                bookmarkBtn.style.color = 'var(--warning)';
                window.App.showToast('Question bookmarked', 'success');
              } else {
                var index = self.bookmarkedIds.indexOf(q.id);
                if (index !== -1) self.bookmarkedIds.splice(index, 1);
                bookmarkBtn.innerHTML = '☆';
                bookmarkBtn.style.color = 'var(--text-muted)';
                window.App.showToast('Bookmark removed', 'info');
              }
            }
          } catch (err) {
            window.App.showToast('Failed to toggle bookmark', 'error');
          }
        });

        card.addEventListener('click', function () {
          self.openQuestionModal(q);
        });

        list.appendChild(card);
      });
    },

    filterQuestions: function () {
      var typeFilter = document.getElementById('question-type-filter');
      var categoryFilter = document.getElementById('question-category-filter');
      var difficultyFilter = document.getElementById('question-difficulty-filter');
      var searchInput = document.getElementById('question-search');

      var selectedType = typeFilter ? typeFilter.value : 'all';
      var selectedCategory = categoryFilter ? categoryFilter.value : 'all';
      var selectedDifficulty = difficultyFilter ? difficultyFilter.value : 'all';
      var searchQuery = searchInput ? searchInput.value.toLowerCase().trim() : '';

      var filtered = this.questionsData.filter(function (q) {
        var matchesType = selectedType === 'all' || q.type === selectedType;
        var matchesCategory = selectedCategory === 'all' || q.category === selectedCategory;
        var matchesDifficulty = selectedDifficulty === 'all' || q.difficulty === selectedDifficulty;
        
        var matchesSearch = !searchQuery || 
                            q.title.toLowerCase().includes(searchQuery) || 
                            q.prompt.toLowerCase().includes(searchQuery) ||
                            (q.company_tags && q.company_tags.some(c => c.toLowerCase().includes(searchQuery)));
                            
        return matchesType && matchesCategory && matchesDifficulty && matchesSearch;
      });

      this.renderQuestions(filtered);
    },

    openQuestionModal: function (q) {
      var modal = document.getElementById('question-modal');
      var body = document.getElementById('question-modal-body');
      if (!modal || !body) return;

      var diffLabel = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
      var catName = this.formatCategory(q.category);
      var companyHtml = '';
      if (q.company_tags && q.company_tags.length > 0) {
        companyHtml = q.company_tags.map(c => `<span class="badge badge-company">${c}</span>`).join('');
      }

      // Key steps mapping
      var stepsHtml = '';
      if (q.key_steps && q.key_steps.length > 0) {
        stepsHtml = q.key_steps.map(step => `
          <div class="key-step">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
            <div>${step}</div>
          </div>
        `).join('');
      }

      // Pitfalls mapping
      var pitfallsHtml = '';
      if (q.pitfalls && q.pitfalls.length > 0) {
        pitfallsHtml = q.pitfalls.map(p => `
          <div class="pitfall-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div>${p}</div>
          </div>
        `).join('');
      }

      // Evaluation Checklist
      var criteriaHtml = '';
      if (q.evaluation_criteria && q.evaluation_criteria.length > 0) {
        criteriaHtml = q.evaluation_criteria.map(c => `
          <div class="criteria-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            <div>${c}</div>
          </div>
        `).join('');
      }

      // Follow-ups
      var followUpsHtml = '';
      if (q.follow_ups && q.follow_ups.length > 0) {
        followUpsHtml = q.follow_ups.map(f => `
          <div class="follow-up-item">
            "${f}"
          </div>
        `).join('');
      }

      // Link frameworks
      var fwBadges = '';
      if (q.frameworks && q.frameworks.length > 0) {
        fwBadges = q.frameworks.map(fid => {
          var name = fid.toUpperCase();
          return `<span class="badge badge-category" style="cursor:pointer;" onclick="window.Study.openFrameworkById('${fid}')">${name}</span>`;
        }).join(' ');
      }

      body.innerHTML = `
        <div class="question-detail-header">
          <div class="question-card-badges" style="margin-bottom: var(--space-3);">
            <span class="badge badge-type">${q.type.toUpperCase()}</span>
            <span class="badge badge-category">${catName}</span>
            <span class="badge badge-difficulty" data-difficulty="${q.difficulty}">${diffLabel}</span>
            ${companyHtml}
          </div>
          <h2>${q.title}</h2>
        </div>

        <div class="question-detail-prompt" style="margin-bottom: var(--space-6);">
          <strong>Interviewer Prompt:</strong>
          <p style="margin-top: var(--space-2);">${q.prompt}</p>
        </div>

        <!-- Detail Tabs -->
        <div class="tabs">
          <div class="tab-item active" data-tab="ans-model">Ideal Solution</div>
          <div class="tab-item" data-tab="ans-frameworks">Applicable Frameworks</div>
          <div class="tab-item" data-tab="ans-pitfalls">Common Pitfalls</div>
          <div class="tab-item" data-tab="ans-evaluation">Evaluation Criteria</div>
        </div>

        <!-- Tab Contents -->
        <div id="ans-model" class="tab-content active">
          <div class="question-answer-section">
            <h4 style="margin-bottom: var(--space-3); font-weight: 600; color: var(--text-primary);">Model Walkthrough Answer</h4>
            <div class="ideal-answer-content">${q.ideal_answer}</div>
          </div>
          
          ${stepsHtml ? `
          <div class="question-answer-section" style="margin-top: var(--space-6);">
            <h4 style="margin-bottom: var(--space-3); font-weight: 600; color: var(--text-primary);">Key Steps to Solve</h4>
            <div>${stepsHtml}</div>
          </div>` : ''}

          ${followUpsHtml ? `
          <div class="question-answer-section" style="margin-top: var(--space-6);">
            <h4 style="margin-bottom: var(--space-3); font-weight: 600; color: var(--text-primary);">Potential Follow-up Questions</h4>
            <div>${followUpsHtml}</div>
          </div>` : ''}
        </div>

        <div id="ans-frameworks" class="tab-content">
          <div class="question-answer-section">
            <h4 style="margin-bottom: var(--space-3); font-weight: 600; color: var(--text-primary);">Frameworks to Apply</h4>
            <p class="text-secondary" style="margin-bottom: var(--space-3); font-size: 0.9rem;">
              You can map this problem structure using the following frameworks. Click a framework badge to open its reference documentation:
            </p>
            <div>${fwBadges || '<p class="text-muted">No specific framework linked. Apply general MECE structuring.</p>'}</div>
          </div>
        </div>

        <div id="ans-pitfalls" class="tab-content">
          <div class="question-answer-section">
            <h4 style="margin-bottom: var(--space-3); color: var(--error); font-weight: 600;">Common Pitfalls to Avoid</h4>
            <p class="text-secondary" style="margin-bottom: var(--space-4); font-size: 0.9rem;">
              Watch out for these classic mistakes that candidates make when answering this question:
            </p>
            <div>${pitfallsHtml}</div>
          </div>
        </div>

        <div id="ans-evaluation" class="tab-content">
          <div class="question-answer-section">
            <h4 style="margin-bottom: var(--space-3); color: var(--success); font-weight: 600;">Evaluation Checklist</h4>
            <p class="text-secondary" style="margin-bottom: var(--space-4); font-size: 0.9rem;">
              Interviewers look for these specific factors when scoring your response:
            </p>
            <div>${criteriaHtml}</div>
          </div>
        </div>
      `;

      // Set up Tab Switching
      var tabItems = body.querySelectorAll('.tab-item');
      var tabContents = body.querySelectorAll('.tab-content');
      tabItems.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabItems.forEach(t => t.classList.remove('active'));
          tabContents.forEach(c => c.classList.remove('active'));
          
          tab.classList.add('active');
          var contentId = tab.dataset.tab;
          var activeContent = body.querySelector('#' + contentId);
          if (activeContent) activeContent.classList.add('active');
        });
      });

      modal.style.display = '';
    },

    openFrameworkById: function (id) {
      // Close question modal
      var qModal = document.getElementById('question-modal');
      if (qModal) qModal.style.display = 'none';

      var fw = this.frameworksData.find(f => f.id === id);
      if (fw) {
        this.openFrameworkModal(fw);
      } else {
        window.App.showToast('Framework details not found', 'error');
      }
    },

    // ==========================================
    // TIPS AND METHODS RENDERING
    // ==========================================

    renderTips: function () {
      var container = document.getElementById('tips-content');
      if (!container || !this.tipsData) return;
      container.innerHTML = '';

      var self = this;

      // Section 1: Methodologies
      var methodsSection = document.createElement('div');
      methodsSection.className = 'tips-section';
      methodsSection.innerHTML = '<h2>Structured Methodologies</h2>';
      
      var methodsList = document.createElement('div');
      methodsList.className = 'methods-list';

      if (this.tipsData.methods) {
        this.tipsData.methods.forEach(function (m) {
          var card = document.createElement('div');
          card.className = 'method-card';
          
          var stepsHtml = m.steps.map(function (step, index) {
            return `
              <div style="margin-bottom: var(--space-3); border-left: 2px solid var(--accent-primary); padding-left: var(--space-3);">
                <strong style="color: var(--accent-primary); font-size: 0.9rem;">${step.name}</strong>
                <p class="text-secondary" style="font-size: 0.85rem; margin-top: 2px;">${step.description}</p>
                ${step.example ? `<p style="font-size: 0.8rem; font-style: italic; color: var(--text-muted); margin-top: 2px;">E.g. ${step.example}</p>` : ''}
              </div>
            `;
          }).join('');

          card.innerHTML = `
            <h3>${m.name}</h3>
            <p class="text-secondary">${m.description}</p>
            <div style="margin-top: var(--space-4);">
              ${stepsHtml}
            </div>
          `;
          methodsList.appendChild(card);
        });
      }
      methodsSection.appendChild(methodsList);
      container.appendChild(methodsSection);

      // Section 2: General Tips
      var tipsSection = document.createElement('div');
      tipsSection.className = 'tips-section';
      tipsSection.innerHTML = '<h2 style="margin-top: var(--space-8);">Interview Strategy &amp; Best Practices</h2>';
      
      var tipsGrid = document.createElement('div');
      tipsGrid.className = 'tips-grid';

      if (this.tipsData.general_tips) {
        this.tipsData.general_tips.forEach(function (t) {
          var card = document.createElement('div');
          card.className = 'tip-card';
          card.innerHTML = `
            <div class="tip-card-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h4>${t.title}</h4>
            <p>${t.content}</p>
          `;
          tipsGrid.appendChild(card);
        });
      }
      tipsSection.appendChild(tipsGrid);
      container.appendChild(tipsSection);

      // Section 3: Common Mistakes
      var mistakesSection = document.createElement('div');
      mistakesSection.className = 'tips-section';
      mistakesSection.innerHTML = '<h2 style="margin-top: var(--space-8); color: var(--error);">Common Pitfalls &amp; How to Avoid</h2>';
      
      var accordion = document.createElement('div');
      accordion.className = 'accordion';

      if (this.tipsData.common_mistakes) {
        this.tipsData.common_mistakes.forEach(function (m, idx) {
          var item = document.createElement('div');
          item.className = 'accordion-item';
          
          item.innerHTML = `
            <button class="accordion-header">
              <span>${idx + 1}. ${m.title}</span>
              <span class="accordion-icon">▼</span>
            </button>
            <div class="accordion-body">
              <p class="text-secondary" style="font-size: 0.9rem; margin-bottom: var(--space-2);">${m.description}</p>
              <p style="font-size: 0.85rem; color: var(--success); font-weight: 500;">Fix: ${m.how_to_fix}</p>
            </div>
          `;
          
          var header = item.querySelector('.accordion-header');
          header.addEventListener('click', function () {
            item.classList.toggle('open');
          });
          
          accordion.appendChild(item);
        });
      }
      mistakesSection.appendChild(accordion);
      container.appendChild(mistakesSection);
    },

    renderRoadmap: function () {
      var container = document.getElementById('roadmap-content');
      if (!container) return;
      container.innerHTML = '';

      var roadmapData = [
        {
          phase: "Phase 1: Foundational Frameworks & Case Structuring",
          desc: "Learn how to break down complex business problems logically and cleanly.",
          items: [
            {
              id: 1,
              title: "Crafting MECE Frameworks",
              target: "Master the principle of Mutually Exclusive, Collectively Exhaustive grouping.",
              material: "Victor Cheng's MECE Guide",
              url: "https://www.caseinterview.com/mece"
            },
            {
              id: 2,
              title: "The McKinsey Way (Structure & Problem Decomposition)",
              target: "Understand hypothesis-driven structuring and issue trees.",
              material: "The McKinsey Way (Ethan Rasiel) — Book Reference",
              url: "https://www.amazon.com/McKinsey-Way-Ethan-M-Rasiel/dp/0070534571"
            },
            {
              id: 3,
              title: "Product Design Frameworks (CIRCLES Method)",
              target: "Learn PM product design structuring: Clarify, Identify, Relate, Cut, Est. Metrics, Solve.",
              material: "Decode and Conquer (Lewis C. Lin) — CIRCLES Method Guide",
              url: "https://www.lewis-lin.com/blog/circles-method-product-design-framework"
            }
          ]
        },
        {
          phase: "Phase 2: Quantitative Estimation & Market Sizing",
          desc: "Develop the mental math models needed to estimate unknown figures under pressure.",
          items: [
            {
              id: 4,
              title: "Fermi Estimation Framework",
              target: "Learn how to make order-of-magnitude estimations from base assumptions.",
              material: "Brilliant.org Fermi Problems Guide",
              url: "https://brilliant.org/wiki/fermi-paradox/"
            },
            {
              id: 5,
              title: "Market Sizing Practice Guide",
              target: "Practice top-down and bottom-up sizing cases (e.g. US EV market, gas stations count).",
              material: "Crafting Cases Market Sizing Guide",
              url: "https://www.craftingcases.com/market-sizing-cases/"
            }
          ]
        },
        {
          phase: "Phase 3: Strategy & Product Metrics",
          desc: "Master strategic positioning models and key business growth metrics.",
          items: [
            {
              id: 6,
              title: "Product Metric Framework (AARRR Funnel)",
              target: "Learn how to evaluate customer lifecycles: Acquisition, Activation, Retention, Referral, Revenue.",
              material: "Dave McClure's Startup Metrics for Pirates",
              url: "https://www.slideshare.net/slideshow/startup-metrics-for-pirates-long-version/250005"
            },
            {
              id: 7,
              title: "Industry Strategy (Porter's Five Forces)",
              target: "Evaluate market attractiveness and competitive dynamics.",
              material: "Harvard Business Review Porter's Five Forces",
              url: "https://hbr.org/2008/01/the-five-competitive-forces-that-shape-strategy"
            },
            {
              id: 8,
              title: "The North Star Metric Framework",
              target: "Define the key indicator of product-market fit and customer value.",
              material: "Amplitude North Star Playbook",
              url: "https://amplitude.com/north-star"
            }
          ]
        },
        {
          phase: "Phase 4: Mock Interviewing & Case Execution",
          desc: "Put the frameworks into practice under timed, interactive conditions.",
          items: [
            {
              id: 9,
              title: "Live Case Practice Sessions",
              target: "Study complete transcripts of actual consulting interviews.",
              material: "Case In Point by Marc Cosentino",
              url: "https://www.caseinpoint.com/"
            },
            {
              id: 10,
              title: "Product Manager Interview Preparation",
              target: "Watch interactive mock interview recordings showing top-tier candidate answers.",
              material: "Exponent PM Interview Course",
              url: "https://tryexponent.com/courses/pm"
            }
          ]
        }
      ];

      roadmapData.forEach(function (phaseData) {
        var phaseSection = document.createElement('div');
        phaseSection.className = 'tips-section';
        phaseSection.innerHTML = `
          <h2 style="margin-top: var(--space-6);">${phaseData.phase}</h2>
          <p class="text-secondary" style="margin-bottom: var(--space-4); font-size: 0.9rem;">${phaseData.desc}</p>
        `;

        var phaseList = document.createElement('div');
        phaseList.className = 'methods-list';

        phaseData.items.forEach(function (item) {
          var card = document.createElement('div');
          card.className = 'method-card';
          card.style.background = 'rgba(17, 22, 56, 0.45)';
          card.style.border = '1px solid rgba(255, 255, 255, 0.08)';

          card.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:var(--space-2);">
              <h3 style="font-size:1.05rem;"><span style="color:var(--accent-primary); font-weight:700; margin-right:8px;">${item.id}.</span>${item.title}</h3>
              <span class="badge badge-type" style="font-size:0.65rem;">Step ${item.id}</span>
            </div>
            <p class="text-secondary" style="font-size:0.875rem; margin-top:var(--space-2);">${item.target}</p>
            <div style="margin-top:var(--space-4); padding:var(--space-3); background:rgba(255, 255, 255, 0.02); border-radius:var(--radius-sm); border:1px dashed var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:var(--space-2);">
              <span style="font-size:0.8rem; color:var(--text-muted);">Material: <strong style="color:var(--text-secondary);">${item.material}</strong></span>
              <a href="${item.url}" target="_blank" class="btn btn-primary btn-sm" style="font-size:0.75rem; padding:4px 10px;">Go to Material ↗</a>
            </div>
          `;
          phaseList.appendChild(card);
        });

        phaseSection.appendChild(phaseList);
        container.appendChild(phaseSection);
      });
    },

    // ==========================================
    // UTILITY METHODS
    // ==========================================

    getDomainIcon: function (domain) {
      switch ((domain || '').toLowerCase()) {
        case 'strategy': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 10 10"/><polygon points="12 6 12 12 15 15"/></svg>';
        case 'product': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>';
        case 'estimation': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12h20"/><path d="M20 12v8H4v-8"/><path d="M6 12V8"/><path d="M10 12V6"/><path d="M14 12V8"/><path d="M18 12V6"/></svg>';
        case 'profitability': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>';
        case 'growth': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>';
        case 'prioritization': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="20" y1="21" x2="20" y2="16"/></svg>';
        case 'design': 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>';
        default: 
          return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
      }
    },

    formatCategory: function (cat) {
      if (!cat) return '';
      return cat.split('-').map(function (word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }).join(' ');
    },

    debounce: function (func, wait) {
      var timeout;
      return function () {
        var context = this, args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(function () {
          func.apply(context, args);
        }, wait);
      };
    }
  };

  window.Study = Study;
})();
