// 유틸리티 함수들

/**
 * 날짜 정규화 함수
 * 엑셀 시리얼 번호, 문자열, Date 객체를 모두 YYYY-MM-DD 형식으로 변환
 */
function normalizeDate(val) {
    if (!val || val === '' || val === 'nan' || val === 'NaN') {
        return '';
    }

    // Date 객체인 경우
    if (val instanceof Date) {
        return formatDate(val);
    }

    // 숫자인 경우 (엑셀 시리얼 번호)
    if (typeof val === 'number') {
        // 엑셀 시리얼 번호를 Date로 변환 (1900-01-01 기준)
        const date = new Date((val - 25569) * 86400 * 1000);
        return formatDate(date);
    }

    // 문자열인 경우
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'nan') {
        return '';
    }

    // 날짜 파싱 시도
    const date = new Date(str);
    if (!isNaN(date.getTime())) {
        return formatDate(date);
    }

    // 파싱 실패 시 원본 반환
    return str;
}

/**
 * Date 객체를 YYYY-MM-DD 형식으로 변환
 */
function formatDate(date) {
    if (!date || isNaN(date.getTime())) {
        return '';
    }
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

/**
 * 성명에서 괄호 제거 (예: "홍길동(영문명)" -> "홍길동")
 */
function cleanName(name) {
    if (!name) return '';
    return String(name).trim().replace(/\s*\(.*?\)\s*/g, '');
}

/**
 * 컬럼명 정규화
 */
function normalizeColumns(data) {
    if (!data || data.length === 0) return data;

    // 첫 행이 헤더인지 확인
    const firstRow = data[0];
    const keys = Object.keys(firstRow);

    // 컬럼명 매핑
    const columnMap = {
        '이름': '성명',
        '회원명': '성명',
        '만료': '만료일자',
        '만료일': '만료일자',
        '만기': '만료일자',
        '유효기간': '만료일자',
        '사용기한': '만료일자',
        '만료일자(종료)': '만료일자'
    };

    return data.map(row => {
        const newRow = {};
        
        for (const [key, value] of Object.entries(row)) {
            const trimmedKey = key.trim();
            const mappedKey = columnMap[trimmedKey] || trimmedKey;
            
            // 날짜 필드 정규화
            if (mappedKey === '만료일자') {
                newRow[mappedKey] = normalizeDate(value);
            }
            // 성명 필드 정규화
            else if (mappedKey === '성명') {
                newRow[mappedKey] = cleanName(value);
            }
            // 기타 필드
            else {
                newRow[mappedKey] = value;
            }
        }
        
        return newRow;
    });
}

/**
 * 필수 컬럼 검증
 */
function validateColumns(data) {
    const requiredCols = ['성명', '회원번호', '권종', '만료일자'];
    
    if (!data || data.length === 0) {
        return { valid: false, message: '데이터가 비어있습니다.' };
    }

    const firstRow = data[0];
    const keys = Object.keys(firstRow);
    const missing = requiredCols.filter(col => !keys.includes(col));

    if (missing.length > 0) {
        return { 
            valid: false, 
            message: `필수 열이 없습니다: ${missing.join(', ')}\n현재 열: ${keys.join(', ')}` 
        };
    }

    return { valid: true, message: 'OK' };
}

/**
 * 로그 출력 함수
 */
function log(message, type = 'info') {
    const logContent = document.getElementById('logContent');
    if (!logContent) return;

    const timestamp = new Date().toLocaleTimeString('ko-KR');
    const line = document.createElement('div');
    line.className = `log-${type}`;
    line.textContent = `[${timestamp}] ${message}`;
    
    logContent.appendChild(line);
    logContent.scrollTop = logContent.scrollHeight;
}

/**
 * 진행률 업데이트
 */
function updateProgress(current, total) {
    const progressFill = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    if (progressFill && progressText) {
        const percentage = (current / total) * 100;
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = `${current} / ${total}`;
    }
}

/**
 * Base64를 Blob으로 변환
 */
function base64ToBlob(base64, type = 'image/png') {
    const byteString = atob(base64.split(',')[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    
    return new Blob([ab], { type });
}

/**
 * 파일명 안전화
 */
function sanitizeFilename(filename) {
    return filename
        .replace(/[<>:"/\\|?*]/g, '_')
        .replace(/\s+/g, '_')
        .substring(0, 200);
}

/**
 * 엘리먼트 표시/숨김
 */
function showElement(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
}

function hideElement(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
}
