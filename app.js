document.addEventListener('DOMContentLoaded', () => {
    const setupForm = document.getElementById('setup-form');
    const setupSection = document.getElementById('setup-section');
    const planSection = document.getElementById('plan-section');
    const planContent = document.getElementById('plan-content');
    const backBtn = document.getElementById('back-btn');

    // Default race date to 3 months from now
    const today = new Date('2026-04-22');
    const defaultRaceDate = new Date(today);
    defaultRaceDate.setMonth(defaultRaceDate.getMonth() + 3);
    document.getElementById('raceDate').value = defaultRaceDate.toISOString().split('T')[0];

    setupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(setupForm);
        const inputs = {
            daysPerWeek: parseInt(formData.get('daysPerWeek')),
            avgDuration: parseInt(formData.get('avgDuration')),
            raceDate: new Date(formData.get('raceDate')),
            raceDistance: parseFloat(formData.get('raceDistance')),
            raceElevation: parseInt(formData.get('raceElevation')),
            raceType: formData.get('raceType')
        };

        const plan = generatePlan(inputs);
        displayPlan(plan);

        setupSection.classList.add('hidden');
        planSection.classList.remove('hidden');
        planSection.scrollIntoView({ behavior: 'smooth' });
    });

    backBtn.addEventListener('click', () => {
        planSection.classList.add('hidden');
        setupSection.classList.remove('hidden');
        setupSection.scrollIntoView({ behavior: 'smooth' });
    });

    function generatePlan(inputs) {
        const weeksToRace = Math.ceil((inputs.raceDate - today) / (7 * 24 * 60 * 60 * 1000));
        if (weeksToRace <= 0) return [];

        let currentWeeklyVolume = inputs.daysPerWeek * inputs.avgDuration;
        const plan = [];

        for (let w = 1; w <= weeksToRace; w++) {
            const isRecoveryWeek = w % 4 === 0;
            let weekVolume = currentWeeklyVolume;

            if (isRecoveryWeek) {
                weekVolume = currentWeeklyVolume * 0.8;
            } else if (w > 1) {
                currentWeeklyVolume *= 1.1;
                weekVolume = currentWeeklyVolume;
            }

            const sessions = distributeSessions(weekVolume, inputs);
            plan.push({
                week: w,
                volume: Math.round(weekVolume),
                isRecovery: isRecoveryWeek,
                sessions: sessions
            });
        }

        return plan;
    }

    function distributeSessions(weekVolume, inputs) {
        const sessions = [];
        let remainingVolume = weekVolume;

        // 1 Long Run: 30-40% of volume
        let longRunDuration = weekVolume * 0.35;
        
        // Max long run caps
        const paceGuess = 6; 
        const raceDistanceInMinutes = inputs.raceDistance * paceGuess;
        let maxLongRun;
        if (inputs.raceType === 'road') {
            maxLongRun = raceDistanceInMinutes * 0.8;
        } else {
            maxLongRun = raceDistanceInMinutes * 0.7;
        }

        if (longRunDuration > maxLongRun) longRunDuration = maxLongRun;

        sessions.push({
            type: 'Long Run',
            duration: Math.round(longRunDuration),
            icon: '🏔️',
            hydration: getHydrationRule(longRunDuration)
        });
        remainingVolume -= longRunDuration;

        let otherDays = inputs.daysPerWeek - 1;
        
        if (inputs.daysPerWeek >= 3) {
            const workoutDuration = remainingVolume / otherDays;
            sessions.push({
                type: 'Light Workout',
                duration: Math.round(workoutDuration),
                icon: '🏃',
                hydration: getHydrationRule(workoutDuration)
            });
            remainingVolume -= workoutDuration;
            otherDays--;
        }

        if (otherDays > 0) {
            const easyRunDuration = remainingVolume / otherDays;
            for (let i = 0; i < otherDays; i++) {
                sessions.push({
                    type: 'Easy Run',
                    duration: Math.round(easyRunDuration),
                    icon: '🌿',
                    hydration: getHydrationRule(easyRunDuration)
                });
            }
        }

        return sessions;
    }

    function getHydrationRule(duration) {
        if (duration < 60) return 'No hydration needed';
        if (duration <= 90) return 'Water only';
        return 'Water + Electrolytes';
    }

    function displayPlan(plan) {
        planContent.innerHTML = '';
        
        plan.forEach(week => {
            const weekCard = document.createElement('div');
            weekCard.className = `week-card ${week.isRecovery ? 'recovery-week' : ''}`;
            
            weekCard.innerHTML = `
                <div class="week-header">
                    <h3>Week ${week.week} ${week.isRecovery ? '(Recovery)' : ''}</h3>
                    <span class="total-vol">${week.volume} min</span>
                </div>
                <div class="session-list">
                    ${week.sessions.map(session => `
                        <div class="session-item">
                            <div class="session-main">
                                <span>${session.icon} ${session.type}</span>
                                <span>${session.duration} min</span>
                            </div>
                            <div class="session-meta">
                                ${session.hydration}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            planContent.appendChild(weekCard);
        });
    }
});
