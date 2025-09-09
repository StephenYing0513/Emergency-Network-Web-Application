//Handle logout on tab close

// Flag to track internal navigation
let isInternalNavigation = false;

document.addEventListener('submit', function (event) {
  const form = event.target.closest('form');
  // If no form or no action, do nothing
  if (!form || !form.action) return;

  try {
    // Construct the URL from form.action
    // The second argument (window.location.href) ensures
    // relative paths resolve correctly
    const formUrl = new URL(form.action, window.location.href);

    // Compare the host to see if it's an internal domain
    if (formUrl.host === window.location.host) {
      isInternalNavigation = true;
    } else {
      isInternalNavigation = false;
    }
  } catch (e) {
    // If there's an error parsing the URL, assume external
    isInternalNavigation = false;
  }
});

// Mark as internal if link host === current host
document.addEventListener('click', function (event) {
  const link = event.target.closest('a');
  if (!link || !link.href) {
    return;
  }

  try {
    const linkUrl = new URL(link.href);
    if (linkUrl.host === window.location.host) {
      isInternalNavigation = true;
    } else {
      isInternalNavigation = false;
    }
  } catch (e) {
    isInternalNavigation = false;
  }
});

// Mark as internal if back/forward navigation
window.addEventListener('popstate', function () {
  isInternalNavigation = true;
});

// Mark as internal if F5 or Ctrl+R
document.addEventListener('keydown', function (event) {
  // F5 = 'F5'; Ctrl+R => event.ctrlKey && event.key === 'r'
  if (event.key === 'F5' || (event.ctrlKey && event.key === 'r')) {
    isInternalNavigation = true;
  }
});

window.addEventListener('beforeunload', function () {

  // Only logout if user is leaving/closing (not going to another page on same site)
  if (!isInternalNavigation) {

    navigator.sendBeacon('/logout', JSON.stringify({ logout: true }));

  }
  // Reset flag so each page starts fresh
  isInternalNavigation = false;
});

window.setInternalNavigation = function() {
  isInternalNavigation = true;
};