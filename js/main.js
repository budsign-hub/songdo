// 메인 애플리케이션 로직 및 이벤트 핸들러

/**
 * 페이지 로드 시 초기화
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    log('연간이용권 생성기를 시작합니다.', 'info');
    log('필수 열: 성명, 회원번호, 권종, 만료일자', 'info');
});

/**
 * 이벤트 리스너 초기화
 */
function initializeEventListeners() {
    // 템플릿 이미지 업로드
    const templateInput = document.getElementById('templateInput');
    templateInput.addEventListener('change', handleTemplateUpload);

    // 엑셀 파일 업로드
    const excelInput = document.getElementById('excelInput');
    excelInput.addEventListener('change', handleExcelUpload);

    // 탭 전환
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', function() {
            switchTab(this.dataset.tab);
        });
    });

    // 붙여넣기 영역 드래그 앤 드롭 방지
    const pasteArea = document.getElementById('pasteArea');
    pasteArea.addEventListener('dragover', (e) => e.preventDefault());
    pasteArea.addEventListener('drop', (e) => e.preventDefault());
}

/**
 * 템플릿 이미지 업로드 처리
 */
function handleTemplateUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // 이미지 파일 검증
    if (!file.type.startsWith('image/')) {
        alert('이미지 파일만 업로드 가능합니다.');
        return;
    }

    const reader = new FileReader();
    
    reader.onload = function(e) {
        const img = new Image();
        
        img.onload = function() {
            templateImage = img;
            
            // 미리보기 표시
            const previewImg = document.getElementById('templateImage');
            previewImg.src = e.target.result;
            
            hideElement('templateUploadArea');
            showElement('templatePreview');
            
            log(`템플릿 이미지 로드 완료: ${file.name} (${img.width}x${img.height})`, 'success');
        };
        
        img.onerror = function() {
            alert('이미지 로드에 실패했습니다.');
        };
        
        img.src = e.target.result;
    };
    
    reader.readAsDataURL(file);
}

/**
 * 템플릿 이미지 제거
 */
function removeTemplate() {
    templateImage = null;
    document.getElementById('templateInput').value = '';
    document.getElementById('templateImage').src = '';
    
    showElement('templateUploadArea');
    hideElement('templatePreview');
    
    log('템플릿 이미지가 제거되었습니다.', 'info');
}

/**
 * 엑셀 파일 업로드 처리
 */
function handleExcelUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileNameDiv = document.getElementById('excelFileName');
    fileNameDiv.textContent = `📄 선택된 파일: ${file.name}`;
    fileNameDiv.classList.remove('hidden');
    
    log(`엑셀 파일 선택: ${file.name}`, 'info');
}

/**
 * 탭 전환
 */
function switchTab(tabName) {
    // 모든 탭과 컨텐츠 비활성화
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    // 선택된 탭 활성화
    const selectedTab = document.querySelector(`[data-tab="${tabName}"]`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }

    // 해당 컨텐츠 표시
    const tabContent = document.getElementById(`${tabName}Tab`);
    if (tabContent) {
        tabContent.classList.add('active');
    }

    log(`탭 전환: ${tabName === 'paste' ? '엑셀 붙여넣기' : '파일 업로드'}`, 'info');
}

/**
 * 키보드 단축키 설정
 */
document.addEventListener('keydown', function(e) {
    // Ctrl+Enter: 데이터 미리보기
    if (e.ctrlKey && e.key === 'Enter') {
        const activeTab = document.querySelector('.tab-content.active');
        if (activeTab && activeTab.id === 'pasteTab') {
            previewPasteData();
        } else if (activeTab && activeTab.id === 'fileTab') {
            previewFileData();
        }
    }
});

/**
 * 드래그 앤 드롭 지원 (템플릿)
 */
function initDragAndDrop() {
    const uploadArea = document.getElementById('templateUploadArea');
    
    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        this.style.background = '#e8f0ff';
    });
    
    uploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        this.style.background = '#f8f9ff';
    });
    
    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        this.style.background = '#f8f9ff';
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                const input = document.getElementById('templateInput');
                const dt = new DataTransfer();
                dt.items.add(file);
                input.files = dt.files;
                
                // 이벤트 트리거
                input.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
                alert('이미지 파일만 업로드 가능합니다.');
            }
        }
    });
}

// 드래그 앤 드롭 초기화
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDragAndDrop);
} else {
    initDragAndDrop();
}

/**
 * 에러 핸들링
 */
window.addEventListener('error', function(event) {
    console.error('전역 오류:', event.error);
    log(`시스템 오류: ${event.message}`, 'error');
});

window.addEventListener('unhandledrejection', function(event) {
    console.error('처리되지 않은 Promise 거부:', event.reason);
    log(`비동기 오류: ${event.reason}`, 'error');
});

/**
 * 페이지 언로드 시 경고 (생성 중일 때)
 */
window.addEventListener('beforeunload', function(e) {
    const generateBtn = document.getElementById('generateBtn');
    if (generateBtn && generateBtn.disabled) {
        e.preventDefault();
        e.returnValue = '카드 생성이 진행 중입니다. 페이지를 나가시겠습니까?';
        return e.returnValue;
    }
});
