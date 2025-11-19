// Default teams configuration
const DEFAULT_TEAMS = {
  UI_TEAM: [
    'Vahagn Grigoryan',
    'Aleix Suau',
    'Liya Mary Antony',
    'Anan Tariq'
  ],
  QA: [
    'SAndeep Pilla',
    'Sathya Duraisamy'
  ]
};

// Load teams from storage
function loadTeams() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['teams'], (result) => {
      resolve(result.teams || DEFAULT_TEAMS);
    });
  });
}

// Save teams to storage
function saveTeams(teams) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ teams }, () => {
      resolve();
    });
  });
}

// Create a team item element
function createTeamItem(teamName, members) {
  const div = document.createElement('div');
  div.className = 'team-item';
  div.innerHTML = `
    <div class="team-header">
      <input type="text" class="team-name-input" value="${teamName}" placeholder="Team Name (e.g., UI_TEAM)">
      <button class="remove-team-btn">Remove</button>
    </div>
    <label class="members-label">Team Members (one per line)</label>
    <textarea class="members-input" placeholder="Enter usernames, one per line">${members.join('\n')}</textarea>
    <div class="members-hint">Enter Bitbucket usernames exactly as they appear</div>
  `;

  // Remove team button handler
  div.querySelector('.remove-team-btn').addEventListener('click', () => {
    div.remove();
  });

  return div;
}

// Render teams
async function renderTeams() {
  const teams = await loadTeams();
  const container = document.getElementById('teams-container');
  container.innerHTML = '';

  Object.entries(teams).forEach(([teamName, members]) => {
    container.appendChild(createTeamItem(teamName, members));
  });
}

// Get teams from UI
function getTeamsFromUI() {
  const teams = {};
  const teamItems = document.querySelectorAll('.team-item');

  teamItems.forEach(item => {
    const nameInput = item.querySelector('.team-name-input');
    const membersTextarea = item.querySelector('.members-input');

    const teamName = nameInput.value.trim().toUpperCase().replace(/\s+/g, '_');
    const members = membersTextarea.value
      .split('\n')
      .map(m => m.trim())
      .filter(m => m.length > 0);

    if (teamName && members.length > 0) {
      teams[teamName] = members;
    }
  });

  return teams;
}

// Show status message
function showStatus(message, isSuccess = true) {
  const statusEl = document.getElementById('status-message');
  statusEl.textContent = message;
  statusEl.className = `status-message ${isSuccess ? 'success' : 'error'}`;

  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 3000);
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await renderTeams();

  // Add team button
  document.getElementById('add-team-btn').addEventListener('click', () => {
    const container = document.getElementById('teams-container');
    container.appendChild(createTeamItem('NEW_TEAM', []));
  });

  // Save button
  document.getElementById('save-btn').addEventListener('click', async () => {
    try {
      const teams = getTeamsFromUI();

      if (Object.keys(teams).length === 0) {
        showStatus('Please add at least one team with members', false);
        return;
      }

      await saveTeams(teams);
      showStatus('Settings saved successfully!');

      // Reload the page after a short delay to show updated teams
      setTimeout(() => {
        renderTeams();
      }, 1000);
    } catch (error) {
      showStatus('Error saving settings: ' + error.message, false);
    }
  });

  // Reset button
  document.getElementById('reset-btn').addEventListener('click', async () => {
    if (confirm('Reset all teams to default values?')) {
      try {
        await saveTeams(DEFAULT_TEAMS);
        showStatus('Settings reset to default');
        await renderTeams();
      } catch (error) {
        showStatus('Error resetting settings: ' + error.message, false);
      }
    }
  });
});
