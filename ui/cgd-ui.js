/* CGD UI — behaviours for cgd-ui.css.                       DRAFT
 * Version: 0.1.0 (pre-release)
 *
 * Vendored copy: do not edit. Override in your project's own CSS, and report
 * gaps to comms. https://github.com/Center-for-Global-Development/cgd-interactive-toolkit/tree/main/ui
 *
 * No dependencies, no build step. Load it at the end of <body>:
 *
 *   <script src="shared/cgd-ui/cgd-ui.js"></script>
 *
 * On DOMContentLoaded it enhances everything already on the page. If your
 * code adds controls later, call CGD.ui.init(container) on the new markup;
 * init is safe to call repeatedly.
 *
 * Every component here starts from a native element and still works if this
 * file fails to load: a combobox is a <select>, a dual range is two sliders.
 */
(function () {
  'use strict';

  var CGD = (window.CGD = window.CGD || {});
  var uid = 0;
  function nextId(prefix) { uid += 1; return 'cgd-' + prefix + '-' + uid; }

  function once(el, key) {
    if (el['__cgd_' + key]) return false;
    el['__cgd_' + key] = true;
    return true;
  }

  // Case- and accent-insensitive, so "cote" finds "Côte d'Ivoire".
  function fold(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  /* ------------------------------------------------------- range fill + value
   *
   * Keeps --cgd-range-pct current for the track fill, and writes the value
   * into any <output for="id">. On the output, data-prefix / data-suffix wrap
   * the number and data-format="number" adds thousands separators.
   */
  function pct(input) {
    var min = Number(input.min || 0);
    var max = Number(input.max || 100);
    return max === min ? 0 : (Number(input.value) - min) / (max - min);
  }

  function formatFor(output, value) {
    var v = output.dataset.format === 'number' ? Number(value).toLocaleString('en-US') : value;
    return (output.dataset.prefix || '') + v + (output.dataset.suffix || '');
  }

  function updateOutputs(root, input) {
    if (!input.id) return;
    var doc = input.ownerDocument;
    var outputs = doc.querySelectorAll('output');
    for (var i = 0; i < outputs.length; i++) {
      var out = outputs[i];
      var ids = (out.htmlFor && out.htmlFor.value ? out.htmlFor.value : out.getAttribute('for') || '').split(/\s+/);
      if (ids.indexOf(input.id) === -1) continue;
      out.textContent = ids.map(function (id) {
        var el = doc.getElementById(id);
        return el ? formatFor(out, el.value) : '';
      }).join(out.dataset.separator || '–');
    }
  }

  function initRange(input) {
    if (!once(input, 'range')) return;
    if (input.closest('.cgd-range-dual')) return; // the dual range owns these
    function sync() {
      input.style.setProperty('--cgd-range-pct', pct(input));
      updateOutputs(document, input);
    }
    input.addEventListener('input', sync);
    sync();
  }

  /* ------------------------------------------------------------ dual range
   *
   * <div class="cgd-range-dual">
   *   <input type="range" class="cgd-range" id="start" aria-label="Start year" …>
   *   <input type="range" class="cgd-range" id="end"   aria-label="End year"   …>
   * </div>
   *
   * The two thumbs cannot cross. Listen for `input` / `change` on either
   * input, or on the wrapper (the events bubble).
   */
  function initDualRange(wrap) {
    if (!once(wrap, 'dual')) return;
    var inputs = wrap.querySelectorAll('input[type="range"]');
    if (inputs.length !== 2) return;
    var lo = inputs[0];
    var hi = inputs[1];

    function sync(moved) {
      var a = Number(lo.value);
      var b = Number(hi.value);
      if (a > b) {
        if (moved === hi) hi.value = a; else lo.value = b;
      }
      wrap.style.setProperty('--cgd-lo', pct(lo));
      wrap.style.setProperty('--cgd-hi', pct(hi));
      // When both thumbs sit at the top of the range, the low thumb must be
      // on top or it can never be dragged back down.
      var loOnTop = Number(lo.value) >= Number(lo.max || 100);
      lo.classList.toggle('is-top', loOnTop || moved === lo);
      hi.classList.toggle('is-top', !loOnTop && moved !== lo);
      updateOutputs(document, lo);
    }
    lo.addEventListener('input', function () { sync(lo); });
    hi.addEventListener('input', function () { sync(hi); });
    sync();
  }

  /* ------------------------------------------------- searchable picker
   *
   * <label class="cgd-label" for="country">Country</label>
   * <select id="country" class="cgd-select" data-cgd-combobox
   *         data-placeholder="Search countries">
   *   <option value="ALL">All countries</option>
   *   <optgroup label="Countries">
   *     <option value="CIV" data-keywords="Ivory Coast">Côte d'Ivoire</option>
   *   </optgroup>
   * </select>
   *
   * Becomes an ARIA 1.2 combobox: type to filter, arrows to move, Enter to
   * pick, Escape to back out. The original select stays in the DOM, hidden,
   * and is the source of truth — read select.value and listen for `change`
   * on it exactly as you would without this script. data-keywords adds
   * search terms that aren't shown (ISO codes, alternative names).
   *
   * If your code changes the select's options or value, call
   * CGD.ui.refresh(select) afterwards.
   */
  function readOptions(select) {
    var items = [];
    var children = select.children;
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (node.tagName === 'OPTGROUP') {
        items.push({ group: node.label });
        for (var j = 0; j < node.children.length; j++) items.push(optionItem(node.children[j]));
      } else if (node.tagName === 'OPTION') {
        items.push(optionItem(node));
      }
    }
    return items;
  }

  function optionItem(opt) {
    var text = opt.textContent.trim();
    return {
      value: opt.value,
      label: text,
      disabled: opt.disabled,
      search: fold(text + ' ' + opt.value + ' ' + (opt.dataset.keywords || ''))
    };
  }

  function initCombobox(select) {
    if (!once(select, 'combobox')) return;

    var wrap = document.createElement('div');
    wrap.className = 'cgd-combobox';
    var input = document.createElement('input');
    var list = document.createElement('ul');
    var status = document.createElement('div');

    var inputId = select.id ? select.id + '-combobox' : nextId('combobox');
    var listId = nextId('listbox');

    input.type = 'text';
    input.id = inputId;
    input.className = 'cgd-input cgd-combobox__input';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', listId);
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('spellcheck', 'false');
    input.placeholder = select.dataset.placeholder || 'Search';
    if (select.getAttribute('aria-label')) input.setAttribute('aria-label', select.getAttribute('aria-label'));
    if (select.disabled) input.disabled = true;

    list.id = listId;
    list.className = 'cgd-combobox__list';
    list.setAttribute('role', 'listbox');
    list.hidden = true;

    status.className = 'cgd-sr-only';
    status.setAttribute('aria-live', 'polite');

    // Labels that pointed at the select now point at the input.
    if (select.id) {
      var labels = document.querySelectorAll('label[for="' + select.id + '"]');
      for (var i = 0; i < labels.length; i++) {
        labels[i].htmlFor = inputId;
        if (!labels[i].id) labels[i].id = nextId('label');
        list.setAttribute('aria-labelledby', labels[i].id);
      }
    }

    select.hidden = true;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.parentNode.insertBefore(wrap, select.nextSibling);
    wrap.appendChild(input);
    wrap.appendChild(list);
    wrap.appendChild(status);

    var items = [];
    var visible = [];   // option items currently rendered, in order
    var active = -1;    // index into visible

    function selectedLabel() {
      var opt = select.options[select.selectedIndex];
      return opt ? opt.textContent.trim() : '';
    }

    function render(query) {
      var q = fold(query.trim());
      list.textContent = '';
      visible = [];
      var pendingGroup = null;
      items.forEach(function (item) {
        if (item.group !== undefined) { pendingGroup = item.group; return; }
        if (q && item.search.indexOf(q) === -1) return;
        if (pendingGroup !== null) {
          var g = document.createElement('li');
          g.className = 'cgd-combobox__group';
          g.setAttribute('role', 'presentation');
          g.textContent = pendingGroup;
          list.appendChild(g);
          pendingGroup = null;
        }
        var li = document.createElement('li');
        li.id = listId + '-' + visible.length;
        li.className = 'cgd-combobox__option';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', item.value === select.value ? 'true' : 'false');
        if (item.disabled) li.setAttribute('aria-disabled', 'true');
        li.textContent = item.label;
        li.__cgdItem = item;
        list.appendChild(li);
        visible.push(li);
      });
      if (!visible.length) {
        var empty = document.createElement('li');
        empty.className = 'cgd-combobox__empty';
        empty.setAttribute('role', 'presentation');
        empty.textContent = 'No matches';
        list.appendChild(empty);
      }
      status.textContent = q ? visible.length + (visible.length === 1 ? ' result' : ' results') : '';
    }

    function setActive(index) {
      if (active > -1 && visible[active]) visible[active].classList.remove('is-active');
      active = visible.length ? Math.max(0, Math.min(index, visible.length - 1)) : -1;
      if (active > -1) {
        var li = visible[active];
        li.classList.add('is-active');
        input.setAttribute('aria-activedescendant', li.id);
        li.scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }

    function open(query) {
      render(query);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      // Start on the current selection when showing the full list.
      var start = 0;
      if (!query) {
        for (var i = 0; i < visible.length; i++) {
          if (visible[i].__cgdItem.value === select.value) { start = i; break; }
        }
      }
      setActive(start);
    }

    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }

    function choose(li) {
      var item = li && li.__cgdItem;
      if (!item || item.disabled) return;
      var changed = select.value !== item.value;
      select.value = item.value;
      input.value = item.label;
      close();
      if (changed) {
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function revert() { input.value = selectedLabel(); }

    input.addEventListener('focus', function () { input.select(); });
    input.addEventListener('click', function () { if (list.hidden) open(''); });
    input.addEventListener('input', function () { open(input.value); });
    input.addEventListener('blur', function () { close(); revert(); });

    input.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (list.hidden) open(''); else setActive(active + 1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (list.hidden) open(''); else setActive(active - 1);
          break;
        case 'PageDown':
          if (!list.hidden) { e.preventDefault(); setActive(active + 8); }
          break;
        case 'PageUp':
          if (!list.hidden) { e.preventDefault(); setActive(active - 8); }
          break;
        case 'Enter':
          if (!list.hidden && active > -1) { e.preventDefault(); choose(visible[active]); }
          break;
        case 'Escape':
          if (!list.hidden) { e.preventDefault(); close(); revert(); input.select(); }
          break;
        case 'Tab':
          close(); revert();
          break;
      }
    });

    // mousedown, not click: keeps focus in the input so blur doesn't close
    // the list before the click lands.
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) {
      var li = e.target.closest('[role="option"]');
      if (li) choose(li);
    });

    function refresh() {
      items = readOptions(select);
      input.disabled = select.disabled;
      if (document.activeElement !== input) revert();
      if (!list.hidden) open(input.value === selectedLabel() ? '' : input.value);
    }
    select.__cgdRefresh = refresh;
    select.addEventListener('change', function () { if (document.activeElement !== input) revert(); });
    refresh();
  }

  /* ------------------------------------------------------- info popovers
   *
   * <button type="button" class="cgd-info" popovertarget="def-importance"
   *         aria-label="About average importance">i</button>
   * <div id="def-importance" popover class="cgd-popover">…</div>
   *
   * The browser handles open/close, Escape and click-outside. This places
   * the popover beside its button and keeps aria-expanded honest.
   */
  function placeBeside(el, anchor) {
    var a = anchor.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var vh = document.documentElement.clientHeight;
    var gap = 6;
    var top = a.bottom + gap;
    if (top + r.height > vh - 8 && a.top - gap - r.height > 8) top = a.top - gap - r.height;
    var left = a.left + a.width / 2 - r.width / 2;
    left = Math.max(8, Math.min(left, vw - r.width - 8));
    el.style.top = Math.max(8, top) + 'px';
    el.style.left = left + 'px';
  }

  function initPopoverButton(btn) {
    if (!once(btn, 'popover')) return;
    var pop = document.getElementById(btn.getAttribute('popovertarget'));
    if (!pop) return;
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () { pop.__cgdAnchor = btn; });
    if (once(pop, 'popoverEl')) {
      pop.addEventListener('toggle', function (e) {
        var anchor = pop.__cgdAnchor || btn;
        var isOpen = e.newState === 'open';
        anchor.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) placeBeside(pop, anchor);
      });
    }
  }

  /* --------------------------------------------------------------- tooltip
   *
   * One shared tooltip for data marks. Call from your chart's hover / focus
   * handlers:
   *
   *   CGD.ui.tooltip.show({
   *     title: 'Kenya',
   *     rows: [['Remittances', '$4.2bn'], ['Share of GDP', '3.6%']],
   *     note: '2024 estimate'
   *   }, event);            // a mouse event, or an element to sit above
   *   CGD.ui.tooltip.hide();
   *
   * Content is set as text, never HTML, so data values can't inject markup.
   * Pass a DOM node instead of an object if you need a custom layout.
   */
  var tipEl = null;

  function tipNode() {
    if (tipEl && tipEl.isConnected) return tipEl;
    tipEl = document.createElement('div');
    tipEl.className = 'cgd-tooltip';
    tipEl.setAttribute('role', 'tooltip');
    tipEl.id = nextId('tooltip');
    document.body.appendChild(tipEl);
    return tipEl;
  }

  function buildTip(content) {
    if (content instanceof Node) return content;
    if (typeof content === 'string') return document.createTextNode(content);
    var frag = document.createDocumentFragment();
    if (content.title) {
      var t = document.createElement('strong');
      t.className = 'cgd-tooltip__title';
      t.textContent = content.title;
      frag.appendChild(t);
    }
    if (content.rows && content.rows.length) {
      var dl = document.createElement('dl');
      dl.className = 'cgd-tooltip__rows';
      content.rows.forEach(function (row) {
        var dt = document.createElement('dt');
        var dd = document.createElement('dd');
        dt.textContent = row[0];
        dd.textContent = row[1];
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      frag.appendChild(dl);
    }
    if (content.note) {
      var n = document.createElement('span');
      n.className = 'cgd-tooltip__note';
      n.textContent = content.note;
      frag.appendChild(n);
    }
    return frag;
  }

  var tooltip = {
    show: function (content, at) {
      var el = tipNode();
      el.textContent = '';
      el.appendChild(buildTip(content));
      var x, y, below;
      if (at && at.getBoundingClientRect) {
        var r = at.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top;
        below = r.bottom;
      } else {
        x = at ? at.clientX : 0;
        y = at ? at.clientY - 4 : 0;
        below = y + 22;
      }
      var w = el.offsetWidth;
      var h = el.offsetHeight;
      var vw = document.documentElement.clientWidth;
      var top = y - h - 10;
      if (top < 4) top = below + 10; // no room above: flip below
      var left = Math.max(8, Math.min(x - w / 2, vw - w - 8));
      el.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
      el.classList.add('is-visible');
      return el;
    },
    hide: function () {
      if (tipEl) tipEl.classList.remove('is-visible');
    }
  };

  /* ------------------------------------------------------------------ init */

  function each(root, selector, fn) {
    var nodes = root.querySelectorAll(selector);
    for (var i = 0; i < nodes.length; i++) fn(nodes[i]);
  }

  function init(root) {
    root = root || document;
    each(root, 'select[data-cgd-combobox]', initCombobox);
    each(root, '.cgd-range-dual', initDualRange);
    each(root, 'input.cgd-range', initRange);
    each(root, 'button[popovertarget]', initPopoverButton);
  }

  CGD.ui = {
    version: '0.1.0',
    init: init,
    refresh: function (select) { if (select && select.__cgdRefresh) select.__cgdRefresh(); },
    tooltip: tooltip
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { init(document); });
  } else {
    init(document);
  }
})();
