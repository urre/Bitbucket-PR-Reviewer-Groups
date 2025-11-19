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
        console.log('Invalid selector:', selector);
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
      console.log('Invalid selector:', selector);
    }
  }
}

// Add reviewers by username
function addReviewers(usernames) {
  console.log('Attempting to add reviewers:', usernames);

  // Function to find and click a single reviewer
  function clickReviewer(username) {
    // Try multiple selectors for reviewer options - specifically for Bitbucket's react-select
    let reviewerOptions = document.querySelectorAll('#react-select-BitbucketPullRequestReviewers-listbox [role="option"]');

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[id*="BitbucketPullRequestReviewers-listbox"] [role="option"]');
    }

    if (reviewerOptions.length === 0) {
      reviewerOptions = document.querySelectorAll('[role="option"]');
    }

    console.log('Found reviewer options:', reviewerOptions.length);

    // Find the option that matches the username
    for (const option of reviewerOptions) {
      const optionText = option.textContent.toLowerCase();
      if (optionText.includes(username.toLowerCase())) {
        console.log('Clicking option for:', username);
        option.click();
        return true;
      }
    }
    console.log('Could not find option for:', username);
    return false;
  }


  usernames.forEach((username, index) => {
    setTimeout(() => {
      // Re-open dropdown before each click (in case it closed)
      openReviewerDropdown();
      setTimeout(() => {
        clickReviewer(username);
      }, 100);
    }, index * 300);
  });
}

// Function to open the reviewer dropdown
function openReviewerDropdown() {
  // Try multiple selectors
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select-BitbucketPullRequestReviewers"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]',
    'input[aria-label*="reviewer" i]'
  ];

  for (const selector of selectors) {
    try {
      const reviewerField = document.querySelector(selector);
      if (reviewerField) {
        console.log('Found reviewer field with selector:', selector);
        reviewerField.click();
        reviewerField.focus();

        // Also try to find and click the input inside
        const input = reviewerField.querySelector('input') || reviewerField.parentElement.querySelector('input');
        if (input) {
          input.click();
          input.focus();
        }
        return true;
      }
    } catch (e) {
      console.log('Error with selector:', selector, e);
    }
  }

  console.log('Could not find reviewer field');
  return false;
}

// Create and insert team buttons
async function createTeamButtons() {
  console.log('createTeamButtons called');

  // Load teams from storage
  const result = await chrome.storage.sync.get(['teams']);
  const TEAMS = result.teams || {};

  if (Object.keys(TEAMS).length === 0) {
    console.log('No teams configured');
    return;
  }

  // Try multiple selectors to find the reviewers section
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]',
    'input[aria-label*="reviewer" i]'
  ];

  let reviewerField = null;
  let foundSelector = null;

  for (const selector of selectors) {
    try {
      reviewerField = document.querySelector(selector);
      if (reviewerField) {
        foundSelector = selector;
        console.log('Found reviewer field with selector:', selector);
        break;
      }
    } catch (e) {
      console.log('Invalid selector:', selector);
    }
  }

  // If still not found, try finding by label text
  if (!reviewerField) {
    const labels = document.querySelectorAll('label');
    for (const label of labels) {
      if (label.textContent.toLowerCase().includes('reviewer')) {
        reviewerField = label.parentElement;
        foundSelector = 'label with "reviewer" text';
        console.log('Found reviewer field via label');
        break;
      }
    }
  }

  if (!reviewerField) {
    console.log('Reviewer field not found, retrying...');
    setTimeout(createTeamButtons, 1000);
    return;
  }

  // Check if buttons already exist
  if (document.querySelector('.pr-team-buttons')) {
    console.log('Buttons already exist');
    return;
  }

  // Create button container
  const buttonContainer = document.createElement('div');
  buttonContainer.className = 'pr-team-buttons';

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
        console.log(`${buttonText} button clicked`);

        // Show success feedback
        button.classList.add('pr-team-button-success');
        setTimeout(() => {
          button.classList.remove('pr-team-button-success');
        }, 2000);

        openReviewerDropdown();
        setTimeout(() => {
          addReviewers(teamMembers);
        }, 500);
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
    console.log('Clear button clicked');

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

    console.log('Found remove buttons:', removeButtons.length);

    removeButtons.forEach((removeButton, index) => {
      setTimeout(() => {
        removeButton.click();
      }, index * 50);
    });
  });

  // Add Clear button to container
  buttonContainer.appendChild(clearButton);

  // Insert before the reviewer field - find the parent container
  // Look for the form field container that wraps the reviewer selector
  let insertTarget = reviewerField;

  // Try to find the parent form field wrapper
  let parent = reviewerField.parentElement;
  while (parent && parent !== document.body) {
    // Look for common Bitbucket form field wrapper classes
    if (parent.classList.contains('field-group') ||
        parent.classList.contains('form-field') ||
        parent.tagName === 'LABEL' ||
        (parent.previousElementSibling && parent.previousElementSibling.tagName === 'LABEL')) {
      insertTarget = parent;
      break;
    }
    parent = parent.parentElement;
  }

  insertTarget.parentNode.insertBefore(buttonContainer, insertTarget);

  console.log('Team buttons added successfully');
}

// Initialize the extension
async function init() {
  console.log('PR Reviewer Groups extension initialized');
  console.log('Current URL:', window.location.href);

  // Try multiple approaches to find the reviewer field
  const selectors = [
    '[id*="react-select-BitbucketPullRequestReviewers"]',
    '[class*="react-select"]',
    '[data-testid="pr-create-reviewers-field"]',
    '[name="reviewers"]',
    'input[placeholder*="reviewer" i]'
  ];

  // Wait for the reviewer field to be available
  waitForElement(selectors, (element, selector) => {
    console.log('Reviewer field found with selector:', selector);
    setTimeout(createTeamButtons, 500);
  });

  // Also try after a delay
  setTimeout(() => {
    if (!document.querySelector('.pr-team-buttons')) {
      console.log('Buttons not found after 2s, trying again...');
      createTeamButtons();
    }
  }, 2000);
}

// Run initialization
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
