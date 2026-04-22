document.addEventListener('DOMContentLoaded', () => {
    const setupForm = document.getElementById('setup-form');
    const setupView = document.getElementById('setup-view');
    const planView = document.getElementById('plan-view');
    const planContent = document.getElementById('plan-content');
    const backBtn = document.getElementById('back-btn');

    // Default race date to 3 months from now
    const today = new Date('2026-04-22'); // Hardcoded based on current context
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
            raceType: formData.get('raceType')
        };

        const plan = generatePlan(inputs);
        displayPlan(plan);

        setupView.classList.add('hidden');
        planView.classList.remove('hidden');
    });

    backBtn.addEventListener('click', () => {
        planView.classList.add('hidden');
        setupView.classList.remove('hidden');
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
                // Increase volume by 10% on non-recovery weeks (except first week)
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

        // 1 Long Run: 30-40% of weekly volume
        let longRunDuration = weekVolume * 0.35;
        
        // Max long run caps
        const paceGuess = 6; // min/km (arbitrary average)
        const raceDistanceInMinutes = inputs.raceDistance * paceGuess;
        let maxLongRun;
        if (inputs.raceType === 'road') {
            maxLongRun = raceDistanceInMinutes * 0.8;
        } else {
            maxLongRun = raceDistanceInMinutes * 0.7;
        }

        if (longRunDuration > maxLongRun) {
            longRunDuration = maxLongRun;
        }

        sessions.push({
            type: 'Long Run',
            duration: Math.round(longRunDuration),
            hydration: getHydrationRule(longRunDuration)
        });
        remainingVolume -= longRunDuration;

        // Determine number of remaining sessions
        let otherDays = inputs.daysPerWeek - 1;
        
        // Optional: 1 light workout if days >= 3
        if (inputs.daysPerWeek >= 3) {
            const workoutDuration = remainingVolume / otherDays;
            sessions.push({
                type: 'Light Workout',
                duration: Math.round(workoutDuration),
                hydration: getHydrationRule(workoutDuration)
            });
            remainingVolume -= workoutDuration;
            otherDays--;
        }

        // Remaining sessions are easy runs
        if (otherDays > 0) {
            const easyRunDuration = remainingVolume / otherDays;
            for (let i = 0; i < otherDays; i++) {
                sessions.push({
                    type: 'Easy Run',
                    duration: Math.round(easyRunDuration),
                    hydration: getHydrationRule(easyRunDuration)
                });
            }
        }

        return sessions;
    }

    function getHydrationRule(duration) {
        if (duration < 60) return 'No hydration needed';
        if (duration <= 90) return 'Drink water';
        return 'Drink water + electrolytes';
    }

    function displayPlan(plan) {
        planContent.innerHTML = '';
        
        plan.forEach(week => {
            const weekCard = document.createElement('div');
            weekCard.className = `week-card ${week.isRecovery ? 'recovery-week' : ''}`;
            
            const title = document.createElement('div');
            title.className = 'week-title';
            title.innerHTML = `
                <span>Week ${week.week} ${week.isRecovery ? '(Recovery)' : ''}</span>
                <span>${week.volume} min total</span>
            `;
            
            const sessionsList = document.createElement('div');
            week.sessions.forEach(session => {
                const sessionEl = document.createElement('div');
                sessionEl.className = 'session';
                sessionEl.innerHTML = `
                    <div>
                        <div class="session-type">${session.type}</div>
                        <div class="hydration">${session.hydration}</div>
                    </div>
                    <div class="session-details">${session.duration} min</div>
                `;
                sessionsList.appendChild(sessionEl);
            });
            
            weekCard.appendChild(title);
            weekCard.appendChild(sessionsList);
            planContent.appendChild(weekCard);
        });
    }
});
