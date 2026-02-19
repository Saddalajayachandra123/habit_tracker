class HabitTracker {
    constructor() {
        this.habits = this.loadFromStorage() || [];
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderHabits();
        this.loadTheme();
    }

    setupEventListeners() {
        document.getElementById('addHabitBtn').addEventListener('click', () => this.addHabit());
        document.getElementById('habitInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addHabit();
        });
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
    }

    addHabit() {
        const input = document.getElementById('habitInput');
        const habitName = input.value.trim();

        if (!habitName) {
            alert('Please enter a habit name');
            return;
        }

        if (this.habits.some(h => h.name.toLowerCase() === habitName.toLowerCase())) {
            alert('This habit already exists');
            return;
        }

        const habit = {
            id: Date.now(),
            name: habitName,
            completions: {},
            currentMonth: new Date().getMonth(),
            currentYear: new Date().getFullYear()
        };

        this.habits.push(habit);
        this.saveToStorage();
        this.renderHabits();
        input.value = '';
    }

    deleteHabit(id) {
        if (confirm('Are you sure you want to delete this habit?')) {
            this.habits = this.habits.filter(h => h.id !== id);
            this.saveToStorage();
            this.renderHabits();
        }
    }

    toggleDay(habitId, dateStr) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        if (habit.completions[dateStr]) {
            delete habit.completions[dateStr];
        } else {
            habit.completions[dateStr] = true;
        }

        this.saveToStorage();
        this.renderHabits();
    }

    changeMonth(habitId, direction) {
        const habit = this.habits.find(h => h.id === habitId);
        if (!habit) return;

        habit.currentMonth += direction;

        if (habit.currentMonth > 11) {
            habit.currentMonth = 0;
            habit.currentYear++;
        } else if (habit.currentMonth < 0) {
            habit.currentMonth = 11;
            habit.currentYear--;
        }

        this.saveToStorage();
        this.renderHabits();
    }

    calculateStats(habit) {
        const completions = Object.keys(habit.completions).filter(k => habit.completions[k]);
        const total = completions.length;

        const sortedDates = completions.map(d => new Date(d)).sort((a, b) => b - a);
        let currentStreak = 0;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (sortedDates.length > 0) {
            const lastCompletion = sortedDates[0];
            lastCompletion.setHours(0, 0, 0, 0);
            const daysDiff = Math.floor((today - lastCompletion) / (1000 * 60 * 60 * 24));

            if (daysDiff <= 1) {
                let checkDate = new Date(lastCompletion);
                for (let date of sortedDates) {
                    date.setHours(0, 0, 0, 0);
                    const diff = Math.floor((checkDate - date) / (1000 * 60 * 60 * 24));
                    if (diff <= 1) {
                        currentStreak++;
                        checkDate = date;
                    } else {
                        break;
                    }
                }
            }
        }

        const monthKey = `${habit.currentYear}-${String(habit.currentMonth + 1).padStart(2, '0')}`;
        const monthCompletions = completions.filter(d => d.startsWith(monthKey)).length;

        return { total, currentStreak, monthCompletions };
    }

    renderHabits() {
        const container = document.getElementById('habitsContainer');

        if (this.habits.length === 0) {
            container.innerHTML = '<p class="empty-state">No habits yet. Add your first habit above!</p>';
            return;
        }

        container.innerHTML = this.habits.map(habit => {
            const stats = this.calculateStats(habit);
            return `
                <div class="habit-card">
                    <div class="habit-header">
                        <h2 class="habit-title">${this.escapeHtml(habit.name)}</h2>
                        <div class="habit-actions">
                            <button class="delete-btn" onclick="tracker.deleteHabit(${habit.id})">Delete</button>
                        </div>
                    </div>
                    
                    <div class="calendar-controls">
                        <div class="month-nav">
                            <button class="nav-btn" onclick="tracker.changeMonth(${habit.id}, -1)">◀</button>
                            <span class="current-month">${this.getMonthName(habit.currentMonth)} ${habit.currentYear}</span>
                            <button class="nav-btn" onclick="tracker.changeMonth(${habit.id}, 1)">▶</button>
                        </div>
                        <div class="stats">
                            <div class="stat-item">
                                <span class="stat-value">${stats.currentStreak}</span>
                                <span class="stat-label">Streak</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value">${stats.monthCompletions}</span>
                                <span class="stat-label">This Month</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value">${stats.total}</span>
                                <span class="stat-label">Total</span>
                            </div>
                        </div>
                    </div>
                    
                    ${this.renderCalendar(habit)}
                </div>
            `;
        }).join('');
    }

    renderCalendar(habit) {
        const year = habit.currentYear;
        const month = habit.currentMonth;
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();
        const isCurrentMonth = today.getMonth() === month && today.getFullYear() === year;

        const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        let calendarHTML = '<div class="calendar-grid">';

        dayLabels.forEach(day => {
            calendarHTML += `<div class="day-label">${day}</div>`;
        });

        for (let i = 0; i < firstDay; i++) {
            calendarHTML += '<div class="day-cell empty"></div>';
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isCompleted = habit.completions[dateStr];
            const isToday = isCurrentMonth && today.getDate() === day;
            
            let classes = 'day-cell';
            if (isCompleted) classes += ' level-4';
            if (isToday) classes += ' today';

            calendarHTML += `<div class="${classes}" onclick="tracker.toggleDay(${habit.id}, '${dateStr}')">${day}</div>`;
        }

        calendarHTML += '</div>';
        return calendarHTML;
    }

    getMonthName(month) {
        const months = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
        return months[month];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        document.getElementById('themeToggle').textContent = isDark ? '☀️' : '🌙';
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }

    loadTheme() {
        const theme = localStorage.getItem('theme');
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            document.getElementById('themeToggle').textContent = '☀️';
        }
    }

    saveToStorage() {
        localStorage.setItem('habitTrackerData', JSON.stringify(this.habits));
    }

    loadFromStorage() {
        const data = localStorage.getItem('habitTrackerData');
        return data ? JSON.parse(data) : null;
    }
}

const tracker = new HabitTracker();
