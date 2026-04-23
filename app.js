document.addEventListener('DOMContentLoaded', () => {
    // --- 1. DOM Elements ---
    const setupForm = document.getElementById('setup-form');
    const setupSection = document.getElementById('setup-section');
    const planSection = document.getElementById('plan-section');
    const planContent = document.getElementById('plan-content');
    const backBtn = document.getElementById('back-btn');
    const raceFormat = document.getElementById('raceFormat');
    const singleDayFields = document.getElementById('single-day-fields');
    const stagesFields = document.getElementById('stages-fields');
    const raceStagesInput = document.getElementById('raceStages');
    const stagesList = document.getElementById('stages-list');
    const userEmailInput = document.getElementById('user-email');
    const identitySection = document.getElementById('identity-section');
    const identityEmail = document.getElementById('identity-email');
    const startBtn = document.getElementById('start-btn');
    const retrieveBtn = document.getElementById('retrieve-btn');
    const userBanner = document.getElementById('user-banner');
    const activeUserDisplay = document.getElementById('active-user-display');
    const logoutBtn = document.getElementById('logout-btn');
    const identityStatus = document.getElementById('identity-status');

    let activeUserEmail = localStorage.getItem('activeUserEmail') || null;

    // Global scroll function for hero button
    window.scrollToSetup = function (e) {
        if (e) e.preventDefault();
        const setup = document.getElementById('setup-section');
        const plan = document.getElementById('plan-section');
        const identity = document.getElementById('identity-section');

        if (activeUserEmail) {
            if (setup) setup.classList.remove('hidden');
            if (plan) plan.classList.add('hidden');
            if (identity) identity.classList.add('hidden');
            if (setup) setup.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            if (identity) identity.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    // --- 2. Constants ---
    const today = new Date('2026-04-22');

    // Supabase Configuration (Replace with your actual keys)
    const SUPABASE_URL = 'https://bgfwoppchkfgptkomjfz.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnZndvcHBjaGtmZ3B0a29tamZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5MjgwODEsImV4cCI6MjA5MjUwNDA4MX0.5N1KSvb-DcJVecqc5Mk6aDFVH7Tmdry6Kd6W7Og8hLg';
    const supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

    // --- 3. Utility Functions ---

    function toggleRequired(isStages) {
        if (!singleDayFields) return;
        const singleInputs = singleDayFields.querySelectorAll('input, select');
        singleInputs.forEach(input => {
            if (isStages) {
                input.removeAttribute('required');
            } else {
                input.setAttribute('required', '');
            }
        });
    }

    function syncStageDates(startIndex) {
        const count = parseInt(raceStagesInput.value) || 2;
        for (let i = startIndex; i < count; i++) {
            const currentInput = document.querySelector(`input[name="stage-date-${i}"]`);
            const nextInput = document.querySelector(`input[name="stage-date-${i + 1}"]`);

            if (currentInput && nextInput && currentInput.value) {
                const currentDate = new Date(currentInput.value);
                if (!isNaN(currentDate)) {
                    const minDate = new Date(currentDate);
                    minDate.setDate(minDate.getDate() + 1);
                    const minStr = minDate.toISOString().split('T')[0];

                    nextInput.min = minStr;

                    // Suggest next day if next input is empty or before/equal to current
                    const nextValue = nextInput.value ? new Date(nextInput.value) : null;
                    if (!nextValue || nextValue <= currentDate) {
                        nextInput.value = minStr;
                    }
                }
            }
        }
    }

    function updateStagesUI() {
        if (!raceStagesInput || !stagesList) return;
        const count = parseInt(raceStagesInput.value) || 2;
        const currentCount = stagesList.children.length;
        const isStagesActive = raceFormat.value === 'stages';

        if (count > currentCount) {
            for (let i = currentCount + 1; i <= count; i++) {
                const row = document.createElement('div');
                row.className = 'stage-row';
                row.innerHTML = `
                    <h4>Stage ${i}</h4>
                    <div class="form-group">
                        <label>Date</label>
                        <input type="date" name="stage-date-${i}" class="stage-date-input" ${isStagesActive ? 'required' : ''}>
                    </div>
                    <div class="form-group">
                        <label>Dist (km)</label>
                        <input type="number" name="stage-dist-${i}" min="1" step="0.1" value="10" ${isStagesActive ? 'required' : ''}>
                    </div>
                    <div class="form-group">
                        <label>Elev (m)</label>
                        <input type="number" name="stage-elev-${i}" min="0" value="500" ${isStagesActive ? 'required' : ''}>
                    </div>
                    <div class="form-group">
                        <label>Type</label>
                        <select name="stage-type-${i}">
                            <option value="trail">Trail</option>
                            <option value="road">Road</option>
                        </select>
                    </div>
                `;
                stagesList.appendChild(row);

                const dateInput = row.querySelector('input[type="date"]');
                dateInput.addEventListener('change', () => syncStageDates(i));
            }
        } else if (count < currentCount) {
            for (let i = currentCount; i > count; i--) {
                stagesList.lastElementChild.remove();
            }
        }

        // Initialize first stage date if empty
        const firstDateInput = document.querySelector('input[name="stage-date-1"]');
        if (firstDateInput && !firstDateInput.value) {
            const defaultDate = new Date(today);
            defaultDate.setMonth(defaultDate.getMonth() + 3);
            firstDateInput.value = defaultDate.toISOString().split('T')[0];
            firstDateInput.addEventListener('change', () => syncStageDates(1));
        } else if (firstDateInput) {
            firstDateInput.addEventListener('change', () => syncStageDates(1));
        }

        syncStageDates(1);
    }

    function generatePlan(inputs) {
        if (!inputs.race || !inputs.race.dateStr) return [];
        const raceDate = new Date(inputs.race.dateStr);
        if (isNaN(raceDate)) return [];

        const weeksToRace = Math.ceil((raceDate - today) / (7 * 24 * 60 * 60 * 1000));
        if (weeksToRace <= 0) return [];

        const plan = [];
        let volumeMultiplier = 1.0;
        const startDate = getNextMonday(today);

        for (let w = 1; w <= weeksToRace; w++) {
            const weekStart = new Date(startDate);
            weekStart.setDate(weekStart.getDate() + (w - 1) * 7);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);

            const isRecoveryWeek = w % 4 === 0;
            let currentMultiplier = volumeMultiplier;
            if (isRecoveryWeek) currentMultiplier *= 0.8;

            const sessions = distributeSessionsWithAvailability(inputs, currentMultiplier, weekStart);
            if (sessions.length === 0 && w === weeksToRace) continue; // Skip empty last week

            const totalVolume = sessions.reduce((acc, s) => acc + s.duration, 0);

            plan.push({
                week: w,
                dateRange: formatDateRange(weekStart, weekEnd),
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

    function distributeSessionsWithAvailability(inputs, multiplier, weekStart) {
        const activeDays = inputs.availability.filter(d => d.dur > 0);
        if (activeDays.length === 0) return [];

        const longRunDay = activeDays.reduce((prev, current) => (prev.dur > current.dur) ? prev : current);
        const isStageRace = inputs.race.format === 'stages';
        const raceDate = new Date(inputs.race.dateStr);

        const dayMap = { 'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6, 'Sun': 0 };

        return inputs.availability
            .filter(d => {
                if (d.dur <= 0) return false;

                // Verify if this specific day in this week is before the race
                const sessionDate = new Date(weekStart);
                const targetDay = dayMap[d.day];
                const currentWeekStartDay = 1; // Monday
                let diff = targetDay - currentWeekStartDay;
                if (diff < 0) diff += 7;
                sessionDate.setDate(weekStart.getDate() + diff);

                return sessionDate < raceDate;
            })
            .map(d => {
                let type = 'Easy Run';
                let icon = '🌿';
                let rawDuration = d.dur * multiplier;

                if (d.flex === 'fixed') {
                    rawDuration = Math.min(rawDuration, d.dur);
                }

                let duration = Math.round(rawDuration / 10) * 10;
                let isCapped = false;

                if (d === longRunDay) {
                    type = isStageRace ? 'Stage Simulation' : 'Long Run';
                    icon = isStageRace ? '🎒' : '🏔️';
                    const paceGuess = 6;
                    const raceDistanceInMinutes = inputs.race.distance * paceGuess;
                    const maxLongRun = inputs.race.type === 'road' ? raceDistanceInMinutes * 0.8 : raceDistanceInMinutes * 0.7;

                    if (duration > maxLongRun) {
                        duration = Math.round(maxLongRun / 10) * 10;
                        isCapped = true;
                    }
                } else if (activeDays.length >= 3 && d === activeDays[Math.floor(activeDays.length / 2)] && d !== longRunDay) {
                    type = isStageRace ? 'Stage Prep' : 'Light Workout';
                    icon = '🏃';
                }

                let elevationGoal = null;
                if (d.type === 'trail' && inputs.race.distance > 0) {
                    const avgElevPerKm = inputs.race.elevation / inputs.race.distance;
                    const estimatedDist = duration / 6;
                    elevationGoal = Math.round((estimatedDist * avgElevPerKm) / 10) * 10;
                }

                return {
                    day: d.day,
                    type: type,
                    duration: duration,
                    icon: icon,
                    terrain: d.type,
                    isCapped: isCapped,
                    elevationGoal: elevationGoal,
                    hydration: getHydrationRule(duration)
                };
            });
    }

    function getHydrationRule(duration) {
        if (duration < 60) return 'No hydration needed';
        if (duration <= 90) return 'Water only';
        return 'Water + Electrolytes';
    }

    function formatDateRange(start, end) {
        const options = { month: 'short', day: 'numeric' };
        return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
    }

    function getNextMonday(date) {
        const result = new Date(date);
        const day = result.getDay();
        const diff = result.getDate() + (day === 0 ? 1 : 8 - day);
        result.setDate(diff);
        return result;
    }

    function displayPlan(plan) {
        if (!planContent) return;
        planContent.innerHTML = '';

        plan.forEach(week => {
            const weekCard = document.createElement('div');
            weekCard.className = `week-card ${week.isRecovery ? 'recovery-week' : ''}`;
            weekCard.innerHTML = `
                <div class="week-header">
                    <div class="week-title-area">
                        <h3>${week.dateRange}</h3>
                        ${week.isRecovery ? '<span class="recovery-tag">Recovery Week</span>' : ''}
                    </div>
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
                                ${session.terrain.charAt(0).toUpperCase() + session.terrain.slice(1)} • 
                                ${session.elevationGoal ? `<span class="elev-goal">⛰️ ${session.elevationGoal}m gain</span> • ` : ''}
                                ${session.hydration}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
            planContent.appendChild(weekCard);
        });
    }

    async function saveData(inputs, plan) {
        localStorage.setItem('runningPlanInputs', JSON.stringify(inputs));
        localStorage.setItem('runningPlanData', JSON.stringify(plan));

        // Sync with Supabase if user is logged in
        if (supabase && activeUserEmail) {
            try {
                const { data, error } = await supabase
                    .from('plans')
                    .upsert({
                        email: activeUserEmail,
                        inputs: inputs,
                        plan_data: plan,
                        updated_at: new Date()
                    }, { onConflict: 'email' });

                if (error) throw error;
                console.log("Plan synced to Supabase successfully.");
            } catch (err) {
                console.error("Supabase sync error:", err.message);
            }
        }
    }

    function loadSavedData() {
        const savedInputs = localStorage.getItem('runningPlanInputs');
        const savedPlan = localStorage.getItem('runningPlanData');

        if (savedInputs) {
            try {
                const inputs = JSON.parse(savedInputs);
                const race = inputs.race;

                if (raceFormat) raceFormat.value = race.format || 'single';

                if (race.format === 'single') {
                    if (document.getElementById('raceDate')) document.getElementById('raceDate').value = race.dateStr;
                    if (document.getElementById('raceDistance')) document.getElementById('raceDistance').value = race.distance;
                    if (document.getElementById('raceElevation')) document.getElementById('raceElevation').value = race.elevation;
                    if (document.getElementById('raceType')) document.getElementById('raceType').value = race.type;
                    if (singleDayFields) singleDayFields.classList.remove('hidden');
                    if (stagesFields) stagesFields.classList.add('hidden');
                } else {
                    if (raceStagesInput) raceStagesInput.value = race.stages.length;
                    if (singleDayFields) singleDayFields.classList.add('hidden');
                    if (stagesFields) stagesFields.classList.remove('hidden');
                    updateStagesUI();

                    race.stages.forEach((s, idx) => {
                        const i = idx + 1;
                        const dInput = document.querySelector(`input[name="stage-date-${i}"]`);
                        const distInput = document.querySelector(`input[name="stage-dist-${i}"]`);
                        const elevInput = document.querySelector(`input[name="stage-elev-${i}"]`);
                        const tSelect = document.querySelector(`select[name="stage-type-${i}"]`);
                        if (dInput) dInput.value = s.dateStr;
                        if (distInput) distInput.value = s.distance;
                        if (elevInput) elevInput.value = s.elevation;
                        if (tSelect) tSelect.value = s.type;
                    });
                }

                toggleRequired(race.format === 'stages');

                inputs.availability.forEach(d => {
                    const dayLower = d.day.toLowerCase();
                    const durInput = document.querySelector(`input[name="${dayLower}-dur"]`);
                    const typeSelect = document.querySelector(`select[name="${dayLower}-type"]`);
                    const flexSelect = document.querySelector(`select[name="${dayLower}-flex"]`);
                    if (durInput) durInput.value = d.dur;
                    if (typeSelect) typeSelect.value = d.type;
                    if (flexSelect) flexSelect.value = d.flex || 'fixed';
                });

                if (savedPlan) {
                    displayPlan(JSON.parse(savedPlan));
                    if (setupSection) setupSection.classList.add('hidden');
                    if (planSection) planSection.classList.remove('hidden');
                }
            } catch (e) {
                console.error("Error loading local data:", e);
            }
        }
    }

    // New function to handle login/identity
    async function login(email, autoRetrieve = false) {
        if (!email || !email.includes('@')) {
            alert("Please enter a valid email.");
            return;
        }

        activeUserEmail = email;
        localStorage.setItem('activeUserEmail', email);

        // Update UI
        activeUserDisplay.textContent = email;
        userBanner.classList.remove('hidden');
        identitySection.classList.add('hidden');

        if (autoRetrieve) {
            identityStatus.textContent = "Fetching your plan...";
            identityStatus.classList.remove('hidden');
            await loadFromSupabase(email);
        } else {
            setupSection.classList.remove('hidden');
            setupSection.scrollIntoView({ behavior: 'smooth' });
        }
    }

    function logout() {
        localStorage.removeItem('activeUserEmail');
        localStorage.removeItem('runningPlanInputs');
        localStorage.removeItem('runningPlanData');
        location.reload();
    }

    // New function to load from Supabase
    async function loadFromSupabase(email) {
        if (!supabase || !email) return;

        try {
            const { data, error } = await supabase
                .from('plans')
                .select('*')
                .eq('email', email)
                .maybeSingle();

            if (error) throw error;
            if (data) {
                localStorage.setItem('runningPlanInputs', JSON.stringify(data.inputs));
                localStorage.setItem('runningPlanData', JSON.stringify(data.plan_data));

                // Switch to plan view
                displayPlan(data.plan_data);
                setupSection.classList.add('hidden');
                planSection.classList.remove('hidden');
                planSection.scrollIntoView({ behavior: 'smooth' });
            } else {
                alert("No existing plan found. Let's create one!");
                setupSection.classList.remove('hidden');
                setupSection.scrollIntoView({ behavior: 'smooth' });
            }
        } catch (err) {
            console.error("Fetch error:", err.message);
            alert("Error retrieving plan: " + err.message);
        } finally {
            identityStatus.classList.add('hidden');
        }
    }

    // --- 4. Initialization ---
    if (activeUserEmail) {
        activeUserDisplay.textContent = activeUserEmail;
        userBanner.classList.remove('hidden');
        identitySection.classList.add('hidden');
        loadSavedData();
    }

    if (raceFormat) toggleRequired(raceFormat.value === 'stages');

    // --- 5. Event Listeners ---
    if (startBtn) {
        startBtn.addEventListener('click', () => login(identityEmail.value));
    }

    if (retrieveBtn) {
        retrieveBtn.addEventListener('click', () => login(identityEmail.value, true));
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }


    if (raceFormat) {
        raceFormat.addEventListener('change', () => {
            if (raceFormat.value === 'stages') {
                stagesFields.classList.remove('hidden');
                singleDayFields.classList.add('hidden');
                toggleRequired(true);
                updateStagesUI();
            } else {
                stagesFields.classList.add('hidden');
                singleDayFields.classList.remove('hidden');
                toggleRequired(false);
            }
        });
    }

    if (raceStagesInput) {
        raceStagesInput.addEventListener('input', updateStagesUI);
    }

    if (setupForm) {
        setupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            try {
                const formData = new FormData(setupForm);
                const availability = [
                    { day: 'Mon', dur: parseInt(formData.get('mon-dur')) || 0, type: formData.get('mon-type'), flex: formData.get('mon-flex') },
                    { day: 'Tue', dur: parseInt(formData.get('tue-dur')) || 0, type: formData.get('tue-type'), flex: formData.get('tue-flex') },
                    { day: 'Wed', dur: parseInt(formData.get('wed-dur')) || 0, type: formData.get('wed-type'), flex: formData.get('wed-flex') },
                    { day: 'Thu', dur: parseInt(formData.get('thu-dur')) || 0, type: formData.get('thu-type'), flex: formData.get('thu-flex') },
                    { day: 'Fri', dur: parseInt(formData.get('fri-dur')) || 0, type: formData.get('fri-type'), flex: formData.get('fri-flex') },
                    { day: 'Sat', dur: parseInt(formData.get('sat-dur')) || 0, type: formData.get('sat-type'), flex: formData.get('sat-flex') },
                    { day: 'Sun', dur: parseInt(formData.get('sun-dur')) || 0, type: formData.get('sun-type'), flex: formData.get('sun-flex') }
                ];

                let raceData = {};
                if (formData.get('raceFormat') === 'single') {
                    const dStr = formData.get('raceDate');
                    if (!dStr) throw new Error("Missing race date");
                    raceData = {
                        format: 'single',
                        dateStr: dStr,
                        distance: parseFloat(formData.get('raceDistance')) || 0,
                        elevation: parseInt(formData.get('raceElevation')) || 0,
                        type: formData.get('raceType')
                    };
                } else {
                    const stages = [];
                    const count = parseInt(formData.get('raceStages'));
                    for (let i = 1; i <= count; i++) {
                        const dStr = formData.get(`stage-date-${i}`);
                        if (!dStr) throw new Error(`Missing date for Stage ${i}`);
                        stages.push({
                            dateStr: dStr,
                            distance: parseFloat(formData.get(`stage-dist-${i}`)) || 0,
                            elevation: parseInt(formData.get(`stage-elev-${i}`)) || 0,
                            type: formData.get(`stage-type-${i}`)
                        });
                    }
                    raceData = {
                        format: 'stages',
                        stages: stages,
                        dateStr: stages[0].dateStr,
                        distance: stages.reduce((acc, s) => acc + s.distance, 0),
                        elevation: stages.reduce((acc, s) => acc + s.elevation, 0),
                        type: stages[0].type
                    };
                }

                const inputs = { availability, race: raceData };
                const plan = generatePlan(inputs);
                if (!plan || plan.length === 0) {
                    alert("Could not generate plan. Check date and availability.");
                    return;
                }

                saveData(inputs, plan);
                displayPlan(plan);
                setupSection.classList.add('hidden');
                planSection.classList.remove('hidden');
                planSection.scrollIntoView({ behavior: 'smooth' });
            } catch (err) {
                console.error(err);
                alert("Error: " + err.message);
            }
        });
    }

    if (backBtn) {
        backBtn.addEventListener('click', () => {
            planSection.classList.add('hidden');
            setupSection.classList.remove('hidden');
            setupSection.scrollIntoView({ behavior: 'smooth' });
        });
    }

    // --- 6. Email Functionality ---
    const sendEmailBtn = document.getElementById('send-email-btn');
    const emailStatus = document.getElementById('email-status');

    function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email.toLowerCase());
    }

    if (sendEmailBtn) {
        sendEmailBtn.addEventListener('click', async () => {
            const email = userEmailInput.value.trim();

            emailStatus.classList.remove('hidden', 'success', 'error');

            if (!email) {
                emailStatus.textContent = 'Error: Please enter an email address.';
                emailStatus.classList.add('error');
                emailStatus.classList.remove('hidden');
                return;
            }

            if (!validateEmail(email)) {
                emailStatus.textContent = 'Error: Invalid email format.';
                emailStatus.classList.add('error');
                emailStatus.classList.remove('hidden');
                return;
            }

            const planData = localStorage.getItem('runningPlanData');
            const inputsData = localStorage.getItem('runningPlanInputs');

            if (!planData || !inputsData) {
                alert("No plan data found to send.");
                return;
            }

            sendEmailBtn.disabled = true;
            sendEmailBtn.textContent = 'Sending...';
            emailStatus.textContent = 'Sending your plan...';
            emailStatus.classList.remove('hidden');

            try {
                const response = await fetch('http://127.0.0.1:5000/send-email', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        email: activeUserEmail,
                        plan: JSON.parse(planData),
                        inputs: JSON.parse(inputsData)
                    }),
                });

                const result = await response.json();

                if (response.ok) {
                    emailStatus.textContent = 'Plan sent successfully to ' + email;
                    emailStatus.classList.add('success');
                } else {
                    throw new Error(result.error || 'Failed to send email');
                }
            } catch (error) {
                console.error("Email error:", error);
                emailStatus.textContent = 'Error: ' + error.message;
                emailStatus.classList.add('error');
            } finally {
                sendEmailBtn.disabled = false;
                sendEmailBtn.textContent = 'Send via Email';
            }
        });
    }
});
