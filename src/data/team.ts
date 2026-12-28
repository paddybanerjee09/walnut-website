interface Member {
  name: string;
  role: 'Co-Founder/Research' | 'Game Artist' | 'Game Developer';
  description: string;
  portrait: string;
  focus: string;
  ratio: string;
  tilt: string;
  zoom: number;
  linkedin: string;
  github?: string;
}

export const team: Member[] = [
  {
    name: 'Summer Maloor',
    role: 'Co-Founder/Research',
    description: 'To be done',
    portrait: 'summer', focus: '46% 30%', ratio: '5/6', tilt: '-5deg', zoom: 1,
    linkedin: 'https://www.linkedin.com/in/summer-maloor-5540b5371/',
  },
  {
    name: 'Laisha Soni',
    role: 'Co-Founder/Research',
    description: 'To be done',
    portrait: 'laisha', focus: '30% 50%', ratio: '10/9', tilt: '4deg', zoom: 1,
    linkedin: 'https://www.linkedin.com/in/laisha-soni/',
  },
  {
    name: 'Jahanvi Shah',
    role: 'Game Artist',
    description: 'To be done',
    portrait: 'jahanvi', focus: '50% 22%', ratio: '9/10', tilt: '-3deg', zoom: 1.1,
    linkedin: 'https://www.linkedin.com/in/jahanvi-shah-2995563a1/',
  },
  {
    name: 'Paddy Banerjee',
    role: 'Game Developer',
    description: 'To be done',
    portrait: 'paddy', focus: '55% 35%', ratio: '8/7', tilt: '4deg', zoom: 1.28,
    linkedin: 'https://www.linkedin.com/in/paddy-banerjee-266921412/',
    github: 'https://github.com/paddybanerjee09',
  },
  {
    name: 'David Jedlovsky',
    role: 'Game Developer',
    description: 'To be done',
    portrait: 'david', focus: '61% 62%', ratio: '10/11', tilt: '-4deg', zoom: 1.38,
    linkedin: 'https://www.linkedin.com/in/david-jedlovsky-06943a357/',
    github: 'https://github.com/David-Jed',
  },
];
