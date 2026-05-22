// ========================
// Sidebar Toggle
// ========================
const sidebar = document.getElementById('sidebar');
const mainWrapper = document.getElementById('mainWrapper');
const sidebarToggle = document.getElementById('sidebarToggle');

sidebarToggle?.addEventListener('click', () => {
  if (window.innerWidth >= 992) {
    document.body.classList.toggle('sidebar-collapsed');
  } else {
    sidebar?.classList.toggle('mobile-open');
  }
});

// Close sidebar on mobile when clicking outside
document.addEventListener('click', (e) => {
  if (window.innerWidth < 992) {
    if (!sidebar?.contains(e.target) && !sidebarToggle?.contains(e.target)) {
      sidebar?.classList.remove('mobile-open');
    }
  }
});

// ========================
// Current Date Display
// ========================
const dateEl = document.getElementById('currentDate');
if (dateEl) {
  const now = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  dateEl.textContent = now.toLocaleDateString('ar-EG', options);
}

// ========================
// Auto-dismiss alerts
// ========================
setTimeout(() => {
  document.querySelectorAll('.alert').forEach(alert => {
    const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
    bsAlert?.close();
  });
}, 5000);

// ========================
// Delete Confirmation
// ========================
document.querySelectorAll('[data-confirm]').forEach(el => {
  el.addEventListener('click', (e) => {
    const msg = el.dataset.confirm || 'هل أنت متأكد من هذا الإجراء؟';
    if (!confirm(msg)) e.preventDefault();
  });
});

// ========================
// Format numbers as EGP currency
// ========================
function formatEGP(amount) {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency', currency: 'EGP', minimumFractionDigits: 0
  }).format(amount);
}

// ========================
// Payroll Calculator (preview)
// ========================
function calculatePayrollPreview() {
  const base = parseFloat(document.getElementById('base_salary')?.value || 0);
  const housing = parseFloat(document.getElementById('housing')?.value || 0);
  const transport = parseFloat(document.getElementById('transport')?.value || 0);
  const gross = base + housing + transport;

  // Social insurance
  const maxInsurable = 11600;
  const insurable = Math.min(gross, maxInsurable);
  const si = insurable * 0.11;

  // Tax (simplified preview)
  const monthlyTaxable = gross - si;
  const annual = monthlyTaxable * 12;
  let tax = 0;
  if (annual > 55000) tax += Math.min(annual - 55000, 15000) * 0.10;
  if (annual > 70000) tax += Math.min(annual - 70000, 130000) * 0.15;
  if (annual > 200000) tax += Math.min(annual - 200000, 200000) * 0.20;
  if (annual > 400000) tax += (annual - 400000) * 0.225;
  tax = tax / 12;

  const net = gross - si - tax;

  const previewEl = document.getElementById('payroll-preview');
  if (previewEl) {
    previewEl.innerHTML = `
      <div class="row g-2 text-center">
        <div class="col-4">
          <div class="p-2 bg-success bg-opacity-10 rounded">
            <div class="fw-bold text-success" style="font-size:1rem">${Math.round(gross).toLocaleString('ar-EG')}</div>
            <div style="font-size:0.7rem" class="text-muted">إجمالي الراتب</div>
          </div>
        </div>
        <div class="col-4">
          <div class="p-2 bg-danger bg-opacity-10 rounded">
            <div class="fw-bold text-danger" style="font-size:1rem">${Math.round(si + tax).toLocaleString('ar-EG')}</div>
            <div style="font-size:0.7rem" class="text-muted">إجمالي الخصومات</div>
          </div>
        </div>
        <div class="col-4">
          <div class="p-2 bg-primary bg-opacity-10 rounded">
            <div class="fw-bold text-primary" style="font-size:1rem">${Math.round(net).toLocaleString('ar-EG')}</div>
            <div style="font-size:0.7rem" class="text-muted">صافي الراتب</div>
          </div>
        </div>
      </div>
    `;
  }
}

// Attach real-time calculation
['base_salary', 'housing', 'transport'].forEach(id => {
  document.getElementById(id)?.addEventListener('input', calculatePayrollPreview);
});

// ========================
// Bulk Attendance
// ========================
const selectAllChk = document.getElementById('selectAll');
if (selectAllChk) {
  selectAllChk.addEventListener('change', () => {
    document.querySelectorAll('.emp-checkbox').forEach(chk => {
      chk.checked = selectAllChk.checked;
    });
  });
}

// ========================
// Leave Days Calculator
// ========================
const startDate = document.getElementById('start_date');
const endDate = document.getElementById('end_date');
const daysCount = document.getElementById('days_count');

function calcDays() {
  if (startDate?.value && endDate?.value) {
    const s = new Date(startDate.value);
    const e = new Date(endDate.value);
    const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1;
    if (daysCount) daysCount.value = Math.max(1, diff);
  }
}

startDate?.addEventListener('change', calcDays);
endDate?.addEventListener('change', calcDays);

// ========================
// Initialize Charts (if on dashboard)
// ========================
window.initDashboardCharts = function(deptData, genderData) {
  // Department chart
  const deptCtx = document.getElementById('deptChart');
  if (deptCtx && deptData) {
    new Chart(deptCtx, {
      type: 'bar',
      data: {
        labels: deptData.map(d => d.name),
        datasets: [{
          label: 'عدد الموظفين',
          data: deptData.map(d => d.count),
          backgroundColor: 'rgba(30,58,95,0.75)',
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // Gender donut
  const genderCtx = document.getElementById('genderChart');
  if (genderCtx && genderData) {
    const male = genderData.find(g => g.gender === 'male')?.count || 0;
    const female = genderData.find(g => g.gender === 'female')?.count || 0;
    new Chart(genderCtx, {
      type: 'doughnut',
      data: {
        labels: ['ذكور', 'إناث'],
        datasets: [{
          data: [male, female],
          backgroundColor: ['rgba(30,58,95,0.8)', 'rgba(0,180,216,0.8)'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { family: 'Cairo' } } }
        },
        cutout: '65%'
      }
    });
  }
};

// ========================
// Print
// ========================
window.printPage = function() { window.print(); };
