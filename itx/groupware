// ==UserScript==
// @name         Groupware
// @namespace    http://tampermonkey.net/
// @version      2026-11-24
// @description  try to take over the world!
// @author       You
// @match        https://gw.hyosungitx.com/app/mail/home
// @icon         https://www.google.com/s2/favicons?sz=64&domain=hyosungitx.com
// @grant        none
// ==/UserScript==

(function() {
    // Your code here...
    function highlightExternalEmails() {
        //console.log('변경됨');

        const targets = document.querySelectorAll('[id^="Inbox" i] > td.to.mailPadding > span');
        targets.forEach((span) => {
            const email = span.dataset.email;
            //console.log(email);
            // email 값이 존재하고, '@hyosung.com>' 으로 끝나지 않는 경우
            if (email && (!email.trim().endsWith('@hyosung.com>') && !email.trim().endsWith('@hyosungitx.com>')) && !span.dataset.externalMarked) {
                span.style.backgroundColor = '#ffcccc'; // 연한 빨강
                span.style.padding = '2px 4px';         // 여백 추가 (선택사항)
                span.style.borderRadius = '4px';        // 모서리 둥글게 (선택사항)
                span.textContent = email;  // 꺾쇠(<, >)가 HTML 태그로 인식되지 않도록 순수 텍스트로 덧붙이기
                // 중복 덧붙이기 방지용 표시
                span.dataset.externalMarked = 'true';
            }
        });
    }

    function setupObserver() {
        const targetSpan = document.querySelector('#mailWrap');

        // 요소가 아직 로드되지 않았으면 0.5초 후 재시도
        if (!targetSpan) {
            setTimeout(setupObserver, 500);
            return;
        }

        // 초기 화면 1회 실행
        setTimeout(highlightExternalEmails, 300);

        // 텍스트 변경 감지 시 실행
        const observer = new MutationObserver(() => {
            // 메일함 전환 후 iframe 내부가 그려질 시간을 0.3초(300ms) 부여
            setTimeout(highlightExternalEmails, 300);
        });

        observer.observe(targetSpan, {
            childList: true,
            characterData: true,
            subtree: true
        });

        // 1. CSS 스타일 주입 (.list_mail001 .to 너비를 230px로 변경, 중복 주입 방지)
        if (document.head && !document.getElementById('custom-mail-width-style')) {
            const style = document.createElement('style');
            style.id = 'custom-mail-width-style';
            style.textContent = `
                    .list_mail001 .to {
                        width: 230px !important;
                        padding-left: 0;
                    }
                `;
            document.head.appendChild(style);
        }
    }

    setupObserver();
})();
