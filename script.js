// Hook the contact form up to the /api/contacts endpoint
document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('.contact-form');
    if (!form) return;

    // Add a status element below the form
    const status = document.createElement('p');
    status.className = 'form-status';
    form.appendChild(status);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const [nameInput, emailInput] = form.querySelectorAll('input');
        const messageInput = form.querySelector('textarea');
        const submitBtn = form.querySelector('button[type="submit"]');

        const payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            message: messageInput.value.trim(),
        };

        status.textContent = 'Sending...';
        status.style.color = '#6b7280';
        submitBtn.disabled = true;

        try {
            const res = await fetch('/api/contacts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Something went wrong');
            }

            status.textContent = 'Thanks! Your message has been received.';
            status.style.color = '#059669';
            form.reset();
        } catch (err) {
            status.textContent = err.message;
            status.style.color = '#dc2626';
        } finally {
            submitBtn.disabled = false;
        }
    });
});
