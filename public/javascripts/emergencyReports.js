document.addEventListener('DOMContentLoaded', () => {
  const socket = io();
  const reportsContainer = document.querySelector('#reportsContainer');
  const sortSelect = document.getElementById('sortSelect');
  let currentSort = sortSelect.value;
  const currentUsername = document.getElementById('currentUsername').value;
  const userRole = document.getElementById('userRole').value;
  
  // Initialize sorting on page load
  sortReports(currentSort);
  
  // Handle sort selection change
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      const newSortValue = sortSelect.value;
      // Only resort if the sort method has changed
      if (newSortValue !== currentSort) {
        currentSort = newSortValue;
        sortReports(currentSort, true); // true = animate
        
        // Update URL query param without refreshing page
        const url = new URL(window.location.href);
        url.searchParams.set('sort', currentSort);
        window.history.pushState({}, '', url);
      }
    });
  }
  
  // Client-side sorting function
  function sortReports(sortMethod, animate = false) {
    const reports = Array.from(document.querySelectorAll('.report-item'));
    if (reports.length <= 1) return; // No need to sort if only 0 or 1 reports
    
    // Define the comparator function based on sort method
    let comparator;
    switch (sortMethod) {
      case 'date':
        comparator = (a, b) => {
          const dateA = new Date(a.getAttribute('data-report-created'));
          const dateB = new Date(b.getAttribute('data-report-created'));
          return dateB - dateA; // Newest first
        };
        break;
      case 'dateOldest':
        comparator = (a, b) => {
          const dateA = new Date(a.getAttribute('data-report-created'));
          const dateB = new Date(b.getAttribute('data-report-created'));
          return dateA - dateB; // Oldest first
        };
        break;
      case 'severity':
        comparator = (a, b) => {
          const severityMap = { high: 3, medium: 2, low: 1 };
          const sevA = severityMap[a.getAttribute('data-report-severity')] || 0;
          const sevB = severityMap[b.getAttribute('data-report-severity')] || 0;
          // High to low, then by date if same severity
          if (sevA !== sevB) return sevB - sevA;
          return new Date(b.getAttribute('data-report-created')) - new Date(a.getAttribute('data-report-created'));
        };
        break;
      case 'severityAsc':
        comparator = (a, b) => {
          const severityMap = { high: 3, medium: 2, low: 1 };
          const sevA = severityMap[a.getAttribute('data-report-severity')] || 0;
          const sevB = severityMap[b.getAttribute('data-report-severity')] || 0;
          // Low to high, then by date if same severity
          if (sevA !== sevB) return sevA - sevB;
          return new Date(b.getAttribute('data-report-created')) - new Date(a.getAttribute('data-report-created'));
        };
        break;
      case 'title':
        comparator = (a, b) => {
          const titleA = a.getAttribute('data-report-title').toLowerCase();
          const titleB = b.getAttribute('data-report-title').toLowerCase();
          return titleA.localeCompare(titleB);
        };
        break;
      default:
        comparator = (a, b) => {
          const dateA = new Date(a.getAttribute('data-report-created'));
          const dateB = new Date(b.getAttribute('data-report-created'));
          return dateB - dateA; // Default to newest first
        };
    }
    
    // Sort the reports array
    reports.sort(comparator);
    
    // Apply animation class if needed
    if (animate) {
      reports.forEach(report => {
        report.style.opacity = '0';
        report.style.transform = 'translateY(10px)';
      });
    }
    
    // Re-append in sorted order
    reports.forEach((report, index) => {
      reportsContainer.appendChild(report);
      
      // Staggered animation for smooth sorting
      if (animate) {
        setTimeout(() => {
          report.style.opacity = '1';
          report.style.transform = 'translateY(0)';
        }, index * 50); // Stagger the animations
      }
    });
  }

  // Handle new emergency reports
  socket.on('newEmergencyReport', (report) => {
    // Only add the report if it's not already in the list and the author status check passes
    if (!document.querySelector(`a[data-report-id="${report._id}"]`) && checkReportAuthorStatus(report)) {
      // Create new report element
      const reportElement = createReportElement(report);
      
      // If there's a "No current emergency reports" message, remove it
      const noReportsMessage = reportsContainer.querySelector('p.text-gray-500');
      if (noReportsMessage) {
        noReportsMessage.remove();
      }
      
      // Add to container
      reportsContainer.appendChild(reportElement);
      
      // Resort according to current sort method
      sortReports(currentSort, true);

      // Flash animation to highlight the new report
      setTimeout(() => {
        reportElement.classList.add('bg-green-50');
        setTimeout(() => {
          reportElement.classList.remove('bg-green-50');
        }, 2000);
      }, 300); // Delay to allow sort animation to finish
    }
  });

  // Handle deleted reports
  socket.on('deleteEmergencyReport', (reportId) => {
    const reportElement = document.querySelector(`a[data-report-id="${reportId}"]`);
    if (reportElement) {
      // Fade out animation
      reportElement.style.transition = 'all 0.5s';
      reportElement.style.opacity = '0';
      reportElement.style.transform = 'translateY(10px)';
      setTimeout(() => {
        reportElement.remove();
        
        // If no reports left, show the "No reports" message
        if (reportsContainer.children.length === 0) {
          const noReportsMessage = document.createElement('p');
          noReportsMessage.className = 'text-gray-500';
          noReportsMessage.textContent = 'No current emergency reports';
          reportsContainer.appendChild(noReportsMessage);
        }
      }, 500);
    }
  });

  // Handle updated reports (e.g. after voting)
  socket.on('updateEmergencyReport', (report) => {
    // Check if the updated report should be displayed based on author activity status
    const reportElement = document.querySelector(`a[data-report-id="${report._id}"]`);
    
    if (checkReportAuthorStatus(report)) {
      // If the report should be displayed
      if (reportElement) {
        // Update the existing report
        updateReportElement(reportElement, report);
      } else {
        // Report doesn't exist in DOM but should be visible - add it
        const newReportElement = createReportElement(report);
        reportsContainer.appendChild(newReportElement);
        sortReports(currentSort, true);
      }
    } else {
      // If the report should no longer be displayed (author became inactive)
      if (reportElement) {
        // Fade out and remove
        reportElement.style.transition = 'all 0.5s';
        reportElement.style.opacity = '0';
        reportElement.style.transform = 'translateY(10px)';
        setTimeout(() => {
          reportElement.remove();
          
          // If no reports left, show the "No reports" message
          if (reportsContainer.children.length === 0) {
            const noReportsMessage = document.createElement('p');
            noReportsMessage.className = 'text-gray-500';
            noReportsMessage.textContent = 'No current emergency reports';
            reportsContainer.appendChild(noReportsMessage);
          }
        }, 500);
      }
    }
  });

  // Helper function to update a report element with new data
  function updateReportElement(reportElement, report) {
    // Update the data attributes
    reportElement.setAttribute('data-report-severity', report.severity);
    
    // Update author status if available
    if (report.authorAccountStatus) {
      reportElement.setAttribute('data-author-status', report.authorAccountStatus);
    }
    
    // Also update the severity label
    const severityLabel = reportElement.querySelector('span.rounded-full');
    if (severityLabel) {
      // Remove old severity classes
      severityLabel.classList.remove(
        'bg-green-100', 'text-green-700',
        'bg-orange-100', 'text-orange-700',
        'bg-red-100', 'text-red-700'
      );
      
      // Add new severity class
      severityLabel.textContent = report.severity;
      if (report.severity === 'low') {
        severityLabel.classList.add('bg-green-100', 'text-green-700');
      } else if (report.severity === 'medium') {
        severityLabel.classList.add('bg-orange-100', 'text-orange-700');
      } else if (report.severity === 'high') {
        severityLabel.classList.add('bg-red-100', 'text-red-700');
      }
    }
    
    // Highlight the updated report
    setTimeout(() => {
      reportElement.classList.add('bg-blue-50');
      setTimeout(() => {
        reportElement.classList.remove('bg-blue-50');
        // Resort the reports after update
        sortReports(currentSort, true);
      }, 1000);
    }, 100);
  }
  
  // Helper function to check if a report from an author should be displayed
  function checkReportAuthorStatus(report) {
    // Current user is the report author - always show their own reports
    if (report.username === currentUsername) return true;
    
    // Current user is an admin - show all reports
    if (userRole === 'Administrator') return true;
    
    // Check if the author is inactive based on the authorAccountStatus property
    // that we added to the socket events
    if (report.authorAccountStatus === 'Inactive') return false;
    
    // If no status information, default to showing the report
    // (server-side filtering will handle this on page refresh)
    return true;
  }

  // Helper function to create a report element
  function createReportElement(report) {
    const reportElement = document.createElement('a');
    reportElement.href = `/emergency-reports/${report._id}`;
    reportElement.className = 'block bg-white p-4 rounded-lg shadow-md border border-gray-100 hover:bg-indigo-50 transition-all transform report-item';
    reportElement.setAttribute('data-report-id', report._id);
    reportElement.setAttribute('data-report-title', report.title);
    reportElement.setAttribute('data-report-severity', report.severity);
    reportElement.setAttribute('data-report-created', report.createdAt);
    // Store author account status if available
    if (report.authorAccountStatus) {
      reportElement.setAttribute('data-author-status', report.authorAccountStatus);
    }
    reportElement.style.opacity = '0';
    reportElement.style.transform = 'translateY(10px)';
    
    // Determine the severity color class
    let severityClass = '';
    if (report.severity === 'low') {
      severityClass = 'bg-green-100 text-green-700';
    } else if (report.severity === 'medium') {
      severityClass = 'bg-orange-100 text-orange-700';
    } else if (report.severity === 'high') {
      severityClass = 'bg-red-100 text-red-700';
    }

    reportElement.innerHTML = `
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-800">
          ${report.title}
        </h2>

        ${report.images && report.images.length > 0 ? `
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-500" fill="none" 
               viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round"
                  d="M3 8l1.664-2.776A2
                     2 0 016.26 4h11.48a2 2 0
                     011.595.774L21 8m-9
                     4a3 3 0 100-6 3 3 0
                     000 6zm9 4a2 2 0 01-2
                     2H5a2 2 0 01-2-2V8h18v8z"/>
          </svg>
        ` : ''}

        <div class="flex items-center space-x-2">
          <span class="text-sm text-gray-500">
            by ${report.username}
          </span>
          <span class="text-sm text-gray-500">
            (${new Date(report.createdAt).toLocaleString()})
          </span>
          <span class="text-xs px-2 py-1 rounded-full font-semibold capitalize ${severityClass}">
            ${report.severity}
          </span>
        </div>
      </div>
    `;
    
    // Animate in after a brief delay
    setTimeout(() => {
      reportElement.style.opacity = '1';
      reportElement.style.transform = 'translateY(0)';
    }, 50);
    
    return reportElement;
  }
}); 