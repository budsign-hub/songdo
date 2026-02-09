// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        const targetId = tab.dataset.tab + 'Tab';
        document.getElementById(targetId).classList.add('active');
    });
});

function getActiveTab() {
    const activeTab = document.querySelector('.tab.active');
    return activeTab ? activeTab.dataset.tab : 'text';
}

function getQRContent() {
    const tab = getActiveTab();

    if (tab === 'text') {
        return document.getElementById('textInput').value.trim();
    }

    if (tab === 'wifi') {
        const ssid = document.getElementById('wifiSsid').value.trim();
        const password = document.getElementById('wifiPassword').value.trim();
        const encryption = document.getElementById('wifiEncryption').value;
        if (!ssid) return '';
        const escapedSsid = ssid.replace(/([\\;,:"'])/g, '\\$1');
        const escapedPass = password.replace(/([\\;,:"'])/g, '\\$1');
        if (encryption === 'nopass') {
            return `WIFI:T:nopass;S:${escapedSsid};;`;
        }
        return `WIFI:T:${encryption};S:${escapedSsid};P:${escapedPass};;`;
    }

    if (tab === 'contact') {
        const name = document.getElementById('contactName').value.trim();
        const phone = document.getElementById('contactPhone').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const org = document.getElementById('contactOrg').value.trim();
        if (!name && !phone) return '';
        let vcard = 'BEGIN:VCARD\nVERSION:3.0\n';
        if (name) vcard += `FN:${name}\n`;
        if (phone) vcard += `TEL:${phone}\n`;
        if (email) vcard += `EMAIL:${email}\n`;
        if (org) vcard += `ORG:${org}\n`;
        vcard += 'END:VCARD';
        return vcard;
    }

    return '';
}

function generateQR() {
    const content = getQRContent();
    if (!content) {
        alert('QR 코드로 변환할 내용을 입력해주세요.');
        return;
    }

    const size = parseInt(document.getElementById('qrSize').value);
    const fgColor = document.getElementById('qrFgColor').value;
    const bgColor = document.getElementById('qrBgColor').value;
    const errorLevel = document.getElementById('qrErrorLevel').value;

    const canvas = document.createElement('canvas');
    const qrContainer = document.getElementById('qrCanvas');
    qrContainer.innerHTML = '';

    QRCode.toCanvas(canvas, content, {
        width: size,
        margin: 2,
        color: {
            dark: fgColor,
            light: bgColor
        },
        errorCorrectionLevel: errorLevel
    }, function (error) {
        if (error) {
            alert('QR 코드 생성 중 오류가 발생했습니다: ' + error.message);
            return;
        }
        qrContainer.appendChild(canvas);
        document.getElementById('resultSection').classList.remove('hidden');
    });
}

function downloadQR(format) {
    const content = getQRContent();
    if (!content) return;

    const size = parseInt(document.getElementById('qrSize').value);
    const fgColor = document.getElementById('qrFgColor').value;
    const bgColor = document.getElementById('qrBgColor').value;
    const errorLevel = document.getElementById('qrErrorLevel').value;

    const options = {
        width: size,
        margin: 2,
        color: {
            dark: fgColor,
            light: bgColor
        },
        errorCorrectionLevel: errorLevel
    };

    if (format === 'svg') {
        QRCode.toString(content, { ...options, type: 'svg' }, function (error, svgString) {
            if (error) {
                alert('SVG 생성 중 오류가 발생했습니다.');
                return;
            }
            const blob = new Blob([svgString], { type: 'image/svg+xml' });
            downloadBlob(blob, 'qrcode.svg');
        });
    } else {
        QRCode.toDataURL(content, { ...options, type: 'image/png' }, function (error, url) {
            if (error) {
                alert('PNG 생성 중 오류가 발생했습니다.');
                return;
            }
            const link = document.createElement('a');
            link.download = 'qrcode.png';
            link.href = url;
            link.click();
        });
    }
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
}

// Enter key support for text input
document.getElementById('textInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        generateQR();
    }
});
