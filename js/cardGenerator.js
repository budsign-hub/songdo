// 카드 생성 관련 함수들

let templateImage = null;
let generatedCards = [];

/**
 * 바코드 생성
 */
function generateBarcode(memberNumber) {
    return new Promise((resolve, reject) => {
        try {
            const canvas = document.createElement('canvas');
            
            // JsBarcode로 바코드 생성
            JsBarcode(canvas, String(memberNumber), {
                format: 'CODE128',
                width: 2.5,
                height: 80,
                displayValue: false, // 하단 텍스트 숨김
                margin: 10,
                background: 'transparent'
            });
            
            resolve(canvas);
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * 캔버스에 텍스트 그리기 (한글 지원)
 */
function drawText(ctx, text, x, y, fontSize, color = '#FFFFFF', align = 'center') {
    ctx.font = `${fontSize}px 'Malgun Gothic', '맑은 고딕', sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    
    // 텍스트 그림자 효과 (가독성 향상)
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    
    ctx.fillText(text, x, y);
    
    // 그림자 리셋
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

/**
 * 개별 카드 생성
 */
async function createMembershipCard(member) {
    if (!templateImage) {
        throw new Error('템플릿 이미지가 로드되지 않았습니다.');
    }

    const memberNo = String(member['회원번호'] || '').trim();
    const name = cleanName(member['성명'] || '');
    const grade = String(member['권종'] || '').trim();
    const expiry = member['만료일자'] || '';

    if (!memberNo || !name) {
        throw new Error('회원번호 또는 성명이 누락되었습니다.');
    }

    // 캔버스 생성
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // 템플릿 크기로 캔버스 설정
    canvas.width = templateImage.width;
    canvas.height = templateImage.height;

    // 템플릿 이미지 그리기
    ctx.drawImage(templateImage, 0, 0);

    // 텍스트 정보 그리기
    const centerX = canvas.width / 2;
    const textStartY = 250;
    const lineSpacing = 60;

    const texts = [
        expiry ? `사용기한: ${expiry}까지` : '사용기한: -',
        `회원명: ${name} (${grade})`,
        `회원번호: ${memberNo}`
    ];

    texts.forEach((text, index) => {
        const y = textStartY + (index * lineSpacing);
        drawText(ctx, text, centerX, y, 30);
    });

    // 바코드 생성 및 추가
    try {
        const barcodeCanvas = await generateBarcode(memberNo);
        
        // 바코드를 적절한 크기로 조정하여 배치
        const barcodeX = (canvas.width - 400) / 2;
        const barcodeY = 450;
        
        ctx.drawImage(barcodeCanvas, barcodeX, barcodeY, 400, 150);
    } catch (error) {
        log(`바코드 생성 실패 (${memberNo}): ${error.message}`, 'warning');
        // 바코드 없이 계속 진행
    }

    // Canvas를 Blob으로 변환
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve({
                blob: blob,
                filename: sanitizeFilename(`${memberNo}_${name}.png`),
                memberNo: memberNo,
                name: name
            });
        }, 'image/png');
    });
}

/**
 * 모든 카드 생성 (메인 함수)
 */
async function generateCards() {
    // 유효성 검사
    if (!templateImage) {
        alert('템플릿 이미지를 먼저 업로드해주세요.');
        return;
    }

    if (!currentData || currentData.length === 0) {
        alert('회원 데이터를 먼저 불러와주세요.');
        return;
    }

    // UI 초기화
    generatedCards = [];
    const generateBtn = document.getElementById('generateBtn');
    generateBtn.disabled = true;
    
    showElement('progressSection');
    showElement('logSection');
    hideElement('downloadSection');

    const logContent = document.getElementById('logContent');
    logContent.innerHTML = '';

    log('===== 카드 생성 시작 =====', 'info');
    log(`총 ${currentData.length}건의 카드를 생성합니다.`, 'info');

    const total = currentData.length;
    let successCount = 0;
    let failCount = 0;

    updateProgress(0, total);

    // 카드 생성 (비동기 처리)
    for (let i = 0; i < currentData.length; i++) {
        const member = currentData[i];
        
        try {
            const card = await createMembershipCard(member);
            generatedCards.push(card);
            successCount++;
            
            log(`✓ 생성 완료: ${card.filename}`, 'success');
        } catch (error) {
            failCount++;
            const memberNo = member['회원번호'] || '?';
            const name = member['성명'] || '?';
            log(`✗ 생성 실패: ${memberNo}_${name} - ${error.message}`, 'error');
        }

        updateProgress(i + 1, total);

        // UI 업데이트를 위한 짧은 대기
        await new Promise(resolve => setTimeout(resolve, 10));
    }

    log('===== 생성 완료 =====', 'info');
    log(`성공: ${successCount}건 | 실패: ${failCount}건`, 'info');

    generateBtn.disabled = false;

    if (successCount > 0) {
        showElement('downloadSection');
        alert(`카드 생성이 완료되었습니다!\n성공: ${successCount}건 | 실패: ${failCount}건`);
    } else {
        alert('카드 생성에 실패했습니다. 로그를 확인해주세요.');
    }
}

/**
 * 모든 카드를 ZIP으로 다운로드
 */
async function downloadAllCards() {
    if (generatedCards.length === 0) {
        alert('생성된 카드가 없습니다.');
        return;
    }

    log('ZIP 파일 생성 중...', 'info');

    try {
        const zip = new JSZip();
        const cardsFolder = zip.folder('membership_cards');

        // 모든 카드를 ZIP에 추가
        generatedCards.forEach(card => {
            cardsFolder.file(card.filename, card.blob);
        });

        // ZIP 생성
        const content = await zip.generateAsync({
            type: 'blob',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 }
        });

        // 다운로드
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = `연간이용권_${new Date().getTime()}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        log(`ZIP 다운로드 완료: ${generatedCards.length}개 파일`, 'success');
    } catch (error) {
        alert('ZIP 생성 실패: ' + error.message);
        log('ZIP 생성 오류: ' + error.message, 'error');
    }
}

/**
 * 폴더에 개별 파일로 저장 (File System Access API 사용)
 */
async function saveCardsToFolder() {
    if (generatedCards.length === 0) {
        alert('생성된 카드가 없습니다.');
        return;
    }

    // 브라우저 지원 여부 확인
    if (!('showDirectoryPicker' in window)) {
        alert(
            '이 기능은 Chrome 86+ 또는 Edge 86+ 브라우저에서만 지원됩니다.\n\n' +
            '현재 브라우저에서는 "ZIP 다운로드" 기능을 사용해주세요.\n\n' +
            '지원 브라우저:\n' +
            '✓ Chrome 86 이상\n' +
            '✓ Edge 86 이상\n' +
            '✗ Firefox (미지원)\n' +
            '✗ Safari (미지원)'
        );
        return;
    }

    try {
        // 사용자에게 폴더 선택 요청
        log('폴더 선택 대화상자를 열었습니다...', 'info');
        const directoryHandle = await window.showDirectoryPicker({
            mode: 'readwrite',
            startIn: 'downloads'
        });

        log(`선택된 폴더: ${directoryHandle.name}`, 'info');
        log(`${generatedCards.length}개 파일 저장 시작...`, 'info');

        let successCount = 0;
        let failCount = 0;

        // 각 카드를 개별 파일로 저장
        for (let i = 0; i < generatedCards.length; i++) {
            const card = generatedCards[i];
            
            try {
                // 파일 생성
                const fileHandle = await directoryHandle.getFileHandle(card.filename, {
                    create: true
                });

                // 파일에 데이터 쓰기
                const writable = await fileHandle.createWritable();
                await writable.write(card.blob);
                await writable.close();

                successCount++;
                log(`✓ 저장 완료: ${card.filename}`, 'success');

                // 진행 상황 업데이트
                const percent = Math.round(((i + 1) / generatedCards.length) * 100);
                updateProgress(i + 1, generatedCards.length);

            } catch (error) {
                failCount++;
                log(`✗ 저장 실패: ${card.filename} - ${error.message}`, 'error');
            }

            // UI 업데이트를 위한 짧은 대기
            await new Promise(resolve => setTimeout(resolve, 10));
        }

        log('===== 폴더 저장 완료 =====', 'info');
        log(`성공: ${successCount}건 | 실패: ${failCount}건`, 'info');
        
        alert(
            `폴더에 파일 저장이 완료되었습니다!\n\n` +
            `저장 위치: ${directoryHandle.name}\n` +
            `성공: ${successCount}건\n` +
            `실패: ${failCount}건`
        );

    } catch (error) {
        if (error.name === 'AbortError') {
            log('폴더 선택이 취소되었습니다.', 'warning');
        } else {
            console.error('폴더 저장 오류:', error);
            log(`폴더 저장 오류: ${error.message}`, 'error');
            alert('폴더 저장 중 오류가 발생했습니다.\n' + error.message);
        }
    }
}

/**
 * 개별 카드 미리보기 (선택사항)
 */
function previewCard(index) {
    if (!generatedCards[index]) return;

    const card = generatedCards[index];
    const url = URL.createObjectURL(card.blob);
    
    const win = window.open('', '_blank');
    win.document.write(`
        <html>
        <head>
            <title>${card.filename}</title>
            <style>
                body { margin: 0; display: flex; justify-content: center; align-items: center; 
                       min-height: 100vh; background: #333; }
                img { max-width: 100%; max-height: 100vh; }
            </style>
        </head>
        <body>
            <img src="${url}" alt="${card.filename}">
        </body>
        </html>
    `);
}
