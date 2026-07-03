/* ============================================
 *  interview.js — Mock Interview Engine
 * ============================================ */
(function () {
  'use strict';

  var Interview = {
    config: {
      type: 'mixed',
      difficulty: 'medium',
      count: 5,
      timePerQuestion: 300
    },
    sessionId: null,
    questions: [],
    currentIndex: 0,
    responses: [],
    currentAnswer: '',
    currentQuestionStartTime: null,

    init: function () {
      this.setupEventListeners();
    },

    setupEventListeners: function () {
      var self = this;

      // Handle setup options clicks
      var setupCards = document.querySelectorAll('.setup-card');
      setupCards.forEach(function (card) {
        var options = card.querySelectorAll('.setup-option');
        options.forEach(function (opt) {
          opt.addEventListener('click', function (e) {
            e.preventDefault();
            // Toggle active class inside sibling options
            options.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
          });
        });
      });

      // Start interview btn
      var startBtn = document.getElementById('start-interview-btn');
      if (startBtn) {
        startBtn.addEventListener('click', this.startSession.bind(this));
      }

      // Submit answer btn
      var submitAnswerBtn = document.getElementById('submit-answer-btn');
      if (submitAnswerBtn) {
        submitAnswerBtn.addEventListener('click', this.submitAnswer.bind(this));
      }

      // Submit evaluation btn
      var submitEvalBtn = document.getElementById('submit-eval-btn');
      if (submitEvalBtn) {
        submitEvalBtn.addEventListener('click', this.submitEvaluation.bind(this));
      }

      // Request AI feedback btn
      var requestAIBtn = document.getElementById('request-ai-feedback-btn');
      if (requestAIBtn) {
        requestAIBtn.addEventListener('click', this.requestAIFeedback.bind(this));
      }

      // Timer pause/skip controls
      var pauseBtn = document.getElementById('timer-pause-btn');
      var skipBtn = document.getElementById('timer-skip-btn');
      if (pauseBtn) {
        pauseBtn.addEventListener('click', function () {
          window.Timer.pause();
        });
      }
      if (skipBtn) {
        skipBtn.addEventListener('click', function () {
          // Force answer submit with whatever they have
          self.submitAnswer();
        });
      }

      // Solution Tabs switching event listeners
      document.addEventListener('click', function (e) {
        var tabBtn = e.target.closest('.sol-tab');
        if (!tabBtn) return;
        e.preventDefault();

        var card = tabBtn.closest('#model-answer-card');
        if (!card) return;
        var tabs = card.querySelectorAll('.sol-tab');
        tabs.forEach(t => {
          t.classList.remove('active');
          t.style.borderColor = 'transparent';
          t.style.color = 'var(--text-secondary)';
        });

        tabBtn.classList.add('active');
        tabBtn.style.borderColor = 'var(--accent-primary)';
        tabBtn.style.color = 'var(--text-primary)';

        var targetId = tabBtn.dataset.target;
        var contents = card.querySelectorAll('.sol-tab-content');
        contents.forEach(c => {
          c.style.display = c.id === targetId ? 'block' : 'none';
        });
      });

      // Results actions
      var newSessionBtn = document.getElementById('results-new-session-btn');
      var goDashboardBtn = document.getElementById('results-go-dashboard-btn');
      if (newSessionBtn) {
        newSessionBtn.addEventListener('click', function () {
          window.App.navigate('interview-setup');
        });
      }
      if (goDashboardBtn) {
        goDashboardBtn.addEventListener('click', function () {
          window.App.navigate('dashboard');
        });
      }
    },

    getConfig: function () {
      var config = {};
      
      var typeActive = document.querySelector('#interview-type-options .setup-option.active');
      var diffActive = document.querySelector('#interview-difficulty-options .setup-option.active');
      var countActive = document.querySelector('#interview-count-options .setup-option.active');
      var timeActive = document.querySelector('#interview-time-options .setup-option.active');
      var voiceToggle = document.getElementById('interview-voice-toggle');

      config.type = typeActive ? typeActive.dataset.value : 'mixed';
      config.difficulty = diffActive ? diffActive.dataset.value : 'medium';
      config.count = countActive ? parseInt(countActive.dataset.value) : 5;
      config.timePerQuestion = timeActive ? parseInt(timeActive.dataset.value) : 300;
      config.voiceMode = voiceToggle ? voiceToggle.checked : false;

      return config;
    },

    startSession: async function () {
      var startBtn = document.getElementById('start-interview-btn');
      if (startBtn) startBtn.disabled = true;

      try {
        this.config = this.getConfig();

        // 1. Create session record in backend
        var res = await window.API.sessions.create({
          type: this.config.type,
          difficulty: this.config.difficulty,
          total_questions: this.config.count
        });

        if (!res.success || !res.data || !res.data.sessionId) {
          throw new Error('Could not initialize session on server');
        }
        this.sessionId = res.data.sessionId;

        // 2. Fetch active questions from backend
        var questionsRes = await window.API.questions.list();
        if (!questionsRes.success || !questionsRes.data || !questionsRes.data.questions) {
          throw new Error('Failed to retrieve questions bank');
        }

        var allQuestions = questionsRes.data.questions;
        
        // Filter by Type
        var filtered = allQuestions;
        if (this.config.type !== 'mixed') {
          filtered = filtered.filter(q => q.type === this.config.type);
        }
        
        // Filter by Difficulty
        if (this.config.difficulty !== 'all') {
          filtered = filtered.filter(q => q.difficulty === this.config.difficulty);
        }

        // Fallback to all type questions if too few match the filter
        if (filtered.length < this.config.count) {
          filtered = allQuestions;
        }

        // Shuffle using Fisher-Yates and slice
        this.questions = this.shuffleArray(filtered).slice(0, this.config.count);
        this.currentIndex = 0;
        this.responses = [];

        // 3. Render and Swap View
        window.App.navigate('interview-active');
        this.loadQuestion(0);

      } catch (err) {
        console.error('Start session failed:', err);
        window.App.showToast(err.message || 'Failed to start interview session', 'error');
      } finally {
        if (startBtn) startBtn.disabled = false;
      }
    },

    loadQuestion: function (idx) {
      this.currentIndex = idx;
      var q = this.questions[idx];

      // Update progress bar
      var progressFill = document.getElementById('interview-progress-fill');
      var progressText = document.getElementById('interview-progress-text');
      var percentage = ((idx + 1) / this.config.count) * 100;
      if (progressFill) progressFill.style.width = percentage + '%';
      if (progressText) progressText.textContent = 'Question ' + (idx + 1) + ' of ' + this.config.count;

      // Update Question display card
      var categoryEl = document.getElementById('iq-category');
      var difficultyEl = document.getElementById('iq-difficulty');
      var typeEl = document.getElementById('iq-type');
      var titleEl = document.getElementById('iq-title');
      var promptEl = document.getElementById('iq-prompt');

      if (categoryEl) {
        categoryEl.textContent = window.Study.formatCategory(q.category);
      }
      if (difficultyEl) {
        difficultyEl.textContent = q.difficulty.toUpperCase();
        difficultyEl.dataset.difficulty = q.difficulty;
      }
      if (typeEl) {
        typeEl.textContent = q.type.toUpperCase();
      }
      if (titleEl) titleEl.textContent = q.title;
      if (promptEl) promptEl.textContent = q.prompt;

      // Reset text input area
      var textarea = document.getElementById('user-answer-text');
      if (textarea) {
        textarea.value = '';
        textarea.disabled = false;
        textarea.focus();
      }

      // Start timer
      var self = this;
      
      // Setup Voice Mode if enabled
      if (this.config.voiceMode) {
        this.initSpeechRecognition();
      } else {
        var voiceControls = document.getElementById('voice-input-controls');
        if (voiceControls) voiceControls.style.display = 'none';
      }

      this.currentQuestionStartTime = Date.now();
      window.Timer.start(this.config.timePerQuestion, function () {
        // Time ran out handler
        window.App.showToast('Time ran out! Auto-submitting response.', 'warning');
        self.submitAnswer();
      });
    },

    submitAnswer: function () {
      // 1. Capture elapsed time and text
      var timeSpent = window.Timer.stop();
      var textarea = document.getElementById('user-answer-text');
      
      this.currentAnswer = textarea ? textarea.value.trim() : '';
      if (textarea) textarea.disabled = true;

      // Stop voice mode if enabled
      if (this.config.voiceMode) {
        this.stopSpeechRecognition();
      }

      // Render Speech/Filler Words Analytics
      var speechCard = document.getElementById('speech-analytics-card');
      if (this.config.voiceMode) {
        var analytics = this.analyzeFillerWords(this.currentAnswer);
        var totalWords = this.currentAnswer.split(/\s+/).filter(Boolean).length;
        var percentage = totalWords > 0 ? Math.round((analytics.total / totalWords) * 100) : 0;
        
        var summaryEl = document.getElementById('speech-analytics-summary');
        if (summaryEl) {
          summaryEl.textContent = `You spoke ${totalWords} words. We detected ${analytics.total} filler words (${percentage}% of your speech).`;
        }

        var breakdownEl = document.getElementById('filler-words-breakdown');
        if (breakdownEl) {
          breakdownEl.innerHTML = '';
          Object.keys(analytics.breakdown).forEach(function (word) {
            var count = analytics.breakdown[word];
            if (count > 0) {
              var badge = document.createElement('span');
              badge.className = 'badge badge-inactive';
              badge.style.fontSize = '0.75rem';
              badge.style.padding = '4px 8px';
              badge.style.background = 'rgba(239, 68, 68, 0.15)';
              badge.style.color = 'var(--error)';
              badge.textContent = `"${word}": ${count}`;
              breakdownEl.appendChild(badge);
            }
          });
          if (breakdownEl.children.length === 0) {
            breakdownEl.innerHTML = '<span class="badge badge-active" style="font-size:0.75rem; padding:4px 8px; background:rgba(16, 185, 129, 0.15); color:var(--success);">🎉 Clean speech! No filler words detected.</span>';
          }
        }
        if (speechCard) speechCard.style.display = 'block';
      } else {
        if (speechCard) speechCard.style.display = 'none';
      }

      // 2. Hide modals / AI Feedback block, reset ratings
      var aiCard = document.getElementById('ai-feedback-card');
      var modelAnswerCard = document.getElementById('model-answer-card');
      if (aiCard) aiCard.style.display = 'none';
      if (modelAnswerCard) modelAnswerCard.style.display = 'none';

      window.Scoring.resetScores();

      // Show model answer inside evaluation area
      this.showModelAnswer();

      // 3. Move view to Eval Screen
      window.App.navigate('interview-eval');
    },

    showModelAnswer: function () {
      var card = document.getElementById('model-answer-card');
      var content = document.getElementById('model-answer-content');
      var currentQuestion = this.questions[this.currentIndex];

      if (card && currentQuestion) {
        // Reset tabs to default (first tab active, others hidden)
        var tabs = card.querySelectorAll('.sol-tab');
        tabs.forEach(function (t, idx) {
          if (idx === 0) {
            t.classList.add('active');
            t.style.borderColor = 'var(--accent-primary)';
            t.style.color = 'var(--text-primary)';
          } else {
            t.classList.remove('active');
            t.style.borderColor = 'transparent';
            t.style.color = 'var(--text-secondary)';
          }
        });

        var contents = card.querySelectorAll('.sol-tab-content');
        contents.forEach(function (c, idx) {
          c.style.display = idx === 0 ? 'block' : 'none';
        });

        // 1. Model Answer narrative
        if (content) {
          content.innerHTML = currentQuestion.ideal_answer.replace(/\n/g, '<br>');
        }

        // Helper to fill arrays into HTML list elements
        var populateList = function (listId, arrayData, fallbackText) {
          var listEl = document.getElementById(listId);
          if (!listEl) return;
          listEl.innerHTML = '';
          
          var data = arrayData;
          if (typeof data === 'string') {
            try {
              data = JSON.parse(data);
            } catch (e) {
              data = null;
            }
          }

          if (Array.isArray(data) && data.length > 0) {
            data.forEach(function (item) {
              var li = document.createElement('li');
              li.style.marginBottom = 'var(--space-2)';
              li.textContent = item;
              listEl.appendChild(li);
            });
          } else {
            var li = document.createElement('li');
            li.style.fontStyle = 'italic';
            li.style.color = 'var(--text-muted)';
            li.textContent = fallbackText || 'No specific items recorded.';
            listEl.appendChild(li);
          }
        };

        // 2. Keywords and steps
        populateList('model-keywords-content', currentQuestion.key_steps, 'No specific keywords or key steps listed.');

        // 3. Pitfalls
        populateList('model-pitfalls-content', currentQuestion.pitfalls, 'No specific pitfalls recorded.');

        // 4. Criteria
        populateList('model-criteria-content', currentQuestion.evaluation_criteria, 'No evaluation criteria checklists recorded.');

        card.style.display = '';
      }
    },

    requestAIFeedback: async function () {
      var aiCard = document.getElementById('ai-feedback-card');
      var loading = document.getElementById('ai-feedback-loading');
      var content = document.getElementById('ai-feedback-content');
      var reqBtn = document.getElementById('request-ai-feedback-btn');

      if (!aiCard || !loading || !content) return;

      aiCard.style.display = '';
      loading.style.display = '';
      content.style.display = 'none';
      if (reqBtn) reqBtn.disabled = true;

      try {
        var currentQuestion = this.questions[this.currentIndex];
        
        var res = await window.API.ai.getFeedback({
          question_id: currentQuestion.id,
          user_answer: this.currentAnswer
        });

        if (!res.success || !res.data || !res.data.feedback) {
          throw new Error('Failed to retrieve AI analysis');
        }

        var fb = res.data.feedback;
        
        // Cache feedback on the response
        this.questions[this.currentIndex].ai_feedback = fb;

        // Render Feedback fields
        var scoreBadge = document.getElementById('ai-overall-score');
        var strengthsList = document.getElementById('ai-strengths');
        var improvementsList = document.getElementById('ai-improvements');
        var detailedText = document.getElementById('ai-detailed-feedback');
        var suggestionsList = document.getElementById('ai-framework-suggestions');

        if (scoreBadge) scoreBadge.textContent = fb.overall_score;
        
        if (strengthsList) {
          strengthsList.innerHTML = fb.strengths.map(s => `<li>${s}</li>`).join('');
        }
        if (improvementsList) {
          improvementsList.innerHTML = fb.improvements.map(i => `<li>${i}</li>`).join('');
        }
        if (detailedText) {
          detailedText.textContent = fb.detailed_feedback;
        }
        if (suggestionsList) {
          suggestionsList.innerHTML = fb.framework_suggestions.map(s => `<li>${s}</li>`).join('');
        }

        loading.style.display = 'none';
        content.style.display = '';
      } catch (err) {
        console.error('Request AI feedback failed:', err);
        window.App.showToast(err.message || 'AI feedback service offline', 'error');
        aiCard.style.display = 'none';
      } finally {
        if (reqBtn) reqBtn.disabled = false;
      }
    },

    submitEvaluation: async function () {
      var submitBtn = document.getElementById('submit-eval-btn');
      if (submitBtn) submitBtn.disabled = true;

      try {
        var scores = window.Scoring.getScores();
        
        // Validation: require all fields rated
        if (!scores.structure || !scores.analysis || !scores.communication || !scores.creativity) {
          window.App.showToast('Please rate your performance across all categories.', 'warning');
          if (submitBtn) submitBtn.disabled = false;
          return;
        }

        var currentQuestion = this.questions[this.currentIndex];
        var elapsed = Math.floor((Date.now() - this.currentQuestionStartTime) / 1000);
        
        var responsePayload = {
          question_id: currentQuestion.id,
          user_answer: this.currentAnswer,
          structure_score: scores.structure,
          analysis_score: scores.analysis,
          communication_score: scores.communication,
          creativity_score: scores.creativity,
          time_spent: elapsed,
          ai_feedback: currentQuestion.ai_feedback || null
        };

        // Submit response to server
        var res = await window.API.sessions.addResponse(this.sessionId, responsePayload);
        if (!res.success) {
          throw new Error('Failed to save evaluation to database');
        }

        // Cache response locally
        this.responses.push({
          question: currentQuestion,
          scores: scores,
          overall: window.Scoring.calculateOverall(scores)
        });

        // Loop flow
        var nextIdx = this.currentIndex + 1;
        if (nextIdx < this.config.count) {
          window.App.navigate('interview-active');
          this.loadQuestion(nextIdx);
        } else {
          await this.completeSession();
        }

      } catch (err) {
        console.error('Submit evaluation error:', err);
        window.App.showToast(err.message || 'Failed to submit evaluation', 'error');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    },

    completeSession: async function () {
      try {
        var res = await window.API.sessions.complete(this.sessionId);
        if (!res.success) {
          throw new Error('Failed to complete session record');
        }
        
        // Route to results dashboard
        window.App.navigate('interview-results');
        this.renderResults();
        
      } catch (err) {
        console.error('Complete session error:', err);
        window.App.showToast('Session score finalization failed', 'error');
      }
    },

    renderResults: function () {
      var self = this;
      
      // Compute global aggregates
      var count = this.responses.length;
      if (count === 0) return;

      var totalOverall = 0;
      var structure = 0, analysis = 0, communication = 0, creativity = 0;

      this.responses.forEach(function (r) {
        totalOverall += r.overall;
        structure += r.scores.structure;
        analysis += r.scores.analysis;
        communication += r.scores.communication;
        creativity += r.scores.creativity;
      });

      var avgOverall = parseFloat((totalOverall / count).toFixed(1));
      var avgStr = parseFloat((structure / count).toFixed(1));
      var avgAna = parseFloat((analysis / count).toFixed(1));
      var avgCom = parseFloat((communication / count).toFixed(1));
      var avgCre = parseFloat((creativity / count).toFixed(1));

      // 1. Overall Ring Animation
      var scoreValText = document.querySelector('#view-interview-results #results-overall-score');
      var circle = document.getElementById('results-score-circle');
      if (scoreValText) scoreValText.textContent = avgOverall;
      if (circle) {
        window.Scoring.animateScoreRing(circle, avgOverall, 5.0);
      }

      // 2. Breakdown bars animations
      var bars = {
        'structure': avgStr,
        'analysis': avgAna,
        'communication': avgCom,
        'creativity': avgCre
      };

      Object.keys(bars).forEach(function (key) {
        var fillEl = document.getElementById('breakdown-' + key);
        var valEl = document.getElementById('breakdown-' + key + '-val');
        if (fillEl) window.Scoring.animateBreakdownBar(fillEl, bars[key], 5.0);
        if (valEl) valEl.textContent = bars[key];
      });

      // 3. Question Reviews List
      var reviewList = document.getElementById('results-questions-review');
      if (reviewList) {
        reviewList.innerHTML = '<h3>📋 Question Review</h3>';
        
        this.responses.forEach(function (r, idx) {
          var reviewCard = document.createElement('div');
          reviewCard.className = 'review-question-card';
          
          reviewCard.innerHTML = `
            <div class="review-question-info">
              <span class="text-xs text-muted">Question ${idx + 1}</span>
              <div class="review-question-title">${r.question.title}</div>
            </div>
            <div class="review-question-score">${r.overall} <span style="font-size:0.75rem; font-weight:normal; color:var(--text-muted);">/ 5</span></div>
          `;
          
          reviewCard.addEventListener('click', function () {
            // Open full study view in modal
            window.Study.openQuestionModal(r.question);
          });

          reviewList.appendChild(reviewCard);
        });
      }
    },

    shuffleArray: function (array) {
      var arr = array.slice();
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
      }
      return arr;
    },

    recognition: null,
    isRecording: false,

    initSpeechRecognition: function () {
      var self = this;
      var voiceControls = document.getElementById('voice-input-controls');
      var recordBtn = document.getElementById('voice-record-btn');
      var statusText = document.getElementById('voice-status-text');
      var pulseRing = document.getElementById('voice-pulse-ring');
      var textarea = document.getElementById('user-answer-text');

      if (!voiceControls || !recordBtn) return;

      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        window.App.showToast('Speech Recognition not supported in this browser. Falling back to text mode.', 'warning');
        voiceControls.style.display = 'none';
        return;
      }

      voiceControls.style.display = 'flex';
      
      // Reset state
      this.isRecording = false;
      recordBtn.textContent = '🎤';
      recordBtn.style.background = '';
      if (pulseRing) pulseRing.style.display = 'none';
      statusText.textContent = 'Voice mode active. Click mic to speak.';

      var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';

      var finalTranscript = '';

      this.recognition.onstart = function () {
        self.isRecording = true;
        recordBtn.textContent = '⏹️';
        recordBtn.style.background = 'rgba(239, 68, 68, 0.2)';
        if (pulseRing) pulseRing.style.display = 'block';
        statusText.textContent = 'Listening... Speak now.';
      };

      this.recognition.onresult = function (event) {
        var interimTranscript = '';
        for (var i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        if (textarea) {
          textarea.value = finalTranscript + interimTranscript;
        }
      };

      this.recognition.onerror = function (event) {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          window.App.showToast('Microphone access denied. Enable permissions in browser.', 'error');
          self.stopSpeechRecognition();
        }
      };

      this.recognition.onend = function () {
        if (self.isRecording) {
          try {
            self.recognition.start();
          } catch (e) {
            console.error('Error restarting recognition:', e);
          }
        } else {
          recordBtn.textContent = '🎤';
          recordBtn.style.background = '';
          if (pulseRing) pulseRing.style.display = 'none';
          statusText.textContent = 'Voice input paused. Click mic to resume.';
        }
      };

      // Toggle recording on click
      var newRecordBtn = recordBtn.cloneNode(true);
      recordBtn.parentNode.replaceChild(newRecordBtn, recordBtn);
      
      newRecordBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (self.isRecording) {
          self.stopSpeechRecognition();
        } else {
          finalTranscript = textarea ? textarea.value : '';
          try {
            self.recognition.start();
          } catch (err) {
            console.error('Error starting speech recognition:', err);
          }
        }
      });
    },

    stopSpeechRecognition: function () {
      this.isRecording = false;
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch (e) {
          console.error('Error stopping speech recognition:', e);
        }
      }
      var recordBtn = document.getElementById('voice-record-btn');
      var pulseRing = document.getElementById('voice-pulse-ring');
      var statusText = document.getElementById('voice-status-text');
      if (recordBtn) {
        recordBtn.textContent = '🎤';
        recordBtn.style.background = '';
      }
      if (pulseRing) pulseRing.style.display = 'none';
      if (statusText) statusText.textContent = 'Voice input paused. Click mic to resume.';
    },

    analyzeFillerWords: function (text) {
      if (!text) return { total: 0, breakdown: {} };
      var words = text.toLowerCase().split(/[\s,.\/#!$%\^&\*;:{}=\-_`~()?]+/);
      var fillerWords = ['like', 'um', 'uh', 'actually', 'basically', 'literally', 'you know'];
      var counts = {};
      var total = 0;

      fillerWords.forEach(function (w) {
        counts[w] = 0;
      });

      words.forEach(function (word) {
        if (counts[word] !== undefined) {
          counts[word]++;
          total++;
        }
      });

      var lowerText = text.toLowerCase();
      var youKnowCount = (lowerText.match(/you know/g) || []).length;
      if (youKnowCount > 0) {
        counts['you know'] = youKnowCount;
        total += youKnowCount;
      }

      return { total: total, breakdown: counts };
    }
  };

  window.Interview = Interview;
})();
