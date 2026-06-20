// StudyMate - Core Logic & Controllers

// -------------------------------------------------------------
// App State
// -------------------------------------------------------------
let state = {
  schedules: [],
  assignments: [],
  exams: [],
  activeTab: 'dashboard',
  calendarDate: new Date(),
  selectedCalendarDate: new Date(),
  studyPlan: null,
  chatHistory: [],
  // Track plan execution state (simulated check-offs for today's plan)
  completedPlanTasks: {} // Maps "YYYY-MM-DD:task_id" -> boolean
};

// -------------------------------------------------------------
// Date Helpers
// -------------------------------------------------------------
function getFutureDateOffset(daysOffset) {
  const d = new Date();
  d.setMinutes(d.getMinutes() + daysOffset * 24 * 60);
  return d;
}

function toISOStringLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// -------------------------------------------------------------
// Demo Data (Korean Academic Planner Style)
// -------------------------------------------------------------
const DEMO_ASSIGNMENTS = [
  {
    id: 'assign-d1',
    subject: '자료구조론',
    title: '트리 및 Graph 순회 알고리즘 코딩 구현',
    deadline: toISOStringLocalDate(getFutureDateOffset(1.5)), // Due in 36 hours
    priority: 5,
    estimatedHours: 6,
    completed: false
  },
  {
    id: 'assign-d2',
    subject: '중국어회화 I',
    title: '자기소개 및 가족 소개 에세이 작성',
    deadline: toISOStringLocalDate(getFutureDateOffset(4.2)), // Due in ~4 days
    priority: 4,
    estimatedHours: 4,
    completed: false
  },
  {
    id: 'assign-d3',
    subject: '마케팅원론',
    title: 'STP 전략 분석 팀 프로젝트 PPT 초안',
    deadline: toISOStringLocalDate(getFutureDateOffset(6.8)), // Due in ~7 days
    priority: 3,
    estimatedHours: 8,
    completed: false
  },
  {
    id: 'assign-d4',
    subject: '대학수학 I',
    title: '미적분학 예습 문제풀이 퀴즈 1차',
    deadline: toISOStringLocalDate(getFutureDateOffset(-1.2)), // Overdue by 1 day
    priority: 2,
    estimatedHours: 2,
    completed: true
  }
];

const DEMO_EXAMS = [
  {
    id: 'exam-d1',
    subject: '자료구조론',
    date: toISOStringLocalDate(getFutureDateOffset(5.0)), // Exam in 5 days
    range: '1장 배열/연결리스트 ~ 5장 트리/이진 탐색 트리',
    priority: 5,
    estimatedHours: 12
  },
  {
    id: 'exam-d2',
    subject: '대학수학 I',
    date: toISOStringLocalDate(getFutureDateOffset(12.0)), // Exam in 12 days
    range: '적분법 응용 (6장 ~ 8장) 전체',
    priority: 3,
    estimatedHours: 8
  }
];

const DEMO_SCHEDULES = [
  {
    id: 'sched-d1',
    title: '자료구조론 대면 전공 강의',
    type: 'class',
    start: toISOStringLocalDate(getFutureDateOffset(0.05)), // In 1 hour
    end: toISOStringLocalDate(getFutureDateOffset(0.15)), // 2 hours lecture
    priority: 3,
    estimatedHours: 2
  },
  {
    id: 'sched-d2',
    title: '알고리즘 코딩 동아리 세미나',
    type: 'study',
    start: toISOStringLocalDate(getFutureDateOffset(1.1)), // Tomorrow afternoon
    end: toISOStringLocalDate(getFutureDateOffset(1.2)),
    priority: 4,
    estimatedHours: 3
  },
  {
    id: 'sched-d3',
    title: '영어 회화 동아리 뒤풀이 모임',
    type: 'extracurricular',
    start: toISOStringLocalDate(getFutureDateOffset(3.4)), 
    end: toISOStringLocalDate(getFutureDateOffset(3.6)),
    priority: 1,
    estimatedHours: 4
  }
];

// -------------------------------------------------------------
// App Initialization
// -------------------------------------------------------------
function initApp() {
  // Load local storage
  const storedAssignments = localStorage.getItem('sm_assignments');
  const storedExams = localStorage.getItem('sm_exams');
  const storedSchedules = localStorage.getItem('sm_schedules');
  const storedPlan = localStorage.getItem('sm_studyplan');
  const storedChat = localStorage.getItem('sm_chathistory');
  const storedPlanComp = localStorage.getItem('sm_plancompleted');

  if (storedAssignments && storedExams && storedSchedules) {
    state.assignments = JSON.parse(storedAssignments);
    state.exams = JSON.parse(storedExams);
    state.schedules = JSON.parse(storedSchedules);
  } else {
    // Populate demo data
    state.assignments = [...DEMO_ASSIGNMENTS];
    state.exams = [...DEMO_EXAMS];
    state.schedules = [...DEMO_SCHEDULES];
    saveStateToLocalStorage();
  }

  if (storedPlan) {
    state.studyPlan = JSON.parse(storedPlan);
  }
  if (storedChat) {
    state.chatHistory = JSON.parse(storedChat);
  } else {
    state.chatHistory = [
      { sender: 'coach', text: "안녕하세요! StudyMate 학업 코치입니다. 현재 시험 일정이나 과제 공부 시간 배분으로 고민이 있으신가요?\n상황을 입력해 주시면 전용 전략을 수립해 드리겠습니다." }
    ];
  }
  if (storedPlanComp) {
    state.completedPlanTasks = JSON.parse(storedPlanComp);
  }

  // Setup Event Listeners
  setupNavigation();
  setupFormSubmissions();
  setupCalendarControls();
  setupPlannerControls();
  setupCoachControls();
  setupModalControls();

  // Initial updates
  updateAppUI();
  updateHeaderDate();

  // Polling update for D-Days every minute
  setInterval(updateCountdowns, 60000);
}

function saveStateToLocalStorage() {
  localStorage.setItem('sm_assignments', JSON.stringify(state.assignments));
  localStorage.setItem('sm_exams', JSON.stringify(state.exams));
  localStorage.setItem('sm_schedules', JSON.stringify(state.schedules));
  localStorage.setItem('sm_plancompleted', JSON.stringify(state.completedPlanTasks));
  if (state.studyPlan) {
    localStorage.setItem('sm_studyplan', JSON.stringify(state.studyPlan));
  } else {
    localStorage.removeItem('sm_studyplan');
  }
  localStorage.setItem('sm_chathistory', JSON.stringify(state.chatHistory));
}

