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
        
        const availability = [
            { day: 'Mon', dur: parseInt(formData.get('mon-dur')) || 0, type: formData.get('mon-type') },
            { day: 'Tue', dur: parseInt(formData.get('tue-dur')) || 0, type: formData.get('tue-type') },
            { day: 'Wed', dur: parseInt(formData.get('wed-dur')) || 0, type: formData.get('wed-type') },
            { day: 'Thu', dur: parseInt(formData.get('thu-dur')) || 0, type: formData.get('thu-type') },
            { day: 'Fri', dur: parseInt(formData.get('fri-dur')) || 0, type: formData.get('fri-type') },
            { day: 'Sat', dur: parseInt(formData.get('sat-dur')) || 0, type: formData.get('sat-type') },
            { day: 'Sun', dur: parseInt(formData.get('sun-dur')) || 0, type: formData.get('sun-type') }
        ];

        const inputs = {
            availability: availability,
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

        const plan = [];
        let volumeMultiplier = 1.0;

        for (let w = 1; w <= weeksToRace; w++) {
            const isRecoveryWeek = w % 4 === 0;
            let currentMultiplier = volumeMultiplier;

            if (isRecoveryWeek) {
                currentMultiplier *= 0.8;
            }

            const sessions = distributeSessionsWithAvailability(inputs, currentMultiplier);
            const totalVolume = sessions.reduce((acc, s) => acc + s.duration, 0);

            plan.push({
                week: w,
                volume: Math.round(totalVolume),
                isRecovery: isRecoveryWeek,
                sessions: sessions
            });

            if (!isRecoveryWeek && w > 1) {
                volumeMultiplier *= 1.1; 
            } else if (w === 1) {
                volumeMultiplier = 1.1; 
            }
        }

        return plan;
    }

    function distributeSessionsWithAvailability(inputs, multiplier) {
        const activeDays = inputs.availability.filter(d => d.dur > 0);
        if (activeDays.length === 0) return [];

        const longRunDay = activeDays.reduce((prev, current) => (prev.dur > current.dur) ? prev : current);
        
        return inputs.availability
            .filter(d => d.dur > 0)
            .map(d => {
                let type = 'Easy Run';
                let icon = '🌿';
                let duration = d.dur * multiplier;
                let isCapped = false;

                if (d === longRunDay) {
                    type = 'Long Run';
                    icon = '🏔️';
                    const paceGuess = 6; 
                    const raceDistanceInMinutes = inputs.raceDistance * paceGuess;
                    const maxLongRun = inputs.raceType === 'road' ? raceDistanceInMinutes * 0.8 : raceDistanceInMinutes * 0.7;
                    if (duration > maxLongRun) {
                        duration = maxLongRun;
                        isCapped = true;
                    }
                } else if (activeDays.length >= 3 && d === activeDays[Math.floor(activeDays.length / 2)] && d !== longRunDay) {
                    type = 'Light Workout';
                    icon = '🏃';
                }

                return {
                    day: d.day,
                    type: type,
                    duration: Math.round(duration),
                    icon: icon,
                    terrain: d.type,
                    isCapped: isCapped,
                    hydration: getHydrationRule(duration)
                };
            });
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
                        <div class="session-item ${session.isCapped ? 'capped-session' : ''}">
                            <div class="session-main">
                                <span>${session.day}: ${session.icon} ${session.type}</span>
                                <span>${session.duration} min ${session.isCapped ? '<span class="cap-badge">Max</span>' : ''}</span>
                            </div>
                            <div class="session-meta">
                                ${session.terrain.charAt(0).toUpperCase() + session.terrain.slice(1)} • ${session.hydration}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            planContent.appendChild(weekCard);
        });
    }
});
