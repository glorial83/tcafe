// ==UserScript==
// @name         Groupware-memo
// @namespace    http://tampermonkey.net/
// @version      2026-11-24
// @description  try to take over the world!
// @author       You
// @match        https://gw.hyosungitx.com/app/mail/home
// @icon         https://www.google.com/s2/favicons?sz=64&domain=hyosungitx.com
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function() {
    // Your code here...

    // ==========================================
    // [설정 영역] 제공해주신 HTML 구조에 최적화 완료
    // ==========================================
    const CONFIG = {
        // folder와 uid 속성을 모두 가진 메일 행(tr)만 정확히 타겟팅
        rowSelector: 'tr[folder][uid]',

        // td.subject 내부의 제목 텍스트 span 요소
        titleSelector: 'td.subject span.subject',

        // "Inbox_139" 형태의 id 추출 (폴더를 이동해도 유지하려면 uid만 쓸 수도 있으나, 폴더별로 구분하려면 id가 안전함)
        getMailId: (rowElement) => {
            return rowElement.getAttribute('id') || `${rowElement.getAttribute('folder')}_${rowElement.getAttribute('uid')}`;
        }
    };

    const STORAGE_KEY = 'webmail_inline_memos';

    // 1. 탬퍼몽키 내부 저장소에서 메모 불러오기 / 저장하기
    function loadMemos() {
//console.log('loadMemos');
        const raw = GM_getValue(STORAGE_KEY, '{}');
        try {
            return JSON.parse(raw);
        } catch (e) {
            return {};
        }
    }

    function saveMemos(data) {
        GM_setValue(STORAGE_KEY, JSON.stringify(data));
    }

    let memoData = loadMemos();

    // 2. 우측 하단 로컬 백업 / 불러오기 플로팅 버튼 생성
    function createBackupControls() {
        if (document.getElementById('tm-memo-controls')) return;

        const container = document.createElement('div');
        container.id = 'tm-memo-controls';
        Object.assign(container.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: '9999',
            display: 'flex',
            gap: '6px'
        });

        const btnStyle = {
            padding: '8px 12px',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            fontSize: '12px',
            fontWeight: 'bold'
        };

        // [로컬 백업(내보내기)] 버튼
        const exportBtn = document.createElement('button');
        exportBtn.innerText = '💾 로컬 백업';
        Object.assign(exportBtn.style, btnStyle, { backgroundColor: '#2c3e50' });
        exportBtn.onclick = () => {
            const dataStr = JSON.stringify(memoData, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            const a = document.createElement('a');
            const today = new Date().toISOString().slice(0, 10);
            a.href = url;
            a.download = `mail_memos_${today}.json`;
            a.click();
            URL.revokeObjectURL(url);
        };

        // [로컬 불러오기(가져오기)] 버튼
        const importBtn = document.createElement('button');
        importBtn.innerText = '📂 불러오기';
        Object.assign(importBtn.style, btnStyle, { backgroundColor: '#34495e' });

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.style.display = 'none';

        fileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const imported = JSON.parse(event.target.result);
                    memoData = { ...memoData, ...imported };
                    saveMemos(memoData);
                    injectMemoInputs(true);
                    alert('메모 데이터를 성공적으로 불러왔습니다.');
                } catch (err) {
                    alert('올바른 JSON 백업 파일이 아닙니다.');
                }
            };
            reader.readAsText(file);
            fileInput.value = '';
        };

        importBtn.onclick = () => fileInput.click();

        container.appendChild(exportBtn);
        container.appendChild(importBtn);
        container.appendChild(fileInput);
        document.body.appendChild(container);

//console.log('createBackupControls');
    }

    // 3. 메일 제목 좌측에 인라인 텍스트 입력창 삽입
    function injectMemoInputs(forceUpdate = false) {
        const rows = document.querySelectorAll(CONFIG.rowSelector);

        rows.forEach(row => {
            const mailId = CONFIG.getMailId(row);
            const titleEl = row.querySelector(CONFIG.titleSelector);

            if (!mailId || !titleEl) return;

            let input = row.querySelector('.custom-inline-memo');
            if (input) {
                if (forceUpdate) {
                    input.value = memoData[mailId] || '';
                    input.style.backgroundColor = input.value ? '#fff9c4' : '#f8f9fa';
                }
                return;
            }

            input = document.createElement('input');
            input.type = 'text';
            input.className = 'custom-inline-memo';
            input.placeholder = '메모입력';
            input.value = memoData[mailId] || '';

            Object.assign(input.style, {
                width: '140px',
                marginRight: '8px',
                padding: '2px 6px',
                fontSize: '12px',
                border: '1px solid #dcdde1',
                borderRadius: '4px',
                backgroundColor: input.value ? '#fff9c4' : '#f8f9fa',
                color: '#2f3640',
                outline: 'none',
                verticalAlign: 'middle'
            });

            // 부모 td에 evt-rol="read-message"가 걸려있어 클릭/마우스다운 시 메일이 열리는 것을 완벽 차단
            ['click', 'mousedown', 'mouseup', 'dblclick'].forEach(evtType => {
                input.addEventListener(evtType, (e) => e.stopPropagation());
            });

            // 입력 후 포커스 아웃 또는 엔터 시 즉시 저장
            const handleSave = () => {
                const newVal = input.value.trim();
                memoData = loadMemos();

                if (memoData[mailId] !== newVal) {
                    if (newVal === '') {
                        delete memoData[mailId];
                        input.style.backgroundColor = '#f8f9fa';
                    } else {
                        memoData[mailId] = newVal;
                        input.style.backgroundColor = '#fff9c4';
                    }
                    saveMemos(memoData);
                }
            };

            input.addEventListener('blur', handleSave);
            input.addEventListener('keydown', (e) => {
                e.stopPropagation(); // 메일함 단축키 간섭 방지
                if (e.key === 'Enter') {
                    input.blur();
                }
            });

            // 메일 제목 span 바로 앞(좌측)에 삽입
            titleEl.parentNode.insertBefore(input, titleEl);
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
        //setTimeout(injectMemoInputs, 300);

        // 텍스트 변경 감지 시 실행
        const observer = new MutationObserver(() => {
            // 메일함 전환 후 iframe 내부가 그려질 시간을 0.3초(300ms) 부여
            setTimeout(injectMemoInputs, 300);
        });

        observer.observe(targetSpan, {
            childList: true,
            characterData: true,
            subtree: true
        });
    }

    createBackupControls();
    setupObserver();
})();
