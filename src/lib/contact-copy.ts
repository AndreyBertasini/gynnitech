/** Testi della pagina Contatti, it + en. L'inglese è una traduzione scritta a mano dell'italiano. */
export type ContactCopy = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  linkedin: { title: string; text: string };
  call: { title: string; text: string };
  github: { title: string; text: string };
  email: { title: string; text: string };
};

export const contactCopy: Record<'it' | 'en', ContactCopy> = {
  it: {
    title: 'Contatti - GinnyTech',
    description: 'Contatta Andrii Dyshkantiuk per domande o collaborazioni in Data Analytics. LinkedIn, email, GitHub o una breve call.',
    h1: 'Contatti',
    intro: "Hai una domanda, una proposta o vuoi semplicemente fare due chiacchiere sull'analisi dati? Ecco come raggiungermi.",
    linkedin: { title: 'LinkedIn', text: 'Scrivimi un messaggio diretto. Rispondo sempre.' },
    call: { title: 'Prenota una call', text: "15 minuti per una domanda sul corso o sull'analisi dati." },
    github: { title: 'GitHub', text: 'Contribuisci al progetto, apri issue o esplora il codice sorgente.' },
    email: { title: 'Email', text: 'Per collaborazioni e proposte formali.' },
  },
  en: {
    title: 'Contact - GinnyTech',
    description: 'Contact Andrii Dyshkantiuk with questions or collaboration ideas in data analytics. LinkedIn, email, GitHub or a short call.',
    h1: 'Contact',
    intro: 'Have a question, a proposal, or just want to chat about data analysis? Here is how to reach me.',
    linkedin: { title: 'LinkedIn', text: 'Send me a direct message. I always reply.' },
    call: { title: 'Book a call', text: '15 minutes for a question about the course or about data analysis.' },
    github: { title: 'GitHub', text: 'Contribute to the project, open issues or explore the source code.' },
    email: { title: 'Email', text: 'For collaborations and formal proposals.' },
  },
};
