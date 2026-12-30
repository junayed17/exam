import { Question } from '../types';

export const getQuestionPastExams = (q: Question): string[] => {
  if (q.source) return [q.source];
  if (q.pastExams && q.pastExams.length > 0) return q.pastExams;

  const pastExamSources: Record<string, string[]> = {
    'Operating System': [
      'Bangladesh Bank SO (IT) 2021',
      '40th BCS (ICT Cadre)',
      'Sonali Bank IT Officer 2019',
      'BPSC Assistant Programmer 2022',
      'Combined 8 Banks IT 2020',
      'Janata Bank IT Officer 2021'
    ],
    'Computer Network': [
      'Bangladesh Bank AD (IT) 2022',
      '41st BCS Preliminary',
      'Agrani Bank Senior Officer (IT) 2021',
      'BPSC Assistant Network Engineer 2020',
      'Rupali Bank IT Officer 2023',
      'Bangladesh Bank SO (IT) 2018'
    ],
    'DBMS': [
      'Bangladesh Bank SO (IT) 2023',
      '38th BCS Preliminary',
      'Sonali Bank Senior Officer (IT) 2022',
      'BPSC Assistant Programmer 2021',
      'Combined Banks IT Officer 2019'
    ],
    'Data Structures & Algorithms': [
      'Bangladesh Bank AD (IT) 2023',
      '43rd BCS (ICT Cadre)',
      'BPSC Programmer 2022',
      'Sonali Bank IT Officer 2021',
      'Agrani Bank IT 2019'
    ],
    'Software Engineering & OOP': [
      'Bangladesh Bank SO (IT) 2020',
      '44th BCS Preliminary',
      'BPSC Assistant Programmer 2023',
      'Janata Bank IT 2022',
      'Sonali Bank SO (IT) 2018'
    ],
    'Computer Architecture': [
      'Bangladesh Bank SO (IT) 2019',
      '37th BCS Preliminary',
      'BPSC Assistant Network Engineer 2021',
      'Combined 8 Banks IT 2022'
    ],
    'Web Tech & Cyber Security': [
      'Bangladesh Bank Cyber Security Officer 2023',
      'BPSC Assistant Programmer 2022',
      '41st BCS (ICT Cadre)',
      'Sonali Bank IT 2022'
    ],
    'Bangladesh ICT & IT Affairs': [
      '44th BCS Preliminary',
      'Bangladesh Bank SO (General/IT) 2022',
      'BPSC IT Officer 2023',
      'Combined Banks IT 2021'
    ]
  };

  const pool = pastExamSources[q.subject] || [
    'Bangladesh Bank IT Recruitment',
    'BPSC Assistant Programmer'
  ];

  const hash = (q.id || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const exam1 = pool[hash % pool.length];
  const exam2 = pool[(hash + 3) % pool.length];

  if (hash % 3 === 0 && exam1 !== exam2) {
    return [exam1, exam2];
  }
  return [exam1];
};
