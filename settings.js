
// This is a example structure/fallback.
// Teams are managed in the Extention Settings page.
// Open the settings page by clicking on the extension icon and selecting "Options". Here you can edit or add team members.

const DEFAULT_TEAMS = {
  UI_TEAM: [
    'john.doe',
    'Jane smith',
    'bob.johnson',
    'alice williams'
  ],
  QA: [
    'sarah chen',
    'michael brown'
  ]
};


function loadTeams() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['teams'], (result) => {
      resolve(result.teams || DEFAULT_TEAMS);
    });
  });
}


function saveTeams(teams) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ teams }, () => {
      resolve();
    });
  });
}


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


  div.querySelector('.remove-team-btn').addEventListener('click', () => {
    div.remove();
  });

  return div;
}


async function renderTeams() {
  const teams = await loadTeams();
  const container = document.getElementById('teams-container');
  container.innerHTML = '';

  Object.entries(teams).forEach(([teamName, members]) => {
    container.appendChild(createTeamItem(teamName, members));
  });
}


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


function showStatus(message, isSuccess = true) {
  const statusEl = document.getElementById('status-message');
  statusEl.textContent = message;
  statusEl.className = `status-message ${isSuccess ? 'success' : 'error'}`;

  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 3000);
}


document.addEventListener('DOMContentLoaded', async () => {

  const result = await chrome.storage.sync.get(['teams']);
  if (!result.teams || Object.keys(result.teams).length === 0) {
    console.log('No teams found in storage, saving defaults');
    await saveTeams(DEFAULT_TEAMS);
  }

  await renderTeams();


  document.getElementById('add-team-btn').addEventListener('click', () => {
    const container = document.getElementById('teams-container');
    container.appendChild(createTeamItem('NEW_TEAM', []));
  });


  document.getElementById('save-btn').addEventListener('click', async () => {
    try {
      const teams = getTeamsFromUI();

      if (Object.keys(teams).length === 0) {
        showStatus('Please add at least one team with members', false);
        return;
      }

      await saveTeams(teams);
      showStatus('Settings saved successfully!');


      setTimeout(() => {
        renderTeams();
      }, 1000);
    } catch (error) {
      showStatus('Error saving settings: ' + error.message, false);
    }
  });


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
