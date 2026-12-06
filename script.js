(function () {
  'use strict';

  /* =====================================================================
     [설정] 방문예약 알림 연동
     ---------------------------------------------------------------------
     신청 버튼을 누르면 별도 절차 없이 realnest@naver.com 으로 예약 내용이
     자동 전송되고, 방문자에게는 완료 안내 창이 표시됩니다.
     (처음 한 번은 realnest@naver.com 으로 활성화 메일이 오고,
      메일의 'Activate Form' 링크를 눌러야 이후 알림이 전달됩니다.)
     ===================================================================== */
  var NOTIFICATION_ENDPOINT = 'https://formsubmit.co/ajax/realnest@naver.com';
  var NOTIFICATION_EMAIL    = 'realnest@naver.com';
  var SALES_PHONE           = '1800-6589';
  var AGENCY_SUBJECT        = '[첨단3지구 제일풍경채] 방문예약 신청';

  /* ---------------- 헤더 ---------------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- 모바일 메뉴 ---------------- */
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');

  function closeNav() {
    document.body.classList.remove('nav-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', '메뉴 열기');
  }
  menuBtn.addEventListener('click', function () {
    var open = !document.body.classList.contains('nav-open');
    document.body.classList.toggle('nav-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });
  Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
    a.addEventListener('click', closeNav);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024) closeNav();
  });

  /* ---------------- 라이트박스 ---------------- */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbOpen = document.getElementById('lbOpen');
  var lbCloseBtn = document.getElementById('lbClose');
  var lbTrigger = null;

  function openLightbox(btn) {
    var src = btn.getAttribute('data-lightbox');
    if (!src) return;
    var inner = btn.querySelector('img');
    lbImg.src = src;
    lbImg.alt = inner ? inner.alt : '';
    lbCap.textContent = btn.getAttribute('data-caption') || (inner ? inner.alt : '');
    lbOpen.href = btn.getAttribute('data-full') || src;
    lbTrigger = btn;
    lightbox.hidden = false;
    document.body.classList.add('lb-open');
    lbCloseBtn.focus();
  }
  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lbImg.removeAttribute('src');
    document.body.classList.remove('lb-open');
    if (lbTrigger && lbTrigger.focus) lbTrigger.focus();
    lbTrigger = null;
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-lightbox]'), function (btn) {
    btn.addEventListener('click', function () { openLightbox(btn); });
  });
  lbCloseBtn.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  /* ---------------- 주택형 탭 ---------------- */
  var typeTabs = Array.prototype.slice.call(document.querySelectorAll('.type-tab'));

  function selectTypeTab(tab, moveFocus) {
    typeTabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      if (on) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
    if (moveFocus) tab.focus();
  }
  typeTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTypeTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = typeTabs[(i + 1) % typeTabs.length];
      else if (e.key === 'ArrowLeft') next = typeTabs[(i - 1 + typeTabs.length) % typeTabs.length];
      else if (e.key === 'Home') next = typeTabs[0];
      else if (e.key === 'End') next = typeTabs[typeTabs.length - 1];
      if (!next) return;
      e.preventDefault();
      selectTypeTab(next, true);
    });
  });

  /* ---------------- 연락처 자동 포맷 ---------------- */
  function formatPhone(raw) {
    var d = String(raw).replace(/[^0-9]/g, '').slice(0, 11);
    if (!d) return '';
    if (d.indexOf('02') === 0) {
      if (d.length <= 2) return d;
      if (d.length <= 5) return d.slice(0, 2) + '-' + d.slice(2);
      if (d.length <= 9) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
      return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6, 10);
    }
    if (d.indexOf('15') === 0 || d.indexOf('16') === 0 || d.indexOf('18') === 0) {
      if (d.length <= 4) return d;
      return d.slice(0, 4) + '-' + d.slice(4, 8);
    }
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7, 11);
  }

  /* ---------------- 입력 필드 ---------------- */
  var form = document.getElementById('reserveForm');
  var nameInput = document.getElementById('nameInput');
  var phoneInput = document.getElementById('phoneInput');
  var consentYes = document.getElementById('consentYes');
  var consentNo = document.getElementById('consentNo');
  var consentBlock = document.getElementById('consentBlock');
  var submitBtn = document.getElementById('submitBtn');
  var policyToggle = document.getElementById('policyToggle');
  var policyPanel = document.getElementById('policyPanel');

  phoneInput.addEventListener('input', function () {
    var el = phoneInput;
    var caret = el.selectionStart || 0;
    var digitsBefore = el.value.slice(0, caret).replace(/[^0-9]/g, '').length;
    var formatted = formatPhone(el.value);
    el.value = formatted;

    var pos = 0;
    var seen = 0;
    while (pos < formatted.length && seen < digitsBefore) {
      if (/[0-9]/.test(formatted.charAt(pos))) seen += 1;
      pos += 1;
    }
    try { el.setSelectionRange(pos, pos); } catch (err) { /* noop */ }
  });

  nameInput.addEventListener('input', function () {
    if (nameInput.value.trim().length >= 2) hideError('errName');
  });
  phoneInput.addEventListener('blur', function () {
    if (phoneInput.value.replace(/[^0-9]/g, '').length >= 9) hideError('errPhone');
  });

  function setConsentState() {
    var no = consentNo.checked;
    var yes = consentYes.checked;
    consentBlock.hidden = !no;
    submitBtn.disabled = no;
    if (yes) hideError('errConsent');
  }
  consentYes.addEventListener('change', setConsentState);
  consentNo.addEventListener('change', setConsentState);

  policyToggle.addEventListener('click', function () {
    var open = policyPanel.hidden;
    policyPanel.hidden = !open;
    policyToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    policyToggle.textContent = open ? '개인정보 수집·이용 안내 접기' : '개인정보 수집·이용 안내 보기';
  });

  /* ---------------- 오류 표시 ---------------- */
  function showError(id, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }
  function clearErrors() {
    hideError('errName');
    hideError('errPhone');
    hideError('errConsent');
    nameInput.removeAttribute('aria-invalid');
    phoneInput.removeAttribute('aria-invalid');
  }

  /* ---------------- 알림 전송 ---------------- */
  var SEND_TIMEOUT = 15000;

  function postNotification(payload) {
    return fetch(NOTIFICATION_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.text().then(function (raw) {
        var data = null;
        try { data = raw ? JSON.parse(raw) : null; } catch (err) { data = null; }

        if (res.ok && data && (data.success === true || data.success === 'true')) {
          return { status: 'sent' };
        }
        var message = data && data.message ? String(data.message) : '';
        return {
          status: 'failed',
          reason: /activat/i.test(message) ? 'activation' : 'http',
          detail: 'HTTP ' + res.status
        };
      });
    }).catch(function (err) {
      return {
        status: 'failed',
        reason: (window.location && window.location.protocol === 'file:') ? 'file' : 'network',
        detail: String(err && err.message ? err.message : err)
      };
    });
  }

  function sendNotification(payload) {
    if (!NOTIFICATION_ENDPOINT) return Promise.resolve({ status: 'disabled' });
    var timer = null;
    var timedOut = new Promise(function (resolve) {
      timer = setTimeout(function () {
        resolve({ status: 'failed', reason: 'timeout', detail: 'timeout' });
      }, SEND_TIMEOUT);
    });
    var request = postNotification(payload).then(function (result) {
      clearTimeout(timer);
      return result;
    });
    return Promise.race([request, timedOut]);
  }

  function mailtoLink(p) {
    var subject = AGENCY_SUBJECT + ' - ' + p['이름'];
    var lines = [
      '이름: ' + p['이름'],
      '연락처: ' + p['연락처'],
      '',
      '위와 같이 방문예약을 신청합니다. 희망 방문 일정은 전화로 안내받겠습니다.'
    ];
    return 'mailto:' + NOTIFICATION_EMAIL +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\n'));
  }

  /* ---------------- 확인 모달 ---------------- */
  var modal = document.getElementById('confirmModal');
  var modalTitle = document.getElementById('modalTitle');
  var modalSub = document.getElementById('modalSub');
  var modalIcon = document.getElementById('modalIcon');
  var modalInfo = document.getElementById('modalInfo');
  var modalConfirm = document.getElementById('modalConfirm');
  var modalCall = document.getElementById('modalCall');
  var modalDetails = document.getElementById('modalDetails');
  var modalNote = document.getElementById('modalNote');
  var modalMail = document.getElementById('modalMail');
  var modalCloseBtn = document.getElementById('modalClose');
  var lastFocused = null;

  function openModal() {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    modalCloseBtn.focus();
  }
  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (el) {
    el.addEventListener('click', closeModal);
  });
  modalCloseBtn.addEventListener('click', closeModal);
  modalConfirm.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modal.hidden) closeModal();
      if (!lightbox.hidden) closeLightbox();
      closeNav();
      return;
    }
    if (modal.hidden) return;
    if (e.key === 'Tab') {
      var focusables = Array.prototype.filter.call(
        modal.querySelectorAll('a[href],button:not([disabled])'),
        function (el) { return !el.hidden; }
      );
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  function renderModalDetails(payload) {
    var rows = [
      ['이름', payload['이름']],
      ['연락처', payload['연락처']]
    ];
    modalDetails.textContent = '';
    for (var i = 0; i < rows.length; i++) {
      var row = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = rows[i][0];
      dd.textContent = rows[i][1];
      row.appendChild(dt);
      row.appendChild(dd);
      modalDetails.appendChild(row);
    }
  }

  function fallbackNote(result) {
    if (result.status === 'disabled') {
      return '자동 알림이 설정되어 있지 않아 예약 내용이 전달되지 않았습니다. ' + SALES_PHONE +
        '로 전화하시거나 아래 [메일로 예약 내용 보내기]를 눌러 주세요.';
    }
    if (result.reason === 'file') {
      return '이 페이지를 파일로 바로 열어 미리보기 중이라(file://) 브라우저 보안 정책이 자동 전송을 차단했습니다. 웹 주소로 열면 자동으로 전송됩니다. 지금 예약하시려면 ' +
        SALES_PHONE + '로 전화하시거나 아래 [메일로 예약 내용 보내기]를 눌러 주세요.';
    }
    if (result.reason === 'activation') {
      return '메일 알림 연동이 아직 활성화되지 않아 예약 내용이 자동으로 전달되지 않았습니다. ' +
        SALES_PHONE + '로 전화하시거나 아래 [메일로 예약 내용 보내기]를 눌러 주세요.';
    }
    return '네트워크 연결이 끊겼거나 전송이 차단되어 예약 내용이 자동으로 전달되지 않았습니다. ' +
      SALES_PHONE + '로 전화하시거나 아래 [메일로 예약 내용 보내기]를 눌러 주세요.';
  }

  function setModalState(result, payload) {
    renderModalDetails(payload);
    modalMail.href = mailtoLink(payload);

    if (result.status === 'sent') {
      modalIcon.classList.remove('is-warn');
      modalTitle.textContent = '방문예약 신청이 완료되었습니다';
      modalSub.textContent = '담당자가 확인 후 바로 연락드려 방문 일정을 안내해 드리겠습니다.';
      modalNote.hidden = true;
      modalNote.textContent = '';
      modalInfo.textContent = '문의 ' + SALES_PHONE;
      modalInfo.hidden = false;
      modalCall.hidden = true;
      modalMail.hidden = true;
      modalConfirm.textContent = '확인';
      modalConfirm.className = 'btn btn-ghost';
    } else {
      modalIcon.classList.add('is-warn');
      modalTitle.textContent = '방문예약 신청을 자동으로 접수하지 못했습니다';
      modalSub.textContent = '아래 번호로 연락 주시면 바로 예약해 드립니다.';
      modalNote.hidden = false;
      modalNote.textContent = fallbackNote(result);
      modalInfo.hidden = true;
      modalCall.hidden = false;
      modalMail.hidden = false;
      modalConfirm.textContent = '닫기';
      modalConfirm.className = 'btn btn-ghost';
    }
  }

  /* ---------------- 제출 ---------------- */
  var submitting = false;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (submitting) return;
    clearErrors();

    var name = nameInput.value.trim();
    var digits = phoneInput.value.replace(/[^0-9]/g, '');
    var consent = document.querySelector('input[name="consent"]:checked');
    var ok = true;
    var firstBad = null;

    if (name.length < 2) {
      showError('errName', '이름을 2자 이상 입력해 주세요.');
      nameInput.setAttribute('aria-invalid', 'true');
      ok = false;
      firstBad = firstBad || nameInput;
    }

    if (digits.length < 9 || digits.length > 11) {
      showError('errPhone', '연락처를 정확히 입력해 주세요. (숫자 10~11자리)');
      phoneInput.setAttribute('aria-invalid', 'true');
      ok = false;
      firstBad = firstBad || phoneInput;
    }

    if (!consent) {
      showError('errConsent', '개인정보 수집·이용 동의 여부를 선택해 주세요.');
      ok = false;
      firstBad = firstBad || consentYes;
    } else if (consent.value !== '동의') {
      showError('errConsent', '동의하지 않으시면 방문예약 신청이 어렵습니다.');
      ok = false;
      firstBad = firstBad || consentNo;
    }

    if (!ok) {
      if (firstBad && firstBad.focus) firstBad.focus();
      return;
    }

    var payload = {
      '이름': name,
      '연락처': formatPhone(digits),
      '개인정보동의': '동의',
      '_subject': AGENCY_SUBJECT,
      '_template': 'table',
      '_captcha': 'false'
    };

    submitting = true;
    var originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '신청 중…';

    sendNotification(payload).then(function (result) {
      submitting = false;
      submitBtn.disabled = consentNo.checked;
      submitBtn.textContent = originalLabel;
      setModalState(result, payload);
      openModal();
    });
  });

  /* ---------------- 등장 애니메이션 ---------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- 주택형 평면도 미리 불러오기 ---------------- */
  window.addEventListener('load', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.type-panel[hidden] .type-plan img'), function (img) {
      var pre = new Image();
      pre.src = img.getAttribute('src');
    });
  });
})();
