document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('complaintForm');
    const complaintsList = document.getElementById('complaintsList');
    const noComplaintsMessage = document.getElementById('noComplaintsMessage');

    // If we are on the complaints list page, load complaints
    if (complaintsList) {
        loadComplaints();
    }

    // Handle form submission if we are on the form page
    if (form) {
        const aiModal = document.getElementById('aiModal');
        const aiLoading = document.getElementById('aiLoading');
        const aiInteraction = document.getElementById('aiInteraction');
        const aiQuestionText = document.getElementById('aiQuestionText');
        const aiAnswerInput = document.getElementById('aiAnswer');
        const finalSubmitBtn = document.getElementById('finalSubmitBtn');
        const cancelAiBtn = document.getElementById('cancelAiBtn');

        let pendingComplaint = null;
        let generatedQuestion = '';

        // Replace 'YOUR_GEMINI_API_KEY_HERE' with your actual API key
        const GEMINI_API_KEY = 'AIzaSyC6oQdfQQoTsvK_1ThSrozQFJFmO1fHFBo';

        form.addEventListener('submit', async function (e) {
            e.preventDefault();

            // Get form values
            const name = document.getElementById('name').value;
            const city = document.getElementById('city').value;

            // Handle radio buttons safely
            let sex = '';
            const sexRadio = document.querySelector('input[name="sex"]:checked');
            if (sexRadio) {
                sex = sexRadio.value;
            }

            const mobile = document.getElementById('mobile').value;
            const complain = document.getElementById('complain').value;

            // Create pending complaint object
            pendingComplaint = {
                id: Date.now().toString(),
                name,
                city,
                sex,
                mobile,
                complain,
                date: new Date().toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                })
            };

            // Show modal and loading state
            aiModal.style.display = 'flex';
            aiLoading.style.display = 'flex';
            aiInteraction.style.display = 'none';

            try {
                // Call Gemini API
                const prompt = `A user has submitted the following complaint:\n\nName: ${name}\nCity: ${city}\nComplaint Details: ${complain}\n\nAs a customer support AI, generate exactly one relevant follow-up question to ask the user to get more context or clarify their issue. Return ONLY the question text.`;

                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${GEMINI_API_KEY}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        contents: [{
                            parts: [{ text: prompt }]
                        }]
                    })
                });

                if (!response.ok) {
                    throw new Error('API request failed');
                }

                const data = await response.json();
                generatedQuestion = data.candidates[0].content.parts[0].text.trim();

                // Show question to user
                aiQuestionText.textContent = generatedQuestion;
                aiLoading.style.display = 'none';
                aiInteraction.style.display = 'block';
                aiAnswerInput.value = '';
                aiAnswerInput.focus();

            } catch (error) {
                console.error('Error fetching AI question:', error);
                // Fallback: If API fails, just submit without question
                alert('Could not generate AI question. Proceeding with standard submission.');
                submitFinalComplaint();
            }
        });

        cancelAiBtn.addEventListener('click', () => {
            aiModal.style.display = 'none';
            pendingComplaint = null;
        });

        finalSubmitBtn.addEventListener('click', () => {
            if (!aiAnswerInput.value.trim()) {
                alert('Please provide an answer to the AI question.');
                return;
            }
            pendingComplaint.aiQuestion = generatedQuestion;
            pendingComplaint.aiAnswer = aiAnswerInput.value.trim();
            submitFinalComplaint();
        });

        function submitFinalComplaint() {
            // Save
            saveComplaint(pendingComplaint);

            aiModal.style.display = 'none';

            // Reset form and show success state temporarily
            form.reset();

            const submitBtn = form.querySelector('.submit-btn');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = `<span>Submitted Successfully!</span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`;
            submitBtn.style.background = 'linear-gradient(135deg, var(--success), #34d399)';

            setTimeout(() => {
                submitBtn.innerHTML = originalText;
                submitBtn.style.background = '';
                // Redirect to view complaints page after successful submission
                window.location.href = 'complaints.html';
            }, 1500);
        }
    }

    function saveComplaint(complaint) {
        // Get existing complaints
        let complaints = JSON.parse(localStorage.getItem('complaints') || '[]');

        // Add new complaint at the beginning
        complaints.unshift(complaint);

        // Save back to local storage
        localStorage.setItem('complaints', JSON.stringify(complaints));

        // If we happen to be on the list page (which we usually wouldn't be when saving), refresh it
        if (complaintsList) {
            loadComplaints();
        }
    }

    function loadComplaints() {
        const complaints = JSON.parse(localStorage.getItem('complaints') || '[]');

        if (complaints.length === 0) {
            if (noComplaintsMessage) noComplaintsMessage.style.display = 'block';
            if (complaintsList) complaintsList.style.display = 'none';
            return;
        }

        if (noComplaintsMessage) noComplaintsMessage.style.display = 'none';
        if (complaintsList) complaintsList.style.display = 'grid';

        // Clear current list
        if (complaintsList) complaintsList.innerHTML = '';

        // Render each complaint
        complaints.forEach((complaint, index) => {
            const card = document.createElement('div');
            card.className = 'complaint-card';
            // Stagger animations based on index
            card.style.animationDelay = `${index * 0.1}s`;

            let aiSection = '';
            if (complaint.aiQuestion && complaint.aiAnswer) {
                aiSection = `
                    <div class="ai-qa-section" style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1);">
                        <div style="margin-bottom: 0.5rem;">
                            <strong style="color: var(--primary); font-size: 0.9rem;">AI Follow-up:</strong>
                            <p style="font-size: 0.9rem; margin-top: 0.25rem; color: var(--text-muted);">${escapeHTML(complaint.aiQuestion)}</p>
                        </div>
                        <div>
                            <strong style="color: var(--success); font-size: 0.9rem;">Answer:</strong>
                            <p style="font-size: 0.9rem; margin-top: 0.25rem; color: var(--text-muted);">${escapeHTML(complaint.aiAnswer)}</p>
                        </div>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="card-header">
                    <span class="card-name">${escapeHTML(complaint.name)}</span>
                    <span class="card-date">${complaint.date}</span>
                </div>
                <div class="card-details">
                    <div class="detail-item">
                        <span class="detail-label">City:</span>
                        <span class="detail-value">${escapeHTML(complaint.city)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Sex:</span>
                        <span class="detail-value">${escapeHTML(complaint.sex)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Mobile:</span>
                        <span class="detail-value">${escapeHTML(complaint.mobile)}</span>
                    </div>
                </div>
                <div class="card-message">
                    ${escapeHTML(complaint.complain).replace(/\n/g, '<br>')}
                </div>
                ${aiSection}
            `;

            if (complaintsList) complaintsList.appendChild(card);
        });
    }

    // Helper to prevent XSS
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
});
