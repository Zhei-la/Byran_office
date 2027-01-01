
(function () {
  // mobile nav
  var t = document.getElementById('navToggle'), n = document.getElementById('siteNav');
  if (t && n) {
    t.addEventListener('click', function () {
      var o = n.classList.toggle('open');
      t.setAttribute('aria-expanded', o ? 'true' : 'false'); t.setAttribute('aria-label', o ? '메뉴 닫기' : '메뉴 열기');
    });
  }

  // 기간 선택 (스레드 1개월 / 2개월 / 3개월)
  document.querySelectorAll('[data-period-card]').forEach(function (card) {
    var btns = card.querySelectorAll('[data-period]');
    // 버튼에도 data-price 등이 있으므로 버튼을 제외하고 표시 영역만 고른다
    var price = card.querySelector('[data-price]:not([data-period])');
    var unit = card.querySelector('[data-unit]:not([data-period])');
    var sub = card.querySelector('[data-sub]:not([data-period])');
    var was = card.querySelector('[data-was]:not([data-period])');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (price) price.textContent = b.dataset.price;
        if (unit) unit.textContent = b.dataset.unit;
        if (sub) sub.textContent = b.dataset.sub;
        if (was) { was.textContent = b.dataset.was || ''; was.hidden = !b.dataset.was; }
      });
    });
  });

  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return false; });
      }
    } catch (e) {}
    return Promise.resolve(false);
  }

  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var old = b.textContent;
      copyText(b.dataset.copy).then(function (ok) {
        b.textContent = ok ? '복사됨' : '길게 눌러 복사해 주세요';
        setTimeout(function () { b.textContent = old; }, 1800);
      });
    });
  });

  // 포트폴리오 필터
  var tabs = document.querySelectorAll('[data-filter]');
  if (tabs.length) {
    // 메인에서 portfolio.html#blog 처럼 들어오면 해당 서비스만 보여주기
    setTimeout(function () {
      var key = (location.hash || '').replace('#', '');
      var t = key && document.querySelector('[data-filter="' + key + '"]');
      if (t) t.click();
    }, 0);
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        var f = b.dataset.filter;
        document.querySelectorAll('[data-cat]').forEach(function (c) {
          c.hidden = c.dataset.cat !== f;
        });
        if (history.replaceState) history.replaceState(null, '', '#' + f);
      });
    });
  }

  // 포트폴리오 · 관리자에서 쓴 고객 사례 글을 서비스별 탭 맨 위에 카드로 붙이기
  var pfPanels = document.querySelectorAll('.pf-panel[data-cat]');
  if (pfPanels.length && !(window.claude && typeof window.claude.use === 'function') && window.fetch) {
    fetch('/api/portfolio', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.items || !j.items.length) return;
      var CAT = { threads: '스레드', blog: '블로그', bloghome: '홈페이지형 블로그', website: '홈페이지' };
      function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
      pfPanels.forEach(function (panel) {
        var items = j.items.filter(function (p) { return p.category === panel.dataset.cat; });
        if (!items.length) return;
        var wrap = mk('div', 'pf-cases');
        var head = mk('div', 'pf-panel-head');
        head.appendChild(mk('h2', null, '고객님 사례'));
        head.appendChild(mk('p', null, '바이란 마케팅이 맡아 운영한 사례예요. 눌러서 자세히 볼 수 있어요.'));
        wrap.appendChild(head);
        var grid = mk('div', 'pf-grid pf-stats pf-posts');
        items.forEach(function (p) {
          var card = mk('article', 'pf-card pf-real pf-post');
          var a = mk('a', 'pf-thumb pf-shot pf-stat'); a.href = p.url; a.setAttribute('aria-label', p.title + ' 자세히 보기');
          if (p.cover) { var im = mk('img'); im.src = p.cover; im.alt = p.title; im.loading = 'lazy'; a.appendChild(im); }
          else a.appendChild(mk('span', 'pf-noimg', CAT[p.category] || ''));
          card.appendChild(a);
          var meta = mk('div', 'pf-meta');
          meta.appendChild(mk('span', 'pf-cat', (CAT[p.category] || '') + ' · 고객님 사례' + (p.industry ? ' · ' + p.industry : '')));
          var h = mk('h3'); var ha = mk('a', null, p.title); ha.href = p.url; h.appendChild(ha); meta.appendChild(h);
          if (p.highlight) meta.appendChild(mk('p', 'pf-hl', p.highlight));
          if (p.summary) meta.appendChild(mk('p', 'pf-desc', p.summary));
          var go = mk('a', 'pf-go', '자세히 보기 →'); go.href = p.url; go.setAttribute('aria-hidden', 'true'); go.tabIndex = -1; meta.appendChild(go);
          card.appendChild(meta);
          grid.appendChild(card);
        });
        wrap.appendChild(grid);
        panel.insertBefore(wrap, panel.firstChild);
      });
    }).catch(function () {});
  }

  // 여러 화면 넘겨보기 (포트폴리오 카드)
  document.querySelectorAll('[data-slides]').forEach(function (box) {
    var track = box.querySelector('.pf-track'), dots = box.querySelectorAll('.pf-dots i');
    var prev = box.querySelector('.pf-prev'), next = box.querySelector('.pf-next'), cnt = box.querySelector('.pf-count');
    var n = track.children.length;
    function cur() { return Math.round(track.scrollLeft / (track.clientWidth || 1)); }
    function paint() {
      var i = cur();
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      if (prev) prev.disabled = i <= 0;
      if (next) next.disabled = i >= n - 1;
      if (cnt) cnt.textContent = (i + 1) + ' / ' + n;
    }
    function go(d) { track.scrollTo({ left: (cur() + d) * track.clientWidth, behavior: 'smooth' }); }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    var t; track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(paint, 60); });
    window.addEventListener('resize', paint);
    paint();
  });

  // 통계 사진 크게 보기
  var zooms = document.querySelectorAll('[data-zoom]');
  if (zooms.length && typeof HTMLDialogElement === 'function') {
    var lb = document.createElement('dialog'); lb.className = 'lb';
    lb.innerHTML = '<button type="button" class="lb-x" aria-label="닫기">×</button><img alt=""><p class="lb-cap"></p>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.lb-cap');
    lb.querySelector('.lb-x').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    zooms.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var im = a.querySelector('img');
        lbImg.src = a.getAttribute('href'); lbImg.alt = im ? im.alt : '';
        var fig = a.closest('figure'), fc = fig && fig.querySelector('figcaption');
        var card = a.closest('.pf-card'), h = card && card.querySelector('h3');
        lbCap.textContent = fc ? fc.textContent : h ? h.textContent : '';
        lb.showModal();
      });
    });
  }

  // 문의 접수 → 관리자 문의함에 저장
  // 실제 사이트: 같은 서버의 /api/inquiry 로 보냄 (바이란 관리자 > 문의 탭에 쌓임)
  // Claude 미리보기: 미리보기 전용 저장소(db)에 저장, admin.html 에서 확인
  var INQUIRY_API = document.body.getAttribute('data-inquiry-api') || '/api/inquiry';
  var inClaude = !!(window.claude && typeof window.claude.use === 'function');

  function saveInquiry(data) {
    if (inClaude) {
      return window.claude.use('db').then(function (db) {
        if (!db) { var e = new Error('preview'); e.code = 'preview'; throw e; }
        return db.collection('inquiries').add(data).catch(function (err) {
          var e = new Error('preview'); e.code = (err && err.code) || 'preview'; throw e;
        });
      });
    }
    return fetch(INQUIRY_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.ok) { var e = new Error(j.error || 'server'); e.server = j.error; throw e; }
        return j;
      });
    });
  }

  var form = document.getElementById('inqForm');
  if (form) {
    var status = document.getElementById('inqStatus');
    var btn = document.getElementById('inqSend');
    var done = document.getElementById('inqDone');
    var again = document.getElementById('inqAgain');
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var PHONE_RE = /^[0-9+\-\s().]{8,20}$/;


    /* ---------- 구성 선택 + 예상 비용 (문의하기 상단) ---------- */
    var quote = (function () {
      var opts = document.getElementById('qOpts');
      if (!opts) return null;
      var PRICE = { blog: { basic: 20, standard: 30 }, threads: { write: 18, care: 23 }, bloghome: 15, bloghomeWithBlog: 10, website: 30, diag: 0 };
      var CS_DETAIL = { basic: '1회 · 1시간', standard: '1주 성장 전략', premium: '1개월 밀착', vip: '3개월 집중 성장' };
      var state = { blogPlan: 'basic', blogMonths: 1, threadsPlan: 'write', threadsMonths: 1, consultPlan: 'basic' };
      var TH_DETAIL = { write: '글 작성 · 월 20회', care: '글 작성 + 댓글 소통 · 월 20회' };
      var linesEl = document.getElementById('qLines'), emptyEl = document.getElementById('qEmpty');
      var totalEl = document.getElementById('qTotal'), barTotal = document.getElementById('qBarTotal');
      var summary = document.getElementById('qSummary');
      function won(n) { n = Math.round(n * 10) / 10; return n > 0 ? (n % 1 ? (n * 10000).toLocaleString('ko-KR') + '원' : n.toLocaleString('ko-KR') + '만 원') : '0원'; }
      function card(k) { return opts.querySelector('[data-q="' + k + '"]'); }
      function on(k) { var c = card(k); return !!(c && c.querySelector('input').checked); }
      function items() {
        var list = [];
        if (on('blog')) {
          var m = PRICE.blog[state.blogPlan];
          list.push({ name: '블로그 운영 대행', detail: (state.blogPlan === 'basic' ? '월 12회' : '월 20회') + ' · ' + state.blogMonths + '개월' + (state.blogMonths === 3 ? ' · 5만 원 할인' : ''), price: m * state.blogMonths - (state.blogMonths === 3 ? 5 : 0) });
        }
        // 패키지: 블로그 3개월 + 스레드(댓글 소통 포함) 3개월이면 10만 원 추가 할인
        var pkgOn = on('blog') && on('threads') && state.blogMonths === 3 && state.threadsMonths === 3 && state.threadsPlan === 'care';
        if (on('threads')) { var tm = state.threadsMonths; list.push({ name: '스레드 운영 대행', detail: TH_DETAIL[state.threadsPlan] + ' · ' + tm + '개월' + (tm === 3 ? ' · 5만 원 할인' : ''), price: PRICE.threads[state.threadsPlan] * tm - (tm === 3 ? 5 : 0) }); }
        if (pkgOn) list.push({ name: '블로그 + 스레드 패키지 할인', detail: '둘 다 3개월로 함께 신청', price: -10, minus: true });
        if (on('consult')) list.push({ name: '1:1 스레드 계정 컨설팅', detail: CS_DETAIL[state.consultPlan], price: 0, ask: true });
        if (on('bloghome')) list.push({ name: '홈페이지형 블로그 제작', detail: on('blog') ? '블로그 운영 대행과 함께 · 5만 원 할인' : '1회 제작 · 완성 후 수정 3회', price: on('blog') ? PRICE.bloghomeWithBlog : PRICE.bloghome });
        if (on('website')) list.push({ name: '홈페이지 제작', detail: '랜딩페이지형 기준 · 기능 추가 시 별도', price: PRICE.website, from: true });
        if (on('diag')) list.push({ name: '무료 채널 진단', detail: '블로그·스레드·홈페이지 점검', price: 0 });
        return list;
      }
      function li(it) {
        var e = document.createElement('li');
        var a = document.createElement('span'); a.className = 'q-l-name'; a.textContent = it.name;
        var d = document.createElement('small'); d.textContent = it.detail; a.appendChild(d);
        var b = document.createElement('span'); b.className = 'q-l-price'; b.textContent = it.ask ? '금액 문의' : it.minus ? '−' + won(-it.price) : it.price ? won(it.price) + (it.from ? '~' : '') : '무료';
        e.appendChild(a); e.appendChild(b); return e;
      }
      function render() {
        var list = items(), total = list.reduce(function (t, x) { return t + x.price; }, 0);
        var ask = list.some(function (x) { return x.ask; });
        var tw = total > 0 ? won(total) + (list.some(function (x) { return x.from; }) ? '~' : '') + (ask ? ' + 컨설팅 문의' : '') : (ask ? '금액 문의' : '0원');
        opts.querySelectorAll('.q-card').forEach(function (c) { c.classList.toggle('on', c.querySelector('input').checked); });
        linesEl.textContent = ''; list.forEach(function (it) { linesEl.appendChild(li(it)); });
        emptyEl.hidden = list.length > 0;
        totalEl.textContent = tw; if (barTotal) barTotal.textContent = tw;
        var st = card('threads'); if (st) st.querySelectorAll('[data-tmonths]').forEach(function (x) { x.setAttribute('aria-pressed', +x.getAttribute('data-tmonths') === state.threadsMonths ? 'true' : 'false'); });
        var sb = card('blog'); if (sb) sb.querySelectorAll('[data-months]').forEach(function (x) { x.setAttribute('aria-pressed', +x.getAttribute('data-months') === state.blogMonths ? 'true' : 'false'); });
        if (summary) {
          summary.textContent = '';
          if (!list.length) {
            var p = document.createElement('p'); p.className = 'q-sum-empty'; p.textContent = '선택한 서비스가 없어요. 일반 문의로 접수돼요.'; summary.appendChild(p);
          } else {
            var ul = document.createElement('ul'); list.forEach(function (it) { ul.appendChild(li(it)); }); summary.appendChild(ul);
            var t = document.createElement('p'); t.className = 'q-sum-total'; t.innerHTML = '<span>예상 비용</span><b></b>'; t.querySelector('b').textContent = tw; summary.appendChild(t);
          }
          var ed = document.createElement('a'); ed.className = 'q-edit'; ed.href = '#quote'; ed.textContent = list.length ? '구성 바꾸기' : '구성 고르기'; summary.appendChild(ed);
        }
        return { list: list, total: total };
      }
      opts.addEventListener('change', render);
      opts.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var c = b.closest('.q-card'), k = c.getAttribute('data-q');
        if (b.hasAttribute('data-plan')) {
          b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          if (k === 'blog') state.blogPlan = b.getAttribute('data-plan'); else if (k === 'consult') state.consultPlan = b.getAttribute('data-plan'); else state.threadsPlan = b.getAttribute('data-plan');
        } else if (b.hasAttribute('data-count')) {
          b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          state.threadsCount = b.getAttribute('data-count');
        } else if (b.hasAttribute('data-tmonths')) {
          state.threadsMonths = parseInt(b.getAttribute('data-tmonths'), 10) === 3 ? 3 : 1;
        } else if (b.hasAttribute('data-months')) {
          state.blogMonths = parseInt(b.getAttribute('data-months'), 10) === 3 ? 3 : 1;
        }
        render();
      });
      // 휴대폰: 서비스 고르는 동안 아래에 합계 막대 표시
      var bar = document.getElementById('qBar'), panel = document.getElementById('qPanel');
      if (bar && 'IntersectionObserver' in window) {
        var seeOpts = false, seePanel = false;
        var upd = function () { bar.hidden = !(seeOpts && !seePanel && window.innerWidth <= 900); };
        new IntersectionObserver(function (en) { seeOpts = en[0].isIntersecting; upd(); }).observe(opts);
        new IntersectionObserver(function (en) { seePanel = en[0].isIntersecting; upd(); }).observe(panel);
        window.addEventListener('resize', upd);
      }
      render();
      return {
        render: render,
        text: function () {
          var r = render(); if (!r.list.length) return '';
          return r.list.map(function (it) { return it.name + ' (' + it.detail + ') ' + (it.ask ? '금액 문의' : it.minus ? '-' + won(-it.price) : it.price ? won(it.price) : '무료'); }).join('\n') + '\n예상 비용 합계: ' + (r.total > 0 ? won(r.total) + (r.list.some(function (x) { return x.from; }) ? '~ (기능 추가 시 별도)' : '') + (r.list.some(function (x) { return x.ask; }) ? ' + 컨설팅 금액 문의' : '') : (r.list.some(function (x) { return x.ask; }) ? '금액 문의' : '0원'));
        },
        pkg: function () {
          ['svc-blog', 'svc-threads'].forEach(function (id) { var i = document.getElementById(id); if (i) i.checked = true; });
          state.blogMonths = 3; state.threadsMonths = 3; state.threadsPlan = 'care';
          var tb = opts.querySelector('[data-q=threads] [data-plan="care"]'); if (tb) tb.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === tb ? 'true' : 'false'); });
          render();
        },
        reset: function () {
          opts.querySelectorAll('input[name="svc"]').forEach(function (i) { i.checked = false; });
          state.blogPlan = 'basic'; state.blogMonths = 1; state.threadsPlan = 'write'; state.threadsMonths = 1; state.consultPlan = 'basic';
          opts.querySelectorAll('.seg').forEach(function (g) { g.querySelectorAll('button').forEach(function (x, i) { x.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); }); });
          render();
        }
      };
    })();

    var map = { diagnosis: 'svc-diag', blog: 'svc-blog', threads: 'svc-threads', bloghome: 'svc-bloghome', website: 'svc-website', consulting: 'svc-consult' };
    // 주소 끝(#blog 등)에 맞춰 문의 서비스를 미리 선택하고, 서비스 문의면 작성 칸으로 이동
    function applyHash(scroll) {
      var hash = (location.hash || '').replace('#', '');
      var el = map[hash] && document.getElementById(map[hash]);
      if (hash === 'package' && quote && quote.pkg) { quote.pkg(); el = document.getElementById('svc-blog'); }
      else { if (!el) return; el.checked = true; if (quote) quote.render(); }
      if (!el) return;
      if (scroll && hash !== 'diagnosis') {
        var card = document.getElementById('quote') || form.closest('.form-card') || form;
        var go = function () { card.scrollIntoView({ block: 'start' }); };
        if (document.readyState === 'complete') go();
        else window.addEventListener('load', function () { setTimeout(go, 0); }, { once: true });
      }
    }
    applyHash(true);
    window.addEventListener('hashchange', function () { applyHash(true); });

    function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }

    // 주소 여러 개: 채널 종류를 고르고 주소를 적는 줄을 추가·삭제
    var linksBox = document.getElementById('inqLinks');
    var addLink = document.getElementById('inqAddLink');
    var MAX_LINKS = 5;
    var HINT = { '블로그': '예: blog.naver.com/아이디', '스레드': '예: threads.net/@아이디', '홈페이지': '예: 회사홈페이지.com', '인스타그램': '예: instagram.com/아이디', '기타': '주소를 적어주세요' };
    function rows() { return linksBox ? Array.prototype.slice.call(linksBox.querySelectorAll('.link-row')) : []; }
    function syncRows() {
      var list = rows();
      list.forEach(function (r) { r.querySelector('.link-del').hidden = list.length < 2; });
      if (addLink) addLink.hidden = list.length >= MAX_LINKS;
    }
    function wireRow(r) {
      var sel = r.querySelector('.link-type'), inp = r.querySelector('.link-url');
      sel.addEventListener('change', function () { inp.placeholder = HINT[sel.value] || ''; });
      r.querySelector('.link-del').addEventListener('click', function () { r.remove(); syncRows(); var f = rows()[0]; if (f) f.querySelector('.link-url').focus(); });
    }
    if (linksBox) {
      rows().forEach(wireRow);
      var seq = 1;
      addLink.addEventListener('click', function () {
        if (rows().length >= MAX_LINKS) return;
        seq += 1;
        var r = rows()[0].cloneNode(true);
        var sel = r.querySelector('.link-type'), inp = r.querySelector('.link-url');
        sel.id = 'inqLinkType' + seq; inp.id = 'inqLink' + seq; inp.value = '';
        var used = rows().map(function (x) { return x.querySelector('.link-type').value; });
        var next = ['블로그', '스레드', '홈페이지', '인스타그램', '기타'].filter(function (t) { return used.indexOf(t) < 0; })[0] || '기타';
        sel.value = next; inp.placeholder = HINT[next];
        linksBox.appendChild(r); wireRow(r); syncRows(); inp.focus();
      });
      syncRows();
    }
    function collectLinks() {
      return rows().map(function (r) {
        return { type: r.querySelector('.link-type').value, url: r.querySelector('.link-url').value.trim() };
      }).filter(function (l) { return l.url; });
    }
    function resetLinks() {
      rows().forEach(function (r, i) { if (i > 0) r.remove(); });
      var f = rows()[0]; if (f) { f.querySelector('.link-type').value = '블로그'; f.querySelector('.link-url').placeholder = HINT['블로그']; }
      syncRows();
    }
    function mark(ids) {
      form.querySelectorAll('.invalid').forEach(function (x) { x.classList.remove('invalid'); });
      ids.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) (el.closest('.field') || el.closest('.consent') || el).classList.add('invalid');
      });
      if (ids[0]) { var f = document.getElementById(ids[0]); if (f) f.focus(); }
    }
    function say(msg, isError) {
      status.textContent = msg;
      status.classList.toggle('error', !!isError);
    }

    form.addEventListener('input', function (e) {
      var box = e.target.closest('.invalid'); if (box) box.classList.remove('invalid');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {
        name: val('inqName'),
        phone: val('inqPhone'),
        email: val('inqEmail'),
        business: val('inqBiz'),
        services: Array.prototype.slice.call(document.querySelectorAll('input[name="svc"]:checked')).map(function (i) { return i.value; }),
        links: collectLinks(),
        message: val('inqMsg'),
        estimate: quote ? quote.text() : '',
        agree: document.getElementById('inqAgree').checked,
        website: val('inqWebsite'),
        source: 'marketing'
      };
      if (data.website) { form.hidden = true; done.hidden = false; return; }  // 자동 프로그램
      if (!data.name) { mark(['inqName']); return say('상호 또는 성함을 적어주세요.', true); }
      if (!data.phone && !data.email) { mark(['inqPhone', 'inqEmail']); return say('연락받으실 전화번호나 이메일 중 하나는 적어주세요.', true); }
      if (data.phone && !PHONE_RE.test(data.phone)) { mark(['inqPhone']); return say('전화번호를 확인해 주세요. 예: 010-1234-5678', true); }
      if (data.email && !EMAIL_RE.test(data.email)) { mark(['inqEmail']); return say('이메일 형식을 확인해 주세요.', true); }
      if (!data.agree) { mark(['inqAgree']); return say('개인정보 수집·이용에 동의해 주셔야 문의를 남길 수 있어요.', true); }
      mark([]);
      delete data.website;
      data.link = data.links.map(function (l) { return l.type + ': ' + l.url; }).join('\n');
      data.status = 'new';
      data.memo = '';
      data.createdAt = new Date().toISOString();

      btn.disabled = true;
      say('문의를 보내는 중이에요…');
      saveInquiry(data).then(function () {
        form.reset();
        resetLinks();
        if (quote) quote.reset();
        say('');
        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView({ block: 'center' });
      }, function (err) {
        if (err && err.code) {
          say('미리보기 화면에서는 페이지 주인만 문의를 남길 수 있어요. 실제 홈페이지에서는 누구나 남길 수 있어요.', true);
        } else {
          say((err && err.server) || '문의를 보내지 못했어요. 잠시 후 다시 시도해 주세요.', true);
        }
      }).then(function () { btn.disabled = false; });
    });

    again.addEventListener('click', function () {
      done.hidden = true; form.hidden = false; say('');
      document.getElementById('inqName').focus();
    });
  }

  // 미리보기에서 페이지 주인에게만 관리자 링크 보이기
  if (inClaude) {
    window.claude.use('user').then(function (user) {
      if (!user) return;
      return user.isOwner().then(function (own) {
        if (!own) return;
        document.querySelectorAll('.copyright').forEach(function (c) {
          var a = document.createElement('a');
          a.href = 'admin.html'; a.textContent = '관리자 · 문의함'; a.className = 'admin-link';
          c.appendChild(a);
        });
      });
    }).catch(function () {});
  }
})();


document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.getElementById('siteNav')?.classList.remove('open');document.getElementById('navToggle')?.setAttribute('aria-expanded','false');}});

/* 카톡 문의 버튼 — 모든 공개 페이지 오른쪽 아래에 떠 있음 */
(function () {
  var path = location.pathname;
  if (/^\/(admin|c\/|v\/)/.test(path) || document.querySelector('.kakao-fab')) return;
  var a = document.createElement('a');
  a.className = 'kakao-fab'; a.href = 'https://open.kakao.com/o/sOmJ0eQi'; a.target = '_blank'; a.rel = 'noopener';
  a.setAttribute('aria-label', '카카오톡으로 문의하기 (새 창)');
  a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c-5.1 0-9.2 3.2-9.2 7.2 0 2.6 1.7 4.8 4.3 6.1l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.4 0 .7.1 1.1.1 5.1 0 9.2-3.2 9.2-7.2S17.1 3.5 12 3.5z"/></svg><span>카톡 문의</span>';
  document.body.appendChild(a);
})();
