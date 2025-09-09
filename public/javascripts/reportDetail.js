// public/javascripts/reportDetail.js

document.addEventListener('DOMContentLoaded', () => {
    const reportId = window.reportId || null;

    // Voting
    const voteBtn = document.getElementById('voteBtn');
    if (voteBtn) {
      voteBtn.addEventListener('click', async () => {
        const severitySelect = document.getElementById('voteSeverity');
        if (!severitySelect) return;
        const severity = severitySelect.value;
  
        try {
          const resp = await axios.post(`/emergency-reports/${reportId}/votes`, { severity });
          alert('Vote submitted successfully!');

          const alreadyVotedMsg = document.getElementById('alreadyVotedMsg');
          if (alreadyVotedMsg) {
            alreadyVotedMsg.classList.remove('hidden'); 
          }

          // Disable the button & select
          voteBtn.disabled = true;
          severitySelect.disabled = true;

          // If the server returns something like resp.data.newSeverity = 'High'
          if (resp.data.newSeverity) {
            const aggSeveritySpan = document.getElementById('aggregatedSeveritySpan');
            if (aggSeveritySpan) {
              aggSeveritySpan.textContent = resp.data.newSeverity;
            }
          }
        } catch (err) {
          alert(err.response?.data?.message || 'Error submitting vote');
        }
      });
    }
  
    // Subscribe
    const subscribeBtn = document.getElementById('subscribeBtn');
    if (subscribeBtn) {
      subscribeBtn.addEventListener('click', async () => {
        const emailInput = document.getElementById('subscribeEmail');
        if (!emailInput) return;
        const feedback = document.getElementById('subscribeFeedback');
        if (feedback) feedback.classList.add('hidden');
  
        const email = emailInput.value;
  
        try {
          await axios.post(`/emergency-reports/${reportId}/subscriptions`, { email });
          if (feedback) {
            feedback.textContent = 'Subscribed successfully!';
            feedback.classList.remove('hidden');
            feedback.classList.remove('bg-red-100', 'text-red-700');
            feedback.classList.add('bg-green-100', 'text-green-700');
          }
        } catch (err) {
          if (feedback) {
            feedback.textContent = err.response?.data?.message || 'Error subscribing.';
            feedback.classList.remove('hidden');
            feedback.classList.remove('bg-green-100', 'text-green-700');
            feedback.classList.add('bg-red-100', 'text-red-700');
          }
        }
      });
    }
  
    // Unsubscribe
    const unsubscribeBtn = document.getElementById('unsubscribeBtn');
    if (unsubscribeBtn) {
      unsubscribeBtn.addEventListener('click', async () => {
        const emailInput = document.getElementById('subscribeEmail');
        if (!emailInput) return;
        const feedback = document.getElementById('subscribeFeedback');
        if (feedback) feedback.classList.add('hidden');
  
        const email = emailInput.value;
  
        try {
          await axios.delete(`/emergency-reports/${reportId}/subscriptions`, {
            data: { email }
          });
          if (feedback) {
            feedback.textContent = 'Unsubscribed successfully!';
            feedback.classList.remove('hidden');
            feedback.classList.remove('bg-red-100', 'text-red-700');
            feedback.classList.add('bg-green-100', 'text-green-700');
          }
        } catch (err) {
          if (feedback) {
            feedback.textContent = err.response?.data?.message || 'Error unsubscribing.';
            feedback.classList.remove('hidden');
            feedback.classList.remove('bg-green-100', 'text-green-700');
            feedback.classList.add('bg-red-100', 'text-red-700');
          }
        }
      });
    }
  
    // Delete
    const deleteBtn = document.getElementById('deleteReportBtn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete this report?')) return;
        try {
          await axios.delete(`/emergency-reports/${reportId}`);
          // If using handleLogout's "internal navigation" fix:
          if (typeof window.setInternalNavigation === 'function') {
            window.setInternalNavigation();
          }
          window.location.href = '/emergency-reports';
        } catch (err) {
          alert(err.response?.data?.message || 'Error deleting the report');
        }
      });
    }
  });