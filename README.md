# Bitbucket PR Reviewer Groups

A small Chrome extension that quickly adds reviewer groups when creating PR:s

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked"
4. Select the folder containing this extension
5. The extension is now installed and active

## Configuration

Edit the `teams.js` file to customize your team members:

```javascript
const TEAMS = {
  UI_TEAM: [
    'Vahagn Grigoryan',
    'Aleix Suau',
    'Liya Mary Antony',
    'adnan.tariq'
  ],
  QA: [
    'Sandeep Pilla',
    'Sathya Duraisamy'
  ]
};
```

Replace the example usernames with the actual Bitbucket usernames of your team members

## Usage

1. Navigate to any Bitbucket PR creation page: `https://bitbucket.org/ORGANIZATION/REPO/pull-requests/new`
2. You'll see "UI Team" and "QA" buttons above the reviewer selector
3. Click a button to automatically add all members of that team as reviewers

## Adding More Teams

To add additional teams, edit both `teams.js` and `content.js`:
