export const newChallengeId = 'modal_new_challenge_v2';

export const difficultyChoices = [
  '1 star / 50 pts',
  '2 stars / 100 pts',
  '3 stars / 200 pts',
  '4 stars / 300 pts',
  '5 stars / 500 pts',
];
export const hintChoices = ['Guided Hints', 'Independent Hints'];

function select(custom_id, choices, placeholder) {
  return {
    type: 3, custom_id, placeholder, required: true, min_values: 1, max_values: 1,
    options: choices.map(choice => ({ label: choice, value: choice })),
  };
}

export const newChallengeModal = {
  custom_id: newChallengeId,
  title: 'Submit New CTF Challenge',
  components: [
    {
      type: 18, label: 'Challenge Title & Category',
      component: {
        type: 4, custom_id: 'title_cat', style: 1, required: true,
        placeholder: 'e.g. Sample Challenge — OSINT', max_length: 80,
      },
    },
    {
      type: 18, label: 'Difficulty',
      component: select('difficulty', difficultyChoices, 'Select a difficulty'),
    },
    {
      type: 18, label: 'Attachment Folder Link (Google Drive)',
      component: {
        type: 4, custom_id: 'attachment_folder', style: 1, required: false,
        placeholder: 'Paste a Google Drive folder link', max_length: 250,
      },
    },
    {
      type: 18, label: 'Flag Format',
      description: 'Enter N/A if you prefer to leave the flag format undisclosed.',
      component: {
        type: 4, custom_id: 'flag_format', style: 1, required: true,
        placeholder: 'Format: ehekatl{}', max_length: 600,
      },
    },
    {
      type: 18, label: 'Hints',
      component: select('hint_mode', hintChoices, 'Select a hint mode'),
    },
  ],
};