// -------------------------------------------------------------
// Navigation Controller
// -------------------------------------------------------------
function setupNavigation() {
  const links = document.querySelectorAll('.nav-link, .mobile-nav-link');
  links.forEach(l => {
    l.addEventListener('click', () => {
      const target = l.getAttribute('data-tab');
      switchTab(target);
    });
  });

  // Dashboard buttons redirection
  document.getElementById('dashGoToPlanner').addEventListener('click', () => switchTab('ai-planner'));
  document.getElementById('dashGeneratePlanBtn').addEventListener('click', () => switchTab('ai-planner'));
  document.getElementById('dashGoToAssign').addEventListener('click', () => switchTab('assignments'));
  document.getElementById('dashGoToExams').addEventListener('click', () => switchTab('exams'));

  // Reset Application Data
  document.getElementById('resetDataBtn').addEventListener('click', () => {
    if (confirm('학습 스케줄, 과제, 시험 및 모든 대화 기록이 초기화됩니다. 계속하시겠습니까?')) {
      localStorage.clear();
      state.assignments = [];
      state.exams = [];
      state.schedules = [];
      state.studyPlan = null;
      state.completedPlanTasks = {};
      state.chatHistory = [
        { sender: 'coach', text: "안녕하세요! StudyMate 학업 코치입니다. 현재 시험 일정이나 과제 공부 시간 배분으로 고민이 있으신가요?\n상황을 입력해 주시면 전용 전략을 수립해 드리겠습니다." }
      ];
      saveStateToLocalStorage();
      initApp();
      switchTab('dashboard');
    }
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;

  // Toggle active button style
  document.querySelectorAll('.nav-link, .mobile-nav-link').forEach(btn => {
    if (btn.getAttribute('data-tab') === tabId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Toggle visible tab contents
  document.querySelectorAll('.tab-content').forEach(content => {
    if (content.id === `tab-${tabId}`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });

  // Update header text based on selected tab
  const titles = {
    'dashboard': '대시보드',
    'schedules': '일정 관리',
    'assignments': '과제 관리',
    'exams': '시험 관리',
    'ai-planner': 'AI 공부 계획',
    'calendar': '캘린더',
    'statistics': '학습 통계',
    'ai-coach': 'AI 학습 코치'
  };
  document.getElementById('pageTitle').textContent = titles[tabId] || 'StudyMate';

  // Run customized renders
  if (tabId === 'dashboard') renderDashboard();
  else if (tabId === 'schedules') renderSchedulesList();
  else if (tabId === 'assignments') renderAssignmentsList();
  else if (tabId === 'exams') renderExamsList();
  else if (tabId === 'calendar') renderCalendar();
  else if (tabId === 'statistics') renderStats();
  else if (tabId === 'ai-planner') renderPlannerUI();
  else if (tabId === 'ai-coach') renderCoachUI();
}

function updateHeaderDate() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const today = new Date();
  document.getElementById('currentDateStr').textContent = today.toLocaleDateString('ko-KR', options);
}

function updateCountdowns() {
  if (state.activeTab === 'dashboard') renderDashboard();
  if (state.activeTab === 'assignments') renderAssignmentsList();
  if (state.activeTab === 'exams') renderExamsList();
  if (state.activeTab === 'schedules') renderSchedulesList();
}

// -------------------------------------------------------------
// D-Day Badge Calculator Heuristic
// -------------------------------------------------------------
function getDdayInfo(targetDateStr) {
  if (!targetDateStr) return { text: '-', class: 'd-day-normal', isUrgent: false, isOverdue: false };

  const now = new Date();
  // Clear time components for pure date comparison
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  const targetDateObj = new Date(targetDateStr);
  const targetDay = new Date(targetDateObj.getFullYear(), targetDateObj.getMonth(), targetDateObj.getDate());
  
  const diffTime = targetDay - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { text: `D+${Math.abs(diffDays)} (지남)`, class: 'd-day-overdue', isUrgent: false, isOverdue: true };
  } else if (diffDays === 0) {
    return { text: 'D-Day (오늘)', class: 'd-day-today', isUrgent: true, isOverdue: false };
  } else if (diffDays === 1) {
    return { text: 'D-1', class: 'd-day-1', isUrgent: true, isOverdue: false };
  } else if (diffDays <= 3) {
    return { text: `D-${diffDays}`, class: 'd-day-3', isUrgent: true, isOverdue: false };
  } else if (diffDays <= 7) {
    return { text: `D-${diffDays}`, class: 'd-day-7', isUrgent: false, isOverdue: false };
  } else {
    return { text: `D-${diffDays}`, class: 'd-day-normal', isUrgent: false, isOverdue: false };
  }
}

function formatDateTimeText(dateTimeStr) {
  if (!dateTimeStr) return '';
  const d = new Date(dateTimeStr);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  return `${month}월 ${day}일 ${hour}:${minute}`;
}

// -------------------------------------------------------------
// Form Submissions
// -------------------------------------------------------------
function setupFormSubmissions() {
  // 1. Add Schedule
  document.getElementById('addScheduleForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('schedTitle').value.trim();
    const type = document.getElementById('schedType').value;
    const start = document.getElementById('schedStart').value;
    const end = document.getElementById('schedEnd').value;
    const priority = parseInt(document.getElementById('schedPriority').value);
    const estimatedHours = parseInt(document.getElementById('schedEstimatedHours').value);

    // Validate dates
    if (new Date(start) >= new Date(end)) {
      alert('시작 시간은 종료 시간보다 빨라야 합니다.');
      return;
    }

    const item = { id: 'sched-' + Date.now(), title, type, start, end, priority, estimatedHours };
    state.schedules.push(item);
    
    // Clear study plan since data mutated
    state.studyPlan = null;
    saveStateToLocalStorage();
    document.getElementById('addScheduleForm').reset();
    updateAppUI();
    alert('학업 일정이 등록되었습니다.');
  });

  // 2. Add Assignment
  document.getElementById('addAssignmentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const subject = document.getElementById('assignSubject').value.trim();
    const title = document.getElementById('assignTitle').value.trim();
    const deadline = document.getElementById('assignDeadline').value;
    const priority = parseInt(document.getElementById('assignPriority').value);
    const estimatedHours = parseInt(document.getElementById('assignEstimatedHours').value);

    const item = { id: 'assign-' + Date.now(), subject, title, deadline, priority, estimatedHours, completed: false };
    state.assignments.push(item);

    state.studyPlan = null;
    saveStateToLocalStorage();
    document.getElementById('addAssignmentForm').reset();
    updateAppUI();
    alert('과제가 등록되었습니다.');
  });

  // 3. Add Exam
  document.getElementById('addExamForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const subject = document.getElementById('examSubject').value.trim();
    const date = document.getElementById('examDate').value;
    const range = document.getElementById('examRange').value.trim();
    const priority = parseInt(document.getElementById('examPriority').value);
    const estimatedHours = parseInt(document.getElementById('examEstimatedHours').value);

    const item = { id: 'exam-' + Date.now(), subject, date, range, priority, estimatedHours };
    state.exams.push(item);

    state.studyPlan = null;
    saveStateToLocalStorage();
    document.getElementById('addExamForm').reset();
    updateAppUI();
    alert('시험 일정이 등록되었습니다.');
  });
}

// -------------------------------------------------------------
// CRUD Rendering
// -------------------------------------------------------------
function updateAppUI() {
  // Update badges
  const pendingAssign = state.assignments.filter(a => !a.completed).length;
  const pendingExams = state.exams.length;
  document.getElementById('pendingAssignCount').textContent = pendingAssign;
  document.getElementById('pendingExamCount').textContent = pendingExams;

  // Re-render based on active tab
  renderDashboard();
  renderSchedulesList();
  renderAssignmentsList();
  renderExamsList();
  renderCalendar();
  renderStats();
  renderPlannerUI();
  renderCoachUI();
}

// Render: Schedules List
function renderSchedulesList() {
  const grid = document.getElementById('scheduleGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (state.schedules.length === 0) {
    grid.innerHTML = '<p class="empty-state" style="grid-column: 1/-1;">등록된 학업 일정이 없습니다.</p>';
    return;
  }

  // Sort by start date
  const sorted = [...state.schedules].sort((a, b) => new Date(a.start) - new Date(b.start));

  const typesMap = { class: '수업/강의', study: '스터디/자습', project: '조별 과제', extracurricular: '기타 활동' };

  sorted.forEach(s => {
    const card = document.createElement('div');
    card.className = `task-card priority-${s.priority}`;
    card.innerHTML = `
      <div class="task-card-header">
        <span class="task-subject" style="color: var(--color-info);">${typesMap[s.type] || s.type}</span>
        <span class="task-priority-badge badge-p${s.priority}">중요도 ${s.priority}</span>
      </div>
      <h3 class="task-title">${s.title}</h3>
      <div class="task-meta">
        <div class="task-meta-item">📅 시작: ${formatDateTimeText(s.start)}</div>
        <div class="task-meta-item">⏳ 종료: ${formatDateTimeText(s.end)}</div>
        <div class="task-meta-item">⏱️ 소요시간: ${s.estimatedHours}시간</div>
      </div>
      <div class="task-actions">
        <button class="btn btn-secondary btn-sm" onclick="openEditItem('schedules', '${s.id}')">수정</button>
        <button class="btn btn-text btn-sm text-danger" onclick="deleteItem('schedules', '${s.id}')">삭제</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Render: Assignments List
function renderAssignmentsList() {
  const grid = document.getElementById('assignmentGrid');
  if (!grid) return;
  grid.innerHTML = '';

  // Get active filter
  let filterVal = 'all';
  const activeChip = document.querySelector('#tab-assignments .filter-chip.active');
  if (activeChip) filterVal = activeChip.getAttribute('data-filter');

  let filtered = [...state.assignments];
  if (filterVal === 'pending') filtered = filtered.filter(a => !a.completed);
  else if (filterVal === 'completed') filtered = filtered.filter(a => a.completed);

  // Sort: Soonest deadline
  filtered.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="empty-state" style="grid-column: 1/-1;">해당하는 과제가 없습니다.</p>';
    return;
  }

  filtered.forEach(a => {
    const dday = getDdayInfo(a.deadline);
    const card = document.createElement('div');
    card.className = `task-card priority-${a.priority} ${a.completed ? 'completed' : ''}`;
    card.innerHTML = `
      <div class="task-card-header">
        <span class="task-subject">${a.subject}</span>
        <span class="task-priority-badge badge-p${a.priority}">중요도 ${a.priority}</span>
      </div>
      <h3 class="task-title">${a.title}</h3>
      <div class="task-meta">
        <div class="task-meta-item">📅 마감기한: ${formatDateTimeText(a.deadline)}</div>
        <div class="task-meta-item">⏱️ 공부필요: ${a.estimatedHours}시간</div>
        <div style="margin-top: 4px;">
          <span class="d-day-badge ${dday.class}">${dday.text}</span>
        </div>
      </div>
      <div class="task-actions">
        <label class="checkbox-btn">
          <input type="checkbox" ${a.completed ? 'checked' : ''} onchange="toggleAssignment('${a.id}')">
          <span class="checkbox-indicator"></span>
          <span class="checkbox-label">${a.completed ? '완료됨' : '미완료'}</span>
        </label>
        <div>
          <button class="btn btn-text btn-sm" style="color: var(--color-primary-dark);" onclick="openEditItem('assignments', '${a.id}')">수정</button>
          <button class="btn btn-text btn-sm text-danger" onclick="deleteItem('assignments', '${a.id}')">삭제</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Render: Exams List
function renderExamsList() {
  const grid = document.getElementById('examGrid');
  if (!grid) return;
  grid.innerHTML = '';

  if (state.exams.length === 0) {
    grid.innerHTML = '<p class="empty-state" style="grid-column: 1/-1;">등록된 시험 일정이 없습니다.</p>';
    return;
  }

  // Sort: Soonest exam
  const sorted = [...state.exams].sort((a, b) => new Date(a.date) - new Date(b.date));

  sorted.forEach(e => {
    const dday = getDdayInfo(e.date);
    const card = document.createElement('div');
    card.className = 'task-card'; // border-top yellow (exam default styling)
    card.style.borderTopColor = 'var(--color-warning)';
    card.innerHTML = `
      <div class="task-card-header">
        <span class="task-subject" style="color: var(--color-warning);">${e.subject}</span>
        <span class="task-priority-badge badge-p${e.priority}">중요도 ${e.priority}</span>
      </div>
      <h3 class="task-title">${formatDateTimeText(e.date)} 시험</h3>
      <div class="task-meta">
        <div class="task-meta-item" style="background-color: var(--bg-primary); padding: 8px; border-radius: 4px; margin-bottom: 6px;">
          <strong>시험범위:</strong> ${e.range}
        </div>
        <div class="task-meta-item">⏱️ 예상대비: ${e.estimatedHours}시간</div>
        <div style="margin-top: 4px;">
          <span class="d-day-badge ${dday.class}">${dday.text}</span>
        </div>
      </div>
      <div class="task-actions" style="margin-top: auto;">
        <button class="btn btn-secondary btn-sm" onclick="openEditItem('exams', '${e.id}')">수정</button>
        <button class="btn btn-text btn-sm text-danger" onclick="deleteItem('exams', '${e.id}')">삭제</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Setup static assignment filters
document.getElementById('assignFilterAll').addEventListener('click', () => toggleAssignFilter('all'));
document.getElementById('assignFilterPending').addEventListener('click', () => toggleAssignFilter('pending'));
document.getElementById('assignFilterCompleted').addEventListener('click', () => toggleAssignFilter('completed'));

function toggleAssignFilter(filter) {
  document.querySelectorAll('#tab-assignments .filter-chip').forEach(c => c.classList.remove('active'));
  document.getElementById(`assignFilter${filter.charAt(0).toUpperCase() + filter.slice(1)}`).classList.add('active');
  renderAssignmentsList();
}

// Global actions triggers
window.toggleAssignment = function(id) {
  const idx = state.assignments.findIndex(a => a.id === id);
  if (idx !== -1) {
    state.assignments[idx].completed = !state.assignments[idx].completed;
    state.studyPlan = null; // reset plan
    saveStateToLocalStorage();
    updateAppUI();
  }
};

window.deleteItem = function(type, id) {
  if (confirm('이 항목을 정말 삭제하시겠습니까?')) {
    if (type === 'schedules') state.schedules = state.schedules.filter(s => s.id !== id);
    else if (type === 'assignments') state.assignments = state.assignments.filter(a => a.id !== id);
    else if (type === 'exams') state.exams = state.exams.filter(e => e.id !== id);

    state.studyPlan = null; // reset plan
    saveStateToLocalStorage();
    updateAppUI();
  }
};

// -------------------------------------------------------------
// Rendering Dashboard Tab
// -------------------------------------------------------------
function renderDashboard() {
  // 1. Calculations
  const completedCount = state.assignments.filter(a => a.completed).length;
  const totalTasks = state.assignments.length;
  document.getElementById('dashCompletedTasks').textContent = `${completedCount}/${totalTasks}`;

  const now = new Date();
  const threeDaysLater = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000));
  
  // Urgent counts
  let urgentCount = 0;
  state.assignments.forEach(a => {
    if (!a.completed && new Date(a.deadline) <= threeDaysLater) urgentCount++;
  });
  state.exams.forEach(e => {
    if (new Date(e.date) <= threeDaysLater) urgentCount++;
  });
  document.getElementById('dashUrgentDdays').textContent = urgentCount;

  // Plan Adherence Rate
  const todayKey = getDayDateKey(new Date());
  let adherence = 0;
  if (state.studyPlan && state.studyPlan.schedule) {
    const todayTasks = state.studyPlan.schedule[todayKey]?.tasks || [];
    if (todayTasks.length > 0) {
      const completedToday = todayTasks.filter(t => state.completedPlanTasks[`${todayKey}:${t.id}`]).length;
      adherence = Math.round((completedToday / todayTasks.length) * 100);
    }
  }
  document.getElementById('dashAdherenceRate').textContent = `${adherence}%`;

  // Overall progress = 50% assignment completion + 50% plan execution (simulated progress metric)
  const assignPct = totalTasks > 0 ? (completedCount / totalTasks) : 0;
  // Calculate average execution over past days
  let planPct = 0;
  if (state.studyPlan && state.studyPlan.schedule) {
    let plannedTotal = 0;
    let completedTotal = 0;
    Object.keys(state.studyPlan.schedule).forEach(dayKey => {
      const dayTasks = state.studyPlan.schedule[dayKey].tasks || [];
      plannedTotal += dayTasks.length;
      dayTasks.forEach(t => {
        if (state.completedPlanTasks[`${dayKey}:${t.id}`]) completedTotal++;
      });
    });
    planPct = plannedTotal > 0 ? (completedTotal / plannedTotal) : 0;
  }
  const overallPct = Math.round((0.5 * assignPct + 0.5 * planPct) * 100);
  document.getElementById('dashTotalProgress').textContent = `${overallPct}%`;

  // 2. Today's AI recommended schedule display
  const cta = document.getElementById('dashboardPlanCta');
  const list = document.getElementById('dashboardScheduleList');

  if (state.studyPlan && state.studyPlan.schedule) {
    cta.classList.add('hidden');
    list.classList.remove('hidden');
    
    const todaysPlan = state.studyPlan.schedule[todayKey];
    list.innerHTML = '';
    
    if (todaysPlan && todaysPlan.tasks && todaysPlan.tasks.length > 0) {
      list.innerHTML = `<h4 class="mb-2">📚 오늘 학습 세션:</h4>`;
      todaysPlan.tasks.forEach(task => {
        const uniqueKey = `${todayKey}:${task.id}`;
        const isDone = state.completedPlanTasks[uniqueKey] || false;
        
        const isExam = task.type === 'exam';
        let cardClass = isExam ? 'schedule-item exam-study' : 'schedule-item';
        
        list.innerHTML += `
          <div class="${cardClass}" style="${isDone ? 'opacity: 0.6; border-left-color: var(--color-success);' : ''}">
            <label class="checkbox-btn" style="margin-right: 12px;">
              <input type="checkbox" ${isDone ? 'checked' : ''} onchange="togglePlanTaskCompletion('${todayKey}', '${task.id}')">
              <span class="checkbox-indicator"></span>
            </label>
            <span class="sched-time-tag">${isExam ? '시험대비' : '과제공부'}</span>
            <div class="sched-details">
              <div class="sched-subject" style="${isDone ? 'text-decoration: line-through;' : ''}">${task.subject}</div>
              <div class="sched-title" style="font-weight: 700; ${isDone ? 'text-decoration: line-through;' : ''}">${task.title}</div>
            </div>
            <div class="sched-hours">${task.hours}시간</div>
          </div>
        `;
      });
    } else {
      list.innerHTML = `
        <div class="plan-generator-cta" style="padding: 16px 0;">
          <div class="planner-mascot">🎉</div>
          <h4>오늘은 공식 학습 일정이 없는 날입니다!</h4>
          <p>자율 충전이나 개인 독서 등 여가 시간을 즐겨보세요.</p>
        </div>
      `;
    }
  } else {
    cta.classList.remove('hidden');
    list.classList.add('hidden');
  }

  // 3. Mini lists (Assignments & Exams 요약)
  const miniAssign = document.getElementById('dashAssignmentList');
  miniAssign.innerHTML = '';
  const pendingSorted = state.assignments.filter(a => !a.completed).sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  
  if (pendingSorted.length > 0) {
    pendingSorted.slice(0, 3).forEach(a => {
      const dday = getDdayInfo(a.deadline);
      miniAssign.innerHTML += `
        <div class="mini-item">
          <div class="mini-details">
            <span class="mini-subject">${a.subject}</span>
            <span class="mini-title">${a.title}</span>
            <span class="mini-date">기한: ${formatDateTimeText(a.deadline)}</span>
          </div>
          <span class="d-day-badge ${dday.class}">${dday.text}</span>
        </div>
      `;
    });
  } else {
    miniAssign.innerHTML = '<p class="empty-state">남아있는 과제가 없습니다.</p>';
  }

  const miniExams = document.getElementById('dashExamList');
  miniExams.innerHTML = '';
  const examsSorted = [...state.exams].sort((a, b) => new Date(a.date) - new Date(b.date));

  if (examsSorted.length > 0) {
    examsSorted.slice(0, 3).forEach(e => {
      const dday = getDdayInfo(e.date);
      miniExams.innerHTML += `
        <div class="mini-item">
          <div class="mini-details">
            <span class="mini-subject" style="color: var(--color-warning);">${e.subject}</span>
            <span class="mini-title">${formatDateTimeText(e.date)}</span>
          </div>
          <span class="d-day-badge ${dday.class}">${dday.text}</span>
        </div>
      `;
    });
  } else {
    miniExams.innerHTML = '<p class="empty-state">등록된 시험이 없습니다.</p>';
  }
}

window.togglePlanTaskCompletion = function(dayKey, taskId) {
  const uniqueKey = `${dayKey}:${taskId}`;
  state.completedPlanTasks[uniqueKey] = !state.completedPlanTasks[uniqueKey];
  saveStateToLocalStorage();
  updateAppUI();
};

// -------------------------------------------------------------
// Calendar Controller
// -------------------------------------------------------------
function setupCalendarControls() {
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    state.calendarDate.setMonth(state.calendarDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    state.calendarDate.setMonth(state.calendarDate.getMonth() + 1);
    renderCalendar();
  });
}

function renderCalendar() {
  const grid = document.getElementById('calendarDaysGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const focusDate = state.calendarDate;
  const year = focusDate.getFullYear();
  const month = focusDate.getMonth();

  document.getElementById('calendarMonthYearText').textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  // Previous month padding days
  for (let i = firstDay - 1; i >= 0; i--) {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell inactive';
    cell.innerHTML = `<span class="cell-number">${prevMonthTotalDays - i}</span>`;
    grid.appendChild(cell);
  }

  const now = new Date();

  // Current month active days
  for (let day = 1; day <= totalDays; day++) {
    const cellDate = new Date(year, month, day);
    const dateKey = getDayDateKey(cellDate);

    // Filter items matching day
    const dayScheds = state.schedules.filter(s => {
      const sDate = new Date(s.start);
      return sDate.getFullYear() === year && sDate.getMonth() === month && sDate.getDate() === day;
    });

    const dayAssigns = state.assignments.filter(a => {
      const aDate = new Date(a.deadline);
      return aDate.getFullYear() === year && aDate.getMonth() === month && aDate.getDate() === day;
    });

    const dayExams = state.exams.filter(e => {
      const eDate = new Date(e.date);
      return eDate.getFullYear() === year && eDate.getMonth() === month && eDate.getDate() === day;
    });

    const isToday = now.getDate() === day && now.getMonth() === month && now.getFullYear() === year;
    const isSelected = state.selectedCalendarDate && 
                      state.selectedCalendarDate.getDate() === day && 
                      state.selectedCalendarDate.getMonth() === month && 
                      state.selectedCalendarDate.getFullYear() === year;

    let cellClass = 'calendar-cell';
    if (isToday) cellClass += ' today';
    if (isSelected) cellClass += ' selected';

    // Dot indicators
    let dots = '';
    if (dayScheds.length > 0) dots += '<span class="dot-indicator dot-sched"></span>';
    if (dayAssigns.length > 0) dots += '<span class="dot-indicator dot-assignment"></span>';
    if (dayExams.length > 0) dots += '<span class="dot-indicator dot-exam"></span>';

    const cell = document.createElement('div');
    cell.className = cellClass;
    cell.innerHTML = `
      <span class="cell-number">${day}</span>
      <div class="cell-indicators">${dots}</div>
    `;

    cell.addEventListener('click', () => {
      state.selectedCalendarDate = cellDate;
      renderCalendar(); // refresh selection styling
      renderCalendarInspector(cellDate, dayScheds, dayAssigns, dayExams);
    });

    grid.appendChild(cell);
  }

  // Next month padding days
  const currentCellsCount = firstDay + totalDays;
  const nextMonthPadding = (7 - (currentCellsCount % 7)) % 7;
  for (let day = 1; day <= nextMonthPadding; day++) {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell inactive';
    cell.innerHTML = `<span class="cell-number">${day}</span>`;
    grid.appendChild(cell);
  }

  // Force sidebar inspector refresh
  if (state.selectedCalendarDate) {
    const sDate = state.selectedCalendarDate;
    const dayScheds = state.schedules.filter(s => {
      const sDateObj = new Date(s.start);
      return sDateObj.getFullYear() === sDate.getFullYear() && sDateObj.getMonth() === sDate.getMonth() && sDateObj.getDate() === sDate.getDate();
    });
    const dayAssigns = state.assignments.filter(a => {
      const aDate = new Date(a.deadline);
      return aDate.getFullYear() === sDate.getFullYear() && aDate.getMonth() === sDate.getMonth() && aDate.getDate() === sDate.getDate();
    });
    const dayExams = state.exams.filter(e => {
      const eDate = new Date(e.date);
      return eDate.getFullYear() === sDate.getFullYear() && eDate.getMonth() === sDate.getMonth() && eDate.getDate() === sDate.getDate();
    });
    renderCalendarInspector(sDate, dayScheds, dayAssigns, dayExams);
  }
}

function renderCalendarInspector(date, scheds, assigns, exams) {
  const title = document.getElementById('selectedDateTitle');
  const list = document.getElementById('selectedDayEventsList');
  if (!title || !list) return;

  const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
  title.textContent = date.toLocaleDateString('ko-KR', options);

  list.innerHTML = '';

  if (scheds.length === 0 && assigns.length === 0 && exams.length === 0) {
    list.innerHTML = '<p class="empty-state">해당 일자에 등록된 공식 일정, 과제, 시험이 없습니다.</p>';
    return;
  }

  // Render Schedules
  if (scheds.length > 0) {
    list.innerHTML += '<h4>학업 일정:</h4>';
    scheds.forEach(s => {
      list.innerHTML += `
        <div class="cal-inspector-item sched-type">
          <span class="inspector-type">일정유형: ${s.type === 'class' ? '강의' : '활동'}</span>
          <div class="inspector-title">${s.title}</div>
          <span class="inspector-type" style="color: var(--color-info);">${formatDateTimeText(s.start)} ~ ${formatDateTimeText(s.end)}</span>
        </div>
      `;
    });
  }

  // Render Assignments
  if (assigns.length > 0) {
    list.innerHTML += '<h4 class="mt-3">과제 제출 마감:</h4>';
    assigns.forEach(a => {
      list.innerHTML += `
        <div class="cal-inspector-item" style="${a.completed ? 'opacity: 0.6;' : ''}">
          <span class="inspector-type">과목: ${a.subject}</span>
          <div class="inspector-title" style="${a.completed ? 'text-decoration: line-through;' : ''}">${a.title}</div>
          <span class="inspector-type" style="color: var(--color-primary);">${a.completed ? '완료됨' : '미완료'}</span>
        </div>
      `;
    });
  }

  // Render Exams
  if (exams.length > 0) {
    list.innerHTML += '<h4 class="mt-3">예정 시험:</h4>';
    exams.forEach(e => {
      list.innerHTML += `
        <div class="cal-inspector-item exam-type">
          <span class="inspector-type" style="color: var(--color-warning);">과목: ${e.subject}</span>
          <div class="inspector-title">${formatDateTimeText(e.date)}</div>
          <span class="inspector-type">범위: ${e.range}</span>
        </div>
      `;
    });
  }
}

// -------------------------------------------------------------
// AI Study Plan Generator Logic
// -------------------------------------------------------------
function setupPlannerControls() {
  document.getElementById('generatePlanBtn').addEventListener('click', generatePlanWithTransition);
  document.getElementById('regeneratePlanBtn').addEventListener('click', generatePlanWithTransition);
}

function renderPlannerUI() {
  const initPanel = document.getElementById('aiInitialPanel');
  const loadingPanel = document.getElementById('aiLoadingPanel');
  const resultsPanel = document.getElementById('aiResultsPanel');

  if (state.studyPlan && state.studyPlan.schedule) {
    initPanel.classList.add('hidden');
    loadingPanel.classList.add('hidden');
    resultsPanel.classList.remove('hidden');
    renderPlannerResults();
  } else {
    initPanel.classList.remove('hidden');
    loadingPanel.classList.add('hidden');
    resultsPanel.classList.add('hidden');
  }
}

function generatePlanWithTransition() {
  const totalItems = state.assignments.filter(a => !a.completed).length + state.exams.length;
  if (totalItems === 0) {
    alert('등록된 미완료 과제나 시험 일정이 없습니다. 일정을 먼저 등록하고 실행해 주세요.');
    return;
  }

  const initPanel = document.getElementById('aiInitialPanel');
  const loadingPanel = document.getElementById('aiLoadingPanel');
  const resultsPanel = document.getElementById('aiResultsPanel');
  const statusText = document.getElementById('aiLoadingStatus');

  initPanel.classList.add('hidden');
  resultsPanel.classList.add('hidden');
  loadingPanel.classList.remove('hidden');

  const steps = [
    '과제 제출 기한 스캐닝 중...',
    '시험 과목 대비 소요 시간 계산 중...',
    '개인 고정 학업 일정 분석 중...',
    '7일간의 최적 학습 가용 시간 배분 중...',
    'AI 피드백 및 공부 우선순위 리스트 조율 중...'
  ];

  let stepIdx = 0;
  const timer = setInterval(() => {
    if (stepIdx < steps.length) {
      statusText.textContent = steps[stepIdx];
      stepIdx++;
    }
  }, 400);

  setTimeout(() => {
    clearInterval(timer);
    executeStudyPlanGenerationHeuristic();
    renderPlannerUI();
    renderDashboard();
  }, 2200);
}

function executeStudyPlanGenerationHeuristic() {
  const maxStudySelect = document.getElementById('maxStudyHours');
  const maxDailyLimit = parseInt(maxStudySelect ? maxStudySelect.value : 4);

  const pendingAssign = state.assignments.filter(a => !a.completed);
  const activeExams = state.exams;
  const now = new Date();

  // 1. Calculate Priority Rank Sequence
  const priorityList = [];

  // Assignments
  pendingAssign.forEach(a => {
    const dl = new Date(a.deadline);
    const diffDays = (dl - now) / (1000 * 60 * 60 * 24);
    if (diffDays >= 0) {
      // Score heuristic: (Importance * 3) / (DaysRemaining + 0.1)
      const score = (a.priority * 3.0) / (diffDays + 0.1);
      priorityList.push({
        id: a.id,
        type: 'assignment',
        subject: a.subject,
        title: a.title,
        deadline: dl,
        priority: a.priority,
        estimatedHours: a.estimatedHours,
        score: score,
        daysRemaining: diffDays
      });
    }
  });

  // Exams
  activeExams.forEach(e => {
    const exDate = new Date(e.date);
    const diffDays = (exDate - now) / (1000 * 60 * 60 * 24);
    if (diffDays >= 0) {
      // Exams carry a higher critical base multiplier
      const score = (e.priority * 4.5) / (diffDays + 0.2);
      priorityList.push({
        id: e.id,
        type: 'exam',
        subject: e.subject,
        title: `${e.subject} 시험 준비`,
        deadline: exDate,
        priority: e.priority,
        estimatedHours: e.estimatedHours,
        score: score,
        daysRemaining: diffDays
      });
    }
  });

  // Sort sequence: descending score
  priorityList.sort((a, b) => b.score - a.score);

  // 2. Generate 7-Day Day-by-Day Grid
  const schedule = {};
  const dayObjects = [];

  for (let i = 0; i < 7; i++) {
    const targetDate = new Date();
    targetDate.setDate(now.getDate() + i);
    const key = getDayDateKey(targetDate);
    
    // Calculate how many hours are already taken up by lectures/schedules on this day
    const dayScheds = state.schedules.filter(s => {
      const sStart = new Date(s.start);
      return sStart.getFullYear() === targetDate.getFullYear() && 
             sStart.getMonth() === targetDate.getMonth() && 
             sStart.getDate() === targetDate.getDate();
    });
    const schedHours = dayScheds.reduce((sum, s) => sum + s.estimatedHours, 0);

    schedule[key] = {
      date: targetDate,
      label: i === 0 ? "오늘" : (i === 1 ? "내일" : targetDate.toLocaleDateString('ko-KR', { weekday: 'long' })),
      formattedDate: `${targetDate.getMonth() + 1}월 ${targetDate.getDate()}일`,
      tasks: [],
      bookedHours: schedHours
    };
    dayObjects.push({ key, date: targetDate, bookedHours: schedHours });
  }

  // Study hours budget management per day
  const dailyStudyLoads = {};
  dayObjects.forEach(d => dailyStudyLoads[d.key] = 0);

  // Spreading the hours
  priorityList.forEach(item => {
    let remainingTargetHours = item.estimatedHours;
    
    // Find valid study days before deadline
    const validDays = dayObjects.filter(d => d.date < item.deadline);
    if (validDays.length === 0) return; // overdue or no days left

    // Distribute hours starting from closest days backwards or balanced?
    // Balanced distribution with priority on lower load days:
    validDays.sort((a, b) => (dailyStudyLoads[a.key] + a.bookedHours) - (dailyStudyLoads[b.key] + b.bookedHours));

    let attempts = 0;
    while (remainingTargetHours > 0 && attempts < 3) {
      attempts++;
      for (let day of validDays) {
        if (remainingTargetHours <= 0) break;

        const currentStudyLoad = dailyStudyLoads[day.key];
        const currentBooked = day.bookedHours;
        const totalLoad = currentStudyLoad + currentBooked;
        
        // Check if there is still room on this day up to maxDailyLimit
        const maxCapacityLeft = maxDailyLimit - currentStudyLoad;
        
        if (maxCapacityLeft > 0) {
          // Allocate up to 2 hours study session at a time
          const sessionHours = Math.min(remainingTargetHours, maxCapacityLeft, 2);
          
          if (sessionHours > 0) {
            const existing = schedule[day.key].tasks.find(t => t.id === item.id);
            if (existing) {
              existing.hours += sessionHours;
            } else {
              schedule[day.key].tasks.push({
                id: item.id,
                type: item.type,
                subject: item.subject,
                title: item.title,
                hours: sessionHours
              });
            }
            dailyStudyLoads[day.key] += sessionHours;
            remainingTargetHours -= sessionHours;
          }
        }
      }
    }
  });

  // 3. Formulating Diagnostic Insight Recommendation
  let diagnostic = "✅ 모든 학습 스케줄 조율 결과가 안전합니다. 하루 적정 공부 시간 범위 내에서 시간표가 분산되었습니다.";
  const maxDayKey = Object.keys(dailyStudyLoads).reduce((a, b) => dailyStudyLoads[a] > dailyStudyLoads[b] ? a : b, dayObjects[0].key);
  const maxHours = dailyStudyLoads[maxDayKey];

  if (maxHours >= maxDailyLimit) {
    diagnostic = `🚨 <strong>경고:</strong> <strong>${schedule[maxDayKey].label} (${schedule[maxDayKey].formattedDate})</strong>에 공부 예정 시간이 ${maxHours}시간 몰려있습니다. 과제 마감기한 준수를 위해 과제를 미리 작성하거나 시험 공부 분량을 조율하는 것을 권장합니다.`;
  } else {
    const totalWeeklyStudy = Object.values(dailyStudyLoads).reduce((sum, h) => sum + h, 0);
    if (totalWeeklyStudy > 12) {
      diagnostic = `📚 이번 주는 학업 로드가 높은 편입니다 (총 ${totalWeeklyStudy}시간 공부 예정). 중요도가 높은 **${priorityList[0]?.subject || '전공'}** 과목을 최우선 순위로 설정하여 차례대로 공략해 보세요.`;
    }
  }

  // Save generated schedule
  state.studyPlan = {
    generatedAt: now.toISOString(),
    diagnostic: diagnostic,
    schedule: schedule,
    prioritySequence: priorityList.map(a => ({
      subject: a.subject,
      title: a.title,
      type: a.type,
      ddayText: getDdayInfo(a.deadline || a.date).text,
      priority: a.priority
    }))
  };

  saveStateToLocalStorage();
}

function renderPlannerResults() {
  const sequenceList = document.getElementById('aiPrioritySequenceList');
  const accordion = document.getElementById('aiDaysContainer');
  const diagnostic = document.getElementById('aiDiagnosticText');

  if (!state.studyPlan || !sequenceList || !accordion) return;

  diagnostic.innerHTML = state.studyPlan.diagnostic;
  
  // Render sequence list
  sequenceList.innerHTML = '';
  state.studyPlan.prioritySequence.forEach(item => {
    const typeLabel = item.type === 'exam' ? '시험대비' : '과제';
    sequenceList.innerHTML += `
      <li>
        [${item.subject}] ${item.title} 
        <span>${typeLabel}</span>
        <span style="color: var(--color-danger); font-weight: 700;">${item.ddayText}</span>
        <span style="background-color: var(--color-primary-light); color: var(--color-primary);">중요도 ${item.priority}</span>
      </li>
    `;
  });

  // Render 7 days program
  accordion.innerHTML = '';
  const schedule = state.studyPlan.schedule;

  Object.keys(schedule).forEach(dayKey => {
    const day = schedule[dayKey];
    const totalStudy = day.tasks.reduce((sum, t) => sum + t.hours, 0);
    const dayPanel = document.createElement('div');
    dayPanel.className = 'day-panel';

    let listMarkup = '';
    if (day.tasks.length > 0) {
      day.tasks.forEach(t => {
        const isExam = t.type === 'exam';
        const uniqueKey = `${dayKey}:${t.id}`;
        const isDone = state.completedPlanTasks[uniqueKey] || false;
        
        listMarkup += `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px dashed var(--color-border); ${isDone ? 'opacity: 0.6;' : ''}">
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" ${isDone ? 'checked' : ''} onchange="togglePlanTaskCompletion('${dayKey}', '${t.id}')">
              <span style="font-weight: 700; font-size: 0.75rem; color: ${isExam ? 'var(--color-warning)' : 'var(--color-primary)'};">[${t.subject}]</span>
              <span style="${isDone ? 'text-decoration: line-through;' : ''}">${t.title}</span>
            </div>
            <strong>${t.hours}시간</strong>
          </div>
        `;
      });
    } else {
      listMarkup = '<p style="color: var(--color-text-muted); font-size: 0.8rem; font-style: italic;">공부 계획 일정이 없습니다. 휴식을 취하세요!</p>';
    }

    dayPanel.innerHTML = `
      <div class="day-panel-header" onclick="toggleAccordionPanel(this)">
        <div class="day-title-wrap">
          <span class="day-name">${day.label}</span>
          <span class="day-date">${day.formattedDate}</span>
          ${day.bookedHours > 0 ? `<span style="background-color: var(--color-info-light); color: var(--color-info); font-size: 0.7rem; font-weight: 700; padding: 2px 6px; border-radius: 4px;">고정일정 ${day.bookedHours}시간</span>` : ''}
        </div>
        <span class="day-hours-badge">${totalStudy}시간 공부</span>
      </div>
      <div class="day-panel-body" style="display: flex; flex-direction: column;">
        ${listMarkup}
      </div>
    `;
    accordion.appendChild(dayPanel);
  });
}

window.toggleAccordionPanel = function(header) {
  const body = header.nextElementSibling;
  if (body.style.display === 'none' || body.style.display === '') {
    body.style.display = 'flex';
  } else {
    body.style.display = 'none';
  }
};

// -------------------------------------------------------------
// AI Study Coach Controller
// -------------------------------------------------------------
function setupCoachControls() {
  document.getElementById('chatSendBtn').addEventListener('click', handleCoachSendMessage);
  document.getElementById('chatInputText').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleCoachSendMessage();
  });
  document.getElementById('clearChatBtn').addEventListener('click', () => {
    state.chatHistory = [
      { sender: 'coach', text: "안녕하세요! StudyMate 학업 코치입니다. 현재 시험 일정이나 과제 공부 시간 배분으로 고민이 있으신가요?\n상황을 입력해 주시면 전용 전략을 수립해 드리겠습니다." }
    ];
    saveStateToLocalStorage();
    renderCoachUI();
  });
}

function renderCoachUI() {
  const box = document.getElementById('chatMessagesBox');
  if (!box) return;
  box.innerHTML = '';

  state.chatHistory.forEach(msg => {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${msg.sender}`;
    bubble.innerHTML = msg.text;
    box.appendChild(bubble);
  });

  // Scroll to bottom
  box.scrollTop = box.scrollHeight;
}

function handleCoachSendMessage() {
  const input = document.getElementById('chatInputText');
  const text = input.value.trim();
  if (!text) return;

  // Add User Message
  state.chatHistory.push({ sender: 'user', text });
  input.value = '';
  renderCoachUI();

  // Create loading typing indicator bubble
  const box = document.getElementById('chatMessagesBox');
  const loadingBubble = document.createElement('div');
  loadingBubble.className = 'chat-bubble coach';
  loadingBubble.innerHTML = '<span class="typing-anim">🤖 코치가 생각 중입니다...</span>';
  box.appendChild(loadingBubble);
  box.scrollTop = box.scrollHeight;

  // Simulate AI Response parsing input details client-side
  setTimeout(() => {
    loadingBubble.remove();
    const coachResponseText = getCoachResponseHeuristic(text);
    state.chatHistory.push({ sender: 'coach', text: coachResponseText });
    saveStateToLocalStorage();
    renderCoachUI();
  }, 1000);
}

function getCoachResponseHeuristic(userInput) {
  // Simple NLP/Keyword matching
  const hasExam = userInput.includes('시험') || userInput.includes('중간고사') || userInput.includes('기말고사');
  const hasAssignment = userInput.includes('과제') || userInput.includes('에세이') || userInput.includes('레포트');
  const hasTimeLimit = userInput.includes('일주일') || userInput.includes('주') || userInput.includes('7일') || userInput.includes('5일') || userInput.includes('3일');
  const hasFocusIssue = userInput.includes('싫어') || userInput.includes('집중') || userInput.includes('하기 싫');
  const hasPomodoro = userInput.includes('뽀모도로') || userInput.includes('시간 배분');

  if (hasExam && hasAssignment && hasTimeLimit) {
    return `📝 <strong>AI 코치 분석 피드백:</strong>\n기한이 1주일 내외인 다수의 마일스톤(시험 & 과제)이 충돌 중이시군요. 다음과 같은 **시간배분 분산 학습 전략**을 추천합니다.

1. **우선순위 역배치 (Reverse Scheduling):**
   가장 준비가 오래 걸릴 시험 대비 공부 세션을 일주일 중 앞부분 3일에 먼저 배치하고(매일 2~3시간), 과제 작성은 2시간 단위로 쪼개어 뒤편으로 밀어야 마찰을 피할 수 있습니다.

2. **일일 소요 시간 할당안:**
   - 1~3일차: 시험 범위 핵심 노트 요약 (하루 2.5시간) + 과제 자료 수집 (1시간)
   - 4~5일차: 과제 초안 완성 집중 (하루 3시간)
   - 6일차: 시험 모의 연습장 풀이 (하루 3시간)
   - 7일차(전날): 최종 점검 및 마감 제출 (1.5시간)

현재 플래너 탭을 방문하여 'AI 공부 계획표'를 새로고침 하시면, 세부 시간표가 자동 갱신됩니다!`;
  }

  if (hasFocusIssue) {
    return `🔥 <strong>학습 마인드셋 & 집중력 코칭:</strong>\n공부가 너무 하기 싫거나 집중하기 힘들 때는 작업 기억(Working Memory) 과부하가 걸렸거나 시작 동기가 작기 때문입니다. 아래 집중 기술을 즉시 적용해 보세요.

1. **'딱 5분만' 쪼개기 기법:**
   노트북을 켜고 과목명 한 글자나 파일 하나만 열어보세요. 뇌는 시작을 인지하면 관성으로 행동을 유도합니다.

2. **작업량의 마이크로 모듈화:**
   '마케팅 전공 공부하기' 대신 '교과서 12페이지 한 장 정독하기'나 '1번 수식 정리하기'처럼 극히 작은 단편으로 목표를 쪼개어 해치우세요.

3. **물리적 환경 통제:**
   스마트폰을 시야에서 완전히 치우거나 전원을 차단하는 것만으로 집중 지수가 40% 증가합니다. 지금 바로 작은 작업 하나를 등록해 보세요!`;
  }

  if (hasPomodoro) {
    return `⏳ <strong>뽀모도로 학습 배분 제안:</strong>\n시험 및 고도 과제 공부를 위해 가장 효율적인 **인터벌 집중 시간표**입니다.

- **집중 주기 (1사이클 = 30분):**
  - 25분: 스마트폰, SNS 일체 차단 후 오직 하나의 과제물 풀이만 진행.
  - 5분: 눈을 감고 쉬거나 가벼운 스트레칭 (SNS 보기 금지, 뇌 휴식).
- **사이클 4회 반복 후:**
  - 25분~30분의 긴 보상 휴식 (가벼운 간식 섭취 등).

*자료구조 코딩 프로젝트 등 몰입이 긴 작업의 경우, 주기를 **50분 집중 / 10분 휴식**으로 늘려 잡는 것이 맥락 단절을 예방하기에 더 적합합니다.*`;
  }

  // Standard contextual response using state calculations
  const pendingCount = state.assignments.filter(a => !a.completed).length;
  const examsCount = state.exams.length;
  const urgentCount = state.assignments.filter(a => {
    if (a.completed) return false;
    const dl = new Date(a.deadline);
    const threeDays = new Date(Date.now() + (3*24*60*60*1000));
    return dl <= threeDays;
  }).length;

  return `📊 <strong>현 학업 상태 진단 코칭:</strong>\n현재 완료되지 않은 과제가 **${pendingCount}개**, 예정된 시험이 **${examsCount}개** 있습니다.
그 중 마감이 3일 이내인 임박 과제는 **${urgentCount}개**입니다.

💡 **오늘의 추천 코칭 액션:**
${urgentCount > 0 ? `현재 마감이 임박한 일정이 있으므로, 다른 동아리 활동을 미뤄두고 임박 일정을 우선 공부 슬롯에 2시간 할당하는 것을 추천합니다.` : `일정에 무리가 없는 평화로운 한 주입니다. 시험 대비 예상 시간이 긴 과목의 교안 정독을 하루 1시간씩 편안하게 선행 학습해 보세요.`}

궁금한 공부 과목명이나 구체적인 고민 상황("수학 퀴즈 일정", "팀 프로젝트 조율" 등)을 입력하시면 맞춤 솔루션을 알려드리겠습니다.`;
}

// -------------------------------------------------------------
// SVG Charts Drawing Engine (Responsive & Native)
// -------------------------------------------------------------
function renderStats() {
  const completedCount = state.assignments.filter(a => a.completed).length;
  const totalTasks = state.assignments.length;
  const pendingCount = totalTasks - completedCount;

  // Plan execution calculation
  let plannedCount = 0;
  let executedCount = 0;
  if (state.studyPlan && state.studyPlan.schedule) {
    Object.keys(state.studyPlan.schedule).forEach(dayKey => {
      const dayTasks = state.studyPlan.schedule[dayKey].tasks || [];
      plannedCount += dayTasks.length;
      dayTasks.forEach(t => {
        if (state.completedPlanTasks[`${dayKey}:${t.id}`]) executedCount++;
      });
    });
  }

  // 1. Text indicators
  const assignRate = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const planRate = plannedCount > 0 ? Math.round((executedCount / plannedCount) * 100) : 0;
  const overallRate = Math.round((0.5 * (assignRate / 100) + 0.5 * (planRate / 100)) * 100);

  document.getElementById('statsAssignRate').textContent = `${assignRate}%`;
  document.getElementById('statsPlanRate').textContent = `${planRate}%`;
  document.getElementById('statsOverallRate').textContent = `${overallRate}%`;

  // 2. Draw Donut Progress Chart (원형 도넛 그래프)
  drawDonutChart(assignRate, planRate);

  // 3. Draw Bar Chart (과목별 공부 필요 시간 막대 그래프)
  drawBarChart();

  // 4. Draw Line Chart (일자별 공부 예정 시간 추이 선 그래프)
  drawLineChart();
}

function drawDonutChart(assignRate, planRate) {
  const container = document.getElementById('donutChartContainer');
  const legend = document.getElementById('donutLegend');
  if (!container) return;

  // Let's draw overall composite donut chart (radius 40, centered at 50,50)
  // Overall rate = average of rates
  const compositeRate = Math.round((assignRate + planRate) / 2);
  
  // Circumference = 2 * PI * 35 = 219.9
  const radius = 35;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (compositeRate / 100) * circ;

  container.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 100 100" width="180" height="180">
      <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--bg-primary)" stroke-width="10"></circle>
      <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--color-primary)" stroke-width="10"
              stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round"
              transform="rotate(-90 50 50)"></circle>
      <text x="50" y="55" text-anchor="middle" font-size="16" font-weight="800" fill="var(--color-primary-dark)">${compositeRate}%</text>
    </svg>
  `;

  legend.innerHTML = `
    <div class="legend-item">
      <div class="legend-color" style="background-color: var(--color-primary);"></div>
      <span>종합 목표 달성률</span>
    </div>
    <div class="legend-item" style="margin-top: 4px;">
      <div class="legend-color" style="background-color: var(--color-success);"></div>
      <span>과제 완료율 (${assignRate}%)</span>
    </div>
    <div class="legend-item" style="margin-top: 4px;">
      <div class="legend-color" style="background-color: var(--color-info);"></div>
      <span>AI 계획 수행률 (${planRate}%)</span>
    </div>
  `;
}

function drawBarChart() {
  const container = document.getElementById('barChartContainer');
  if (!container) return;

  // Group study hours by Subject (Assignments + Exams)
  const courseHours = {};
  state.assignments.forEach(a => {
    if (!a.completed) {
      courseHours[a.subject] = (courseHours[a.subject] || 0) + a.estimatedHours;
    }
  });
  state.exams.forEach(e => {
    courseHours[e.subject] = (courseHours[e.subject] || 0) + e.estimatedHours;
  });

  const courses = Object.keys(courseHours);
  if (courses.length === 0) {
    container.innerHTML = '<p class="empty-state">공부 시간이 할당된 과제나 시험이 없습니다.</p>';
    return;
  }

  // Draw vertical bar chart using dynamic HTML/SVG elements
  const maxHours = Math.max(...Object.values(courseHours)) || 1;
  
  let barsMarkup = '';
  const chartWidth = 320;
  const chartHeight = 150;
  const paddingX = 40;
  const paddingY = 20;

  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;
  
  const barWidth = Math.min(30, innerWidth / courses.length - 10);
  const stepX = innerWidth / courses.length;

  courses.forEach((subj, idx) => {
    const hours = courseHours[subj];
    const barHeight = (hours / maxHours) * innerHeight;
    const x = paddingX + idx * stepX + (stepX - barWidth) / 2;
    const y = chartHeight - paddingY - barHeight;

    barsMarkup += `
      <!-- Bar -->
      <rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" fill="var(--color-primary)" rx="4" ry="4"></rect>
      <!-- Label Hour -->
      <text x="${x + barWidth/2}" y="${y - 4}" text-anchor="middle" font-size="8" font-weight="700" fill="var(--color-primary-dark)">${hours}h</text>
      <!-- Subject text (truncated if long) -->
      <text x="${x + barWidth/2}" y="${chartHeight - 4}" text-anchor="middle" font-size="8" font-weight="600" fill="var(--color-text-muted)" clip-path="url(#textClip)">${subj.slice(0, 4)}</text>
    `;
  });

  container.innerHTML = `
    <svg viewBox="0 0 ${chartWidth} ${chartHeight}" width="100%" height="160">
      <line x1="${paddingX}" y1="${chartHeight - paddingY}" x2="${chartWidth - paddingX}" y2="${chartHeight - paddingY}" stroke="var(--color-border)" stroke-width="2"></line>
      ${barsMarkup}
    </svg>
  `;
}

function drawLineChart() {
  const container = document.getElementById('lineChartContainer');
  if (!container) return;

  if (!state.studyPlan || !state.studyPlan.schedule) {
    container.innerHTML = '<p class="empty-state">AI 계획을 먼저 생성해 주세요. 기한 트렌드 추이가 표시됩니다.</p>';
    return;
  }

  const schedule = state.studyPlan.schedule;
  const keys = Object.keys(schedule);

  const chartWidth = 500;
  const chartHeight = 150;
  const paddingX = 50;
  const paddingY = 20;

  const innerWidth = chartWidth - paddingX * 2;
  const innerHeight = chartHeight - paddingY * 2;

  // Gather study load values
  const dailyLoads = keys.map(key => {
    return schedule[key].tasks.reduce((sum, t) => sum + t.hours, 0);
  });
  
  const maxLoad = Math.max(...dailyLoads, 4) || 4; // minimum scale top = 4 hrs

  const stepX = innerWidth / (keys.length - 1);
  let points = [];
  let pointsMarkup = '';

  keys.forEach((key, idx) => {
    const day = schedule[key];
    const load = dailyLoads[idx];
    const x = paddingX + idx * stepX;
    const y = chartHeight - paddingY - (load / maxLoad) * innerHeight;

    points.push(`${x},${y}`);

    pointsMarkup += `
      <circle cx="${x}" cy="${y}" r="4" fill="var(--color-primary)" stroke="#ffffff" stroke-width="2"></circle>
      <text x="${x}" y="${y - 8}" text-anchor="middle" font-size="8" font-weight="800" fill="var(--color-primary-dark)">${load}h</text>
      <text x="${x}" y="${chartHeight - 4}" text-anchor="middle" font-size="8" font-weight="700" fill="var(--color-text-muted)">${day.label}</text>
    `;
  });

  const polylinePoints = points.join(' ');

  container.innerHTML = `
    <svg viewBox="0 0 ${chartWidth} ${chartHeight}" width="100%" height="160">
      <!-- Grid lines -->
      <line x1="${paddingX}" y1="${paddingY}" x2="${chartWidth - paddingX}" y2="${paddingY}" stroke="var(--color-border)" stroke-dasharray="2,2"></line>
      <line x1="${paddingX}" y1="${chartHeight/2}" x2="${chartWidth - paddingX}" y2="${chartHeight/2}" stroke="var(--color-border)" stroke-dasharray="2,2"></line>
      <line x1="${paddingX}" y1="${chartHeight - paddingY}" x2="${chartWidth - paddingX}" y2="${chartHeight - paddingY}" stroke="var(--color-border)" stroke-width="1.5"></line>
      
      <!-- Connective Polyline -->
      <polyline fill="none" stroke="var(--color-primary)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polylinePoints}"></polyline>
      
      <!-- Nodes & Data labels -->
      ${pointsMarkup}
    </svg>
  `;
}

// -------------------------------------------------------------
// Interactive Shared Edit Modals Overlay Control
// -------------------------------------------------------------
function setupModalControls() {
  document.getElementById('modalCloseBtn').addEventListener('click', closeEditModal);
  document.getElementById('modalCancelBtn').addEventListener('click', closeEditModal);
  
  // Submit handler
  document.getElementById('editFormElement').addEventListener('submit', handleEditFormSubmit);
}

window.openEditItem = function(type, id) {
  let targetItem = null;
  if (type === 'schedules') targetItem = state.schedules.find(s => s.id === id);
  else if (type === 'assignments') targetItem = state.assignments.find(a => a.id === id);
  else if (type === 'exams') targetItem = state.exams.find(e => e.id === id);

  if (!targetItem) return;

  const container = document.getElementById('dynamicFormFields');
  container.innerHTML = '';
  
  // Store reference details on form elements
  const form = document.getElementById('editFormElement');
  form.setAttribute('data-target-type', type);
  form.setAttribute('data-target-id', id);

  document.getElementById('modalTitle').textContent = `수정: ${targetItem.title || targetItem.subject}`;

  if (type === 'schedules') {
    container.innerHTML = `
      <div class="form-group">
        <label>일정명</label>
        <input type="text" id="editSchedTitle" value="${targetItem.title}" required>
      </div>
      <div class="form-group">
        <label>일정 유형</label>
        <select id="editSchedType">
          <option value="class" ${targetItem.type === 'class' ? 'selected' : ''}>수업/강의</option>
          <option value="study" ${targetItem.type === 'study' ? 'selected' : ''}>스터디/자습</option>
          <option value="project" ${targetItem.type === 'project' ? 'selected' : ''}>조별 과제</option>
          <option value="extracurricular" ${targetItem.type === 'extracurricular' ? 'selected' : ''}>기타 활동</option>
        </select>
      </div>
      <div class="form-group">
        <label>시작 일시</label>
        <input type="datetime-local" id="editSchedStart" value="${targetItem.start}" required>
      </div>
      <div class="form-group">
        <label>종료 일시</label>
        <input type="datetime-local" id="editSchedEnd" value="${targetItem.end}" required>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>중요도 (1~5)</label>
          <input type="number" id="editSchedPriority" min="1" max="5" value="${targetItem.priority}" required>
        </div>
        <div class="form-group flex-1">
          <label>소요시간 (시간)</label>
          <input type="number" id="editSchedHours" min="1" max="100" value="${targetItem.estimatedHours}" required>
        </div>
      </div>
    `;
  } else if (type === 'assignments') {
    container.innerHTML = `
      <div class="form-group">
        <label>과목명</label>
        <input type="text" id="editAssignSubject" value="${targetItem.subject}" required>
      </div>
      <div class="form-group">
        <label>과제명</label>
        <input type="text" id="editAssignTitle" value="${targetItem.title}" required>
      </div>
      <div class="form-group">
        <label>제출 마감일</label>
        <input type="datetime-local" id="editAssignDeadline" value="${targetItem.deadline}" required>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>중요도 (1~5)</label>
          <input type="number" id="editAssignPriority" min="1" max="5" value="${targetItem.priority}" required>
        </div>
        <div class="form-group flex-1">
          <label>공부필요시간 (시간)</label>
          <input type="number" id="editAssignHours" min="1" max="100" value="${targetItem.estimatedHours}" required>
        </div>
      </div>
    `;
  } else if (type === 'exams') {
    container.innerHTML = `
      <div class="form-group">
        <label>과목명</label>
        <input type="text" id="editExamSubject" value="${targetItem.subject}" required>
      </div>
      <div class="form-group">
        <label>시험 일시</label>
        <input type="datetime-local" id="editExamDate" value="${targetItem.date}" required>
      </div>
      <div class="form-group">
        <label>시험 범위</label>
        <textarea id="editExamRange" rows="3" required>${targetItem.range}</textarea>
      </div>
      <div class="form-row">
        <div class="form-group flex-1">
          <label>중요도 (1~5)</label>
          <input type="number" id="editExamPriority" min="1" max="5" value="${targetItem.priority}" required>
        </div>
        <div class="form-group flex-1">
          <label>대비시간 (시간)</label>
          <input type="number" id="editExamHours" min="1" max="100" value="${targetItem.estimatedHours}" required>
        </div>
      </div>
    `;
  }

  // Open modal overlay
  document.getElementById('editItemModal').classList.remove('hidden');
};

function closeEditModal() {
  document.getElementById('editItemModal').classList.add('hidden');
}

function handleEditFormSubmit(e) {
  e.preventDefault();
  const form = document.getElementById('editFormElement');
  const type = form.getAttribute('data-target-type');
  const id = form.getAttribute('data-target-id');

  if (type === 'schedules') {
    const idx = state.schedules.findIndex(s => s.id === id);
    if (idx !== -1) {
      const start = document.getElementById('editSchedStart').value;
      const end = document.getElementById('editSchedEnd').value;
      
      if (new Date(start) >= new Date(end)) {
        alert('시작 시간은 종료 시간보다 빨라야 합니다.');
        return;
      }

      state.schedules[idx].title = document.getElementById('editSchedTitle').value.trim();
      state.schedules[idx].type = document.getElementById('editSchedType').value;
      state.schedules[idx].start = start;
      state.schedules[idx].end = end;
      state.schedules[idx].priority = parseInt(document.getElementById('editSchedPriority').value);
      state.schedules[idx].estimatedHours = parseInt(document.getElementById('editSchedHours').value);
    }
  } else if (type === 'assignments') {
    const idx = state.assignments.findIndex(a => a.id === id);
    if (idx !== -1) {
      state.assignments[idx].subject = document.getElementById('editAssignSubject').value.trim();
      state.assignments[idx].title = document.getElementById('editAssignTitle').value.trim();
      state.assignments[idx].deadline = document.getElementById('editAssignDeadline').value;
      state.assignments[idx].priority = parseInt(document.getElementById('editAssignPriority').value);
      state.assignments[idx].estimatedHours = parseInt(document.getElementById('editAssignHours').value);
    }
  } else if (type === 'exams') {
    const idx = state.exams.findIndex(e => e.id === id);
    if (idx !== -1) {
      state.exams[idx].subject = document.getElementById('editExamSubject').value.trim();
      state.exams[idx].date = document.getElementById('editExamDate').value;
      state.exams[idx].range = document.getElementById('editExamRange').value.trim();
      state.exams[idx].priority = parseInt(document.getElementById('editExamPriority').value);
      state.exams[idx].estimatedHours = parseInt(document.getElementById('editExamHours').value);
    }
  }

  // State mutation resets plan
  state.studyPlan = null;
  saveStateToLocalStorage();
  closeEditModal();
  updateAppUI();
  alert('수정이 완료되었습니다.');
}

// -------------------------------------------------------------
// App Bootstrap Trigger
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', initApp);
