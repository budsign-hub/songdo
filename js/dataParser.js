// 데이터 파싱 관련 함수들

let currentData = null;

/**
 * 탭 붙여넣기 데이터를 배열로 파싱
 */
function parsePasteData(text) {
    if (!text || !text.trim()) {
        return null;
    }

    const lines = text.trim().split('\n').filter(line => line.trim());
    if (lines.length === 0) {
        return null;
    }

    // 각 라인을 탭으로 분리
    const table = lines.map(line => line.split('\t').map(cell => cell.trim()));
    
    // 최대 컬럼 수 확인
    const maxCols = Math.max(...table.map(row => row.length));
    
    // 첫 행이 헤더인지 확인
    const firstRow = table[0];
    const headerIndicators = ['성명', '회원', '권종', '만료', '만기', '유효기간', '사용기한'];
    const hasHeader = firstRow.some(cell => 
        headerIndicators.some(indicator => String(cell).includes(indicator))
    );

    let data = [];

    if (hasHeader) {
        // 헤더가 있는 경우
        const headers = firstRow;
        
        for (let i = 1; i < table.length; i++) {
            const row = table[i];
            const obj = {};
            
            headers.forEach((header, index) => {
                obj[header] = row[index] || '';
            });
            
            data.push(obj);
        }
    } else {
        // 헤더가 없는 경우 - 컬럼 수에 따라 자동 매핑
        if (maxCols >= 7) {
            // 7열 이상: [회원번호, _빈칸, 권종, 성명, 연락처, 발급일자, 만료일자, (상태)]
            const headers = ['회원번호', '_빈칸', '권종', '성명', '연락처', '발급일자', '만료일자'];
            if (maxCols >= 8) headers.push('상태');
            
            table.forEach(row => {
                const obj = {};
                headers.forEach((header, index) => {
                    obj[header] = row[index] || '';
                });
                data.push(obj);
            });
        } else if (maxCols === 6) {
            // 6열: [회원번호, _빈칸, 권종, 성명, 연락처, 만료일자]
            const headers = ['회원번호', '_빈칸', '권종', '성명', '연락처', '만료일자'];
            
            table.forEach(row => {
                const obj = {};
                headers.forEach((header, index) => {
                    obj[header] = row[index] || '';
                });
                data.push(obj);
            });
        } else if (maxCols >= 5) {
            // 5열: [회원번호, _빈칸, 권종, 성명, 연락처]
            const headers = ['회원번호', '_빈칸', '권종', '성명', '연락처'];
            
            table.forEach(row => {
                const obj = {};
                headers.forEach((header, index) => {
                    obj[header] = row[index] || '';
                });
                // 만료일자 필드 추가 (빈 값)
                obj['만료일자'] = '';
                data.push(obj);
            });
        } else {
            // 컬럼이 너무 적음
            alert('데이터 형식이 올바르지 않습니다. 최소 5개 컬럼이 필요합니다.');
            return null;
        }
    }

    // 데이터 정규화
    data = normalizeColumns(data);
    
    return data;
}

/**
 * 엑셀 파일을 읽어서 배열로 변환
 */
async function parseExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                
                // 첫 번째 시트 읽기
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];
                
                // JSON으로 변환
                let jsonData = XLSX.utils.sheet_to_json(worksheet, { 
                    raw: false,
                    dateNF: 'yyyy-mm-dd'
                });
                
                // 데이터 정규화
                jsonData = normalizeColumns(jsonData);
                
                resolve(jsonData);
            } catch (error) {
                reject(error);
            }
        };
        
        reader.onerror = function(error) {
            reject(error);
        };
        
        reader.readAsArrayBuffer(file);
    });
}

/**
 * 데이터 미리보기 테이블 생성
 */
function createPreviewTable(data, maxRows = 5) {
    if (!data || data.length === 0) {
        return '<p>데이터가 없습니다.</p>';
    }

    const headers = Object.keys(data[0]);
    const previewData = data.slice(0, maxRows);

    let html = '<table>';
    
    // 헤더
    html += '<thead><tr>';
    headers.forEach(header => {
        html += `<th>${header}</th>`;
    });
    html += '</tr></thead>';
    
    // 데이터 행
    html += '<tbody>';
    previewData.forEach(row => {
        html += '<tr>';
        headers.forEach(header => {
            const value = row[header] !== undefined ? row[header] : '';
            html += `<td>${value}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody>';
    
    html += '</table>';
    
    return html;
}

/**
 * 클립보드에서 데이터 불러오기
 */
async function loadFromClipboard() {
    try {
        const text = await navigator.clipboard.readText();
        document.getElementById('pasteArea').value = text;
        log('클립보드에서 데이터를 불러왔습니다.', 'success');
    } catch (error) {
        // 클립보드 API 실패 시 수동 붙여넣기 안내
        alert('클립보드 접근 권한이 없습니다.\n직접 붙여넣기(Ctrl+V)를 사용해주세요.');
        document.getElementById('pasteArea').focus();
    }
}

/**
 * 붙여넣기 데이터 미리보기
 */
function previewPasteData() {
    const pasteArea = document.getElementById('pasteArea');
    const text = pasteArea.value;

    if (!text.trim()) {
        alert('붙여넣기 영역이 비어있습니다.');
        return;
    }

    const data = parsePasteData(text);
    if (!data) {
        alert('데이터 파싱에 실패했습니다.');
        return;
    }

    const validation = validateColumns(data);
    if (!validation.valid) {
        alert(validation.message);
        return;
    }

    currentData = data;
    displayPreview(data);
    log(`붙여넣기 데이터 로드 완료: ${data.length}행`, 'success');
}

/**
 * 파일 데이터 미리보기
 */
async function previewFileData() {
    const fileInput = document.getElementById('excelInput');
    const file = fileInput.files[0];

    if (!file) {
        alert('엑셀 파일을 선택해주세요.');
        return;
    }

    try {
        const data = await parseExcelFile(file);
        
        const validation = validateColumns(data);
        if (!validation.valid) {
            alert(validation.message);
            return;
        }

        currentData = data;
        displayPreview(data);
        log(`파일 데이터 로드 완료: ${data.length}행 - ${file.name}`, 'success');
    } catch (error) {
        alert('파일 읽기 실패: ' + error.message);
        log('파일 읽기 오류: ' + error.message, 'error');
    }
}

/**
 * 미리보기 표시
 */
function displayPreview(data) {
    const previewDiv = document.getElementById('dataPreview');
    const previewTable = document.getElementById('previewTable');
    const dataStats = document.getElementById('dataStats');

    previewTable.innerHTML = createPreviewTable(data, 5);
    dataStats.innerHTML = `✅ 총 ${data.length}건의 데이터가 로드되었습니다.`;
    
    previewDiv.classList.remove('hidden');
    
    // 로그 섹션 표시
    showElement('logSection');
}
