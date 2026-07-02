/* ============================================
 *  canvas.js — Interactive Whiteboard Issue Trees
 * ============================================ */
(function () {
  'use strict';

  var Canvas = {
    nodes: [], // { id, x, y, text }
    links: [], // { from, to }
    linkingNodeId: null,
    draggedNodeId: null,
    dragOffset: { x: 0, y: 0 },
    nodeCounter: 0,

    init: function () {
      var self = this;
      
      var addNodeBtn = document.getElementById('canvas-add-node-btn');
      var clearBtn = document.getElementById('canvas-clear-btn');
      var exportBtn = document.getElementById('canvas-export-btn');
      var viewport = document.getElementById('canvas-viewport');
      
      if (addNodeBtn) {
        addNodeBtn.addEventListener('click', function () {
          self.addNode('Double-click to edit node', 150, 150);
        });
      }
      
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          self.clearBoard();
        });
      }
      
      if (exportBtn) {
        exportBtn.addEventListener('click', function () {
          self.exportAsPNG();
        });
      }

      if (viewport) {
        // Setup pan drag on viewport background
        var isPanning = false;
        var startPan = { x: 0, y: 0 };
        var scrollStart = { left: 0, top: 0 };

        viewport.addEventListener('mousedown', function (e) {
          if (e.target === viewport || e.target.id === 'canvas-board') {
            isPanning = true;
            viewport.style.cursor = 'grabbing';
            startPan.x = e.clientX;
            startPan.y = e.clientY;
            scrollStart.left = viewport.scrollLeft;
            scrollStart.top = viewport.scrollTop;
          }
        });

        window.addEventListener('mousemove', function (e) {
          if (isPanning) {
            var dx = e.clientX - startPan.x;
            var dy = e.clientY - startPan.y;
            viewport.scrollLeft = scrollStart.left - dx;
            viewport.scrollTop = scrollStart.top - dy;
          }
        });

        window.addEventListener('mouseup', function () {
          if (isPanning) {
            isPanning = false;
            viewport.style.cursor = 'grab';
          }
        });
      }

      // Add default initial nodes for demonstration
      this.resetBoard();
    },

    resetBoard: function () {
      this.nodes = [];
      this.links = [];
      this.nodeCounter = 0;
      this.linkingNodeId = null;
      
      var nodesContainer = document.getElementById('canvas-nodes');
      if (nodesContainer) nodesContainer.innerHTML = '';
      this.updateSVG();

      // Create a nice default Profit tree
      this.addNode('Optimize Profits', 100, 200);
      this.addNode('Increase Revenues', 360, 100);
      this.addNode('Decrease Costs', 360, 300);
      
      this.addNode('Re-price Products', 620, 40);
      this.addNode('Increase Volumes', 620, 160);
      this.addNode('Lower Fixed Costs', 620, 260);
      this.addNode('Lower Variable Costs', 620, 360);

      // Create default links
      this.addLink(0, 1);
      this.addLink(0, 2);
      this.addLink(1, 3);
      this.addLink(1, 4);
      this.addLink(2, 5);
      this.addLink(2, 6);
    },

    clearBoard: function () {
      var self = this;
      window.Admin.showConfirm('Clear this whiteboard? All nodes and link connectors will be permanently removed.', function () {
        self.nodes = [];
        self.links = [];
        self.nodeCounter = 0;
        self.linkingNodeId = null;
        
        var nodesContainer = document.getElementById('canvas-nodes');
        if (nodesContainer) nodesContainer.innerHTML = '';
        self.updateSVG();
        window.App.showToast('Workspace cleared', 'info');
      });
    },

    addNode: function (text, x, y) {
      var id = this.nodeCounter++;
      var node = { id: id, x: x, y: y, text: text };
      this.nodes.push(node);

      this.renderNode(node);
      this.updateSVG();
      return id;
    },

    renderNode: function (node) {
      var self = this;
      var container = document.getElementById('canvas-nodes');
      if (!container) return;

      var card = document.createElement('div');
      card.className = 'canvas-node-card';
      card.id = 'canvas-node-' + node.id;
      card.style.position = 'absolute';
      card.style.left = node.x + 'px';
      card.style.top = node.y + 'px';
      card.style.pointerEvents = 'auto'; // allow clicks inside absolute parent
      
      // Styling matching Liquid Glass Theme
      card.style.background = 'rgba(26, 31, 78, 0.8)';
      card.style.backdropFilter = 'blur(12px)';
      card.style.border = '1px solid rgba(255, 255, 255, 0.12)';
      card.style.borderRadius = 'var(--radius-md)';
      card.style.padding = 'var(--space-3)';
      card.style.width = '200px';
      card.style.color = '#f1f5f9';
      card.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
      card.style.transition = 'box-shadow 0.2s ease, border-color 0.2s ease';

      card.innerHTML = `
        <div class="node-drag-handle" style="cursor:move; height:12px; background:rgba(255,255,255,0.06); border-radius:4px; margin-bottom:8px;" title="Drag card"></div>
        <textarea style="background:transparent; border:none; color:#fff; font-size:0.85rem; width:100%; height:48px; resize:none; outline:none; padding:0; line-height:1.4;" class="node-input">${node.text}</textarea>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; border-top:1px solid rgba(255,255,255,0.08); padding-top:6px;">
          <button class="node-btn link-btn" style="font-size:0.7rem; color:var(--accent-primary); font-weight:600;">🔗 Link</button>
          <button class="node-btn delete-btn" style="font-size:0.7rem; color:var(--error);">🗑️ Delete</button>
        </div>
      `;

      // Textarea sync
      var input = card.querySelector('.node-input');
      input.addEventListener('input', function () {
        node.text = input.value;
      });

      // Link trigger
      var linkBtn = card.querySelector('.link-btn');
      linkBtn.addEventListener('click', function () {
        self.handleLinkClick(node.id, linkBtn);
      });

      // Delete trigger
      var deleteBtn = card.querySelector('.delete-btn');
      deleteBtn.addEventListener('click', function () {
        self.deleteNode(node.id);
      });

      // Drag and Drop implementation
      var handle = card.querySelector('.node-drag-handle');
      handle.addEventListener('mousedown', function (e) {
        e.preventDefault();
        self.draggedNodeId = node.id;
        self.dragOffset.x = e.clientX - node.x;
        self.dragOffset.y = e.clientY - node.y;
        card.style.border = '1px solid var(--accent-primary)';
        card.style.boxShadow = '0 10px 24px rgba(99, 102, 241, 0.25)';
      });

      window.addEventListener('mousemove', function (e) {
        if (self.draggedNodeId === node.id) {
          node.x = e.clientX - self.dragOffset.x;
          node.y = e.clientY - self.dragOffset.y;
          
          // Clamp inside board boundaries
          if (node.x < 0) node.x = 0;
          if (node.y < 0) node.y = 0;
          if (node.x > 2800) node.x = 2800;
          if (node.y > 2800) node.y = 2800;

          card.style.left = node.x + 'px';
          card.style.top = node.y + 'px';
          self.updateSVG();
        }
      });

      window.addEventListener('mouseup', function () {
        if (self.draggedNodeId === node.id) {
          self.draggedNodeId = null;
          card.style.border = '1px solid rgba(255, 255, 255, 0.12)';
          card.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)';
        }
      });

      container.appendChild(card);
    },

    deleteNode: function (id) {
      // Remove element
      var el = document.getElementById('canvas-node-' + id);
      if (el) el.remove();

      // Remove from nodes array
      this.nodes = this.nodes.filter(n => n.id !== id);

      // Remove links referencing this node
      this.links = this.links.filter(l => l.from !== id && l.to !== id);

      // Update lines
      this.updateSVG();
    },

    handleLinkClick: function (id, btn) {
      if (this.linkingNodeId === null) {
        // Start linking
        this.linkingNodeId = id;
        btn.textContent = '📍 Click Target';
        btn.style.color = 'var(--warning)';
        window.App.showToast('Select another node to create the connection', 'info');
      } else {
        // Complete linking
        if (this.linkingNodeId === id) {
          // Clicked same node, cancel
          this.cancelLinking();
          return;
        }

        // Add connection
        this.addLink(this.linkingNodeId, id);
        this.cancelLinking();
        window.App.showToast('Nodes connected', 'success');
      }
    },

    cancelLinking: function () {
      this.linkingNodeId = null;
      var buttons = document.querySelectorAll('.link-btn');
      buttons.forEach(function (btn) {
        btn.textContent = '🔗 Link';
        btn.style.color = 'var(--accent-primary)';
      });
    },

    addLink: function (fromId, toId) {
      // Avoid duplicate links
      var exists = this.links.some(l => (l.from === fromId && l.to === toId) || (l.from === toId && l.to === fromId));
      if (!exists) {
        this.links.push({ from: fromId, to: toId });
        this.updateSVG();
      }
    },

    updateSVG: function () {
      var svg = document.getElementById('canvas-svg');
      if (!svg) return;

      // Clear existing paths (keep defs filter)
      var paths = svg.querySelectorAll('path');
      paths.forEach(p => p.remove());

      var self = this;
      this.links.forEach(function (l) {
        var fromNode = self.nodes.find(n => n.id === l.from);
        var toNode = self.nodes.find(n => n.id === l.to);

        if (fromNode && toNode) {
          // Card dimensions are 200px width, roughly 100px height.
          // Connection points: right edge of fromNode, left edge of toNode.
          // Or draw straight/bezier center-to-center.
          var x1 = fromNode.x + 200;
          var y1 = fromNode.y + 45;
          var x2 = toNode.x;
          var y2 = toNode.y + 45;

          // If fromNode is to the right of toNode, swap connection points
          if (fromNode.x > toNode.x) {
            x1 = fromNode.x;
            x2 = toNode.x + 200;
          }

          var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          
          // Draw smooth S-curve
          var controlPointOffset = Math.abs(x2 - x1) * 0.5;
          var d = `M ${x1} ${y1} C ${x1 + controlPointOffset} ${y1}, ${x2 - controlPointOffset} ${y2}, ${x2} ${y2}`;
          
          path.setAttribute('d', d);
          path.setAttribute('fill', 'none');
          path.setAttribute('stroke', 'rgba(99, 102, 241, 0.6)');
          path.setAttribute('stroke-width', '3');
          path.setAttribute('filter', 'url(#liquid-glow)');
          
          svg.appendChild(path);
        }
      });
    },

    exportAsPNG: function () {
      var self = this;
      
      // We will create a temporary canvas and draw the nodes and paths onto it.
      var canvas = document.createElement('canvas');
      var ctx = canvas.getContext('2d');

      // Set canvas size (covering the bounding box of all nodes plus padding)
      if (this.nodes.length === 0) {
        window.App.showToast('Whiteboard is empty', 'warning');
        return;
      }

      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      this.nodes.forEach(function (n) {
        if (n.x < minX) minX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.x + 200 > maxX) maxX = n.x + 200;
        if (n.y + 100 > maxY) maxY = n.y + 100;
      });

      // Add margins
      var padding = 50;
      minX -= padding;
      minY -= padding;
      maxX += padding;
      maxY += padding;

      var width = maxX - minX;
      var height = maxY - minY;

      canvas.width = width;
      canvas.height = height;

      // Draw background (dark color)
      ctx.fillStyle = '#0a0e27';
      ctx.fillRect(0, 0, width, height);

      // Draw grid dots
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (var gx = 0; gx < width; gx += 24) {
        for (var gy = 0; gy < height; gy += 24) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      // Draw links
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 3;
      this.links.forEach(function (l) {
        var fromNode = self.nodes.find(n => n.id === l.from);
        var toNode = self.nodes.find(n => n.id === l.to);

        if (fromNode && toNode) {
          var x1 = (fromNode.x + 200) - minX;
          var y1 = (fromNode.y + 45) - minY;
          var x2 = toNode.x - minX;
          var y2 = (toNode.y + 45) - minY;

          if (fromNode.x > toNode.x) {
            x1 = fromNode.x - minX;
            x2 = (toNode.x + 200) - minX;
          }

          ctx.beginPath();
          var cpOffset = Math.abs(x2 - x1) * 0.5;
          ctx.moveTo(x1, y1);
          ctx.bezierCurveTo(x1 + cpOffset, y1, x2 - cpOffset, y2, x2, y2);
          ctx.stroke();
        }
      });

      // Draw nodes
      this.nodes.forEach(function (n) {
        var nx = n.x - minX;
        var ny = n.y - minY;
        var nw = 200;
        var nh = 80;

        // Draw card background
        ctx.fillStyle = '#111638';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        
        // Rounded rect helper
        ctx.beginPath();
        ctx.roundRect(nx, ny, nw, nh, 8);
        ctx.fill();
        ctx.stroke();

        // Draw handle banner
        ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
        ctx.beginPath();
        ctx.roundRect(nx, ny, nw, 10, [8, 8, 0, 0]);
        ctx.fill();

        // Draw text
        ctx.fillStyle = '#f1f5f9';
        ctx.font = 'bold 12px sans-serif';
        
        // Text wrapping
        var text = n.text;
        var words = text.split(' ');
        var line = '';
        var lines = [];
        var maxWidth = 180;
        var lineHeight = 16;

        for (var nWord = 0; nWord < words.length; nWord++) {
          var testLine = line + words[nWord] + ' ';
          var metrics = ctx.measureText(testLine);
          if (metrics.width > maxWidth && nWord > 0) {
            lines.push(line);
            line = words[nWord] + ' ';
          } else {
            line = testLine;
          }
        }
        lines.push(line);

        var textY = ny + 26;
        lines.slice(0, 3).forEach(function (lText) {
          ctx.fillText(lText.trim(), nx + 10, textY);
          textY += lineHeight;
        });
      });

      // Export file download link trigger
      var dataUrl = canvas.toDataURL('image/png');
      var link = document.createElement('a');
      link.download = 'case-mapping-tree.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.App.showToast('Canvas image exported successfully!', 'success');
    }
  };

  window.Canvas = Canvas;
})();
