// Global state
let attendanceList = JSON.parse(localStorage.getItem('attendance')) || [];
let html5QrcodeScanner;

// Demo student names
const demoStudents = [
    'John Smith', 'Alice Johnson', 'Bob Wilson',
    'Carol Davis', 'Emma Taylor'
];

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initializeScanner();
    updateAttendanceDisplay();
    bindEnterKeys();
});

// Bind Enter key for inputs
function bindEnterKeys() {
    document.getElementById('student-name')
        .addEventListener('keypress', e => {
            if (e.key === 'Enter') markManualAttendance();
        });
    document.getElementById('qr-text')
        .addEventListener('keypress', e => {
            if (e.key === 'Enter') generateQR();
        });
}

// Initialize the QR scanner
function initializeScanner() {
    html5QrcodeScanner = new Html5QrcodeScanner(
        'qr-reader',
        { fps: 10, qrbox: { width: 300, height: 300 }, aspectRatio: 1.0 },
        /* verbose= */ false
    );
    html5QrcodeScanner.render(onScanSuccess, onScanError);
}

function onScanSuccess(text) {
    addStudentAttendance(text);
    showTempMessage(`✅ Scanned: ${text}`, 'success');
}

function onScanError(err) {
    // Silent errors
}

// Generate a single QR code
function generateQR() {
    const text = document.getElementById('qr-text').value.trim();
    if (!text) return alert('Enter a student name!');
    createQRCode(text);
    document.getElementById('qr-text').value = '';
}

// Generate 5 demo QR codes
function generateBulkQR() {
    document.getElementById('qr-output').innerHTML = '<h3>Demo QR Codes:</h3>';
    demoStudents.forEach(name => createQRCode(name));
    showNotification('✅ Generated 5 demo QR codes!', 'success');
}

// Create and display one QR code
function createQRCode(text) {
    const container = document.getElementById('qr-output');
    const item = document.createElement('div');
    item.className = 'qr-item';
    const canvasDiv = document.createElement('div');
    const label = document.createElement('h4');
    label.textContent = text;
    item.appendChild(canvasDiv);
    item.appendChild(label);
    container.appendChild(item);
    QRCode.toCanvas(canvasDiv, text, { width:150, height:150 }, err => {
        if (err) console.error(err);
    });
}

// Add student to attendance
function addStudentAttendance(name) {
    name = name.trim();
    if (attendanceList.some(s => s.name.toLowerCase()===name.toLowerCase())) {
        showNotification(`${name} is already marked present!`, 'error');
        return;
    }
    const record = { name, time: new Date().toLocaleTimeString(), timestamp: Date.now() };
    attendanceList.push(record);
    saveAndRefresh();
    showNotification(`✅ ${name} marked present!`, 'success');
}

// Manual entry
function markManualAttendance() {
    const name = document.getElementById('student-name').value.trim();
    if (!name) return alert('Enter a student name!');
    addStudentAttendance(name);
    document.getElementById('student-name').value = '';
}

// Update list UI
function updateAttendanceDisplay() {
    const list = document.getElementById('attendance-list');
    document.getElementById('attendance-count').textContent = attendanceList.length;
    list.innerHTML = '';
    if (!attendanceList.length) {
        list.innerHTML = '<p style="text-align:center;color:#666">No students yet.</p>';
        return;
    }
    attendanceList.forEach((s,i) => {
        const div = document.createElement('div');
        div.className = 'attendance-item';
        div.innerHTML = `
            <div class="student-info">
                <div class="student-name">${s.name}</div>
                <div class="student-time">⏰ ${s.time}</div>
            </div>
            <button class="remove-btn" onclick="removeStudent(${i})">Remove</button>
        `;
        list.appendChild(div);
    });
}

// Remove a student
function removeStudent(idx) {
    const name = attendanceList[idx].name;
    attendanceList.splice(idx,1);
    saveAndRefresh();
    showNotification(`${name} removed`, 'info');
}

// Add demo students
function addDemoStudents() {
    let added = 0;
    demoStudents.forEach(name => {
        if (!attendanceList.some(s=>s.name.toLowerCase()===name.toLowerCase())) {
            attendanceList.push({ name, time:new Date().toLocaleTimeString(), timestamp:Date.now() });
            added++;
        }
    });
    if (added) saveAndRefresh(), showNotification(`✅ Added ${added} demo students!`, 'success');
    else showNotification('Demo students already present', 'info');
}

// Export CSV
function exportAttendance() {
    if (!attendanceList.length) return alert('No data to export!');
    let csv = 'Student Name,Time,Date\n';
    attendanceList.forEach(s => {
        const date = new Date(s.timestamp).toLocaleDateString();
        csv += `"${s.name}","${s.time}","${date}"\n`;
    });
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `attendance_${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    showNotification('📊 CSV exported!', 'success');
}

// Clear all
function clearAttendance() {
    if (!attendanceList.length) return alert('Nothing to clear!');
    if (!confirm('Clear all attendance?')) return;
    attendanceList = [];
    saveAndRefresh();
    showNotification('🗑️ Cleared all', 'info');
}

// Save to localStorage and refresh UI
function saveAndRefresh() {
    localStorage.setItem('attendance', JSON.stringify(attendanceList));
    updateAttendanceDisplay();
}

// Show a toast notification
function showNotification(msg, type) {
    const old = document.querySelector('.notification');
    if (old) old.remove();
    const n = document.createElement('div');
    n.className = `notification ${type}`;
    n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(()=>n.remove(), 3000);
}

// Temporary result message below scanner
function showTempMessage(msg, type) {
    const el = document.getElementById('qr-reader-results');
    el.innerHTML = `<div class="${type}">${msg}</div>`;
    setTimeout(()=>el.innerHTML='',3000);
}
