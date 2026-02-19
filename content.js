// Wait for the page to load and the reviewer selector to be available
function waitForElement(selectors, callback) {
  const observer = new MutationObserver((mutations, obs) => {
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element) {
          obs.disconnect();
          callback(element, selector);
          return;
        }
      } catch (e) {

      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Also check immediately in case element already exists
  for (const selector of selectors) {
    try {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        callback(element, selector);
        return;
      }
    } catch (e) {

    }
  }
}

// Add reviewers by username
function addReviewers(usernames) {
  function clickReviewer(username) {
    // Try multiple selector strategies for the User Picker component
    let reviewerOptions = document.querySelectorAll('#react-select-BitbucketPullRequestReviewers-listbox [role="option"]');

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[id*="BitbucketPullRequestReviewers-listbox"] [role="option"]');
    }

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[id*="-listbox"] [role="option"]');
    }

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[role="listbox"] [role="option"]');
    }

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[role="option"]');
    }

    // Match the username
    for (const option of reviewerOptions) {
      const optionText = option.textContent.toLowerCase();
      if (optionText.includes(username.toLowerCase())) {
        option.click();
        return true;
      }
    }
    return false;
  }


  usernames.forEach((username, index) => {
    setTimeout(() => {
      openReviewerDropdown();
      setTimeout(() => {
        clickReviewer(username);
      }, 100);
    }, index * 200);
  });
}


function openReviewerDropdown() {
  // Try multiple selectors for the User Picker component
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select-BitbucketPullRequestReviewers"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]',
    'input[aria-label*="reviewer" i]',
    // Additional selectors for User Picker
    '[class*="user-picker"] input',
    '[role="combobox"]'
  ];

  for (const selector of selectors) {
    try {
      const reviewerField = document.querySelector(selector);
      if (reviewerField) {
        reviewerField.click();
        reviewerField.focus();

        // Also try to find and click the input inside
        const input = reviewerField.querySelector('input') || reviewerField.parentElement?.querySelector('input') || (reviewerField.tagName === 'INPUT' ? reviewerField : null);
        if (input) {
          input.click();
          input.focus();
          // Trigger input event to open dropdown
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        }
        return true;
      }
    } catch (e) {
      // Ignore errors
    }
  }

  return false;
}

// Create and insert team buttons
async function createTeamButtons() {
  // Load teams from storage
  let result = await chrome.storage.sync.get(['teams']);
  let TEAMS = result.teams || {};

  // Try multiple selectors to find the reviewers section
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]',
    'input[aria-label*="reviewer" i]',
    '[class*="user-picker"]',
    '[role="combobox"]'
  ];

  let reviewerField = null;

  for (const selector of selectors) {
    try {
      reviewerField = document.querySelector(selector);
      if (reviewerField) {
        break;
      }
    } catch (e) {
      // Ignore errors
    }
  }

  // If still not found, try finding by label text
  if (!reviewerField) {
    const labels = document.querySelectorAll('label');
    for (const label of labels) {
      if (label.textContent.toLowerCase().includes('reviewer')) {
        reviewerField = label.parentElement;
        break;
      }
    }
  }

  if (!reviewerField) {
    setTimeout(createTeamButtons, 1000);
    return;
  }

  // Check if buttons already exist
  const existingButtons = document.querySelector('.pr-team-buttons');
  if (existingButtons) {
    existingButtons.remove();
  }

  // Create button container
  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'pr-team-buttons';

  // Check if teams are configured
  if (Object.keys(TEAMS).length === 0) {
    const message = document.createElement('div');
    message.className = 'pr-team-message';
    message.innerHTML = 'No reviewer teams added. <a href="#" id="open-settings-link">Configure teams</a>';
    message.querySelector('#open-settings-link').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
    buttonContainer.appendChild(message);
  } else {
    // Create buttons dynamically from TEAMS object
    Object.entries(TEAMS).forEach(([teamKey, teamMembers]) => {
      const button = document.createElement('button');
      // Convert team key to readable format (e.g., 'UI_TEAM' -> 'Ui Team')
      const buttonText = teamKey.replace(/_/g, ' ').split(' ').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ');
      button.textContent = buttonText;
      button.className = 'pr-team-button';
      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Show success feedback
        button.classList.add('pr-team-button-success');
        setTimeout(() => {
          button.classList.remove('pr-team-button-success');
        }, 2000);

        openReviewerDropdown();
        setTimeout(() => {
          addReviewers(teamMembers);
        }, 200);
      });

      buttonContainer.appendChild(button);
    });

    // Create Clear button
    const clearButton = document.createElement('button');
    clearButton.textContent = 'Clear';
    clearButton.className = 'pr-team-button pr-team-button-clear';
    clearButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Find and click all selected reviewers to remove them
      // Try multiple selectors for the remove buttons
      let removeButtons = document.querySelectorAll('[class*="MultiValue"] [class*="MultiValueRemove"]');

      if (removeButtons.length === 0) {
        // Try alternative selectors
        removeButtons = document.querySelectorAll('[class*="multiValue"] [class*="remove"]');
      }

      if (removeButtons.length === 0) {
        // Try finding the close/remove icons
        removeButtons = document.querySelectorAll('[class*="select"] [role="button"][aria-label*="Remove" i]');
      }

      removeButtons.forEach((removeButton, index) => {
        setTimeout(() => {
          removeButton.click();
        }, index * 50);
      });
    });

    // Add Clear button to container
    buttonContainer.appendChild(clearButton);
  }

  // Find the proper container to insert buttons
  // Try to find the specific reviewer multi-select message container
  let insertionPoint = document.querySelector('#react-select-BitbucketPullRequestReviewers-multi-message');

  if (!insertionPoint) {
    // Fallback: try without the exact ID
    insertionPoint = document.querySelector('[id*="BitbucketPullRequestReviewers-multi-message"]');
  }

  if (!insertionPoint) {
    // Try data-testid container as another fallback
    insertionPoint = document.querySelector('[data-testid="create-PR-reviewers"]');
  }

  if (!insertionPoint) {
    setTimeout(createTeamButtons, 1000);
    return;
  }

  // Insert the buttons before the insertion point
  insertionPoint.parentNode.insertBefore(buttonContainer, insertionPoint);
}

// Initialize the extension
async function init() {
  // Trying a few different selectors to find the reviewer field
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]',
    '[class*="user-picker"]',
    '[role="combobox"]'
  ];

  // Wait for the reviewer field to be available
  waitForElement(selectors, (element, selector) => {
    setTimeout(createTeamButtons, 500);
  });

  // Also try after a delay
  setTimeout(() => {
    if (!document.querySelector('.pr-team-buttons')) {
      createTeamButtons();
    }
  }, 2000);
}


if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
