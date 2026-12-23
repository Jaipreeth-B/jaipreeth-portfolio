const base = import.meta.env.BASE_URL

export const asset = (path: string) => `${base}${path}`

export const profile = {
  name: 'Jaipreeth Balla',
  email: 'jaipreethballa@gmail.com',
  phone: '+91 99597 66566',
  phoneHref: 'tel:+919959766566',
  github: 'https://github.com/Jaipreeth-B',
  linkedin: 'https://www.linkedin.com/in/balla-jaipreeth',
  codingStats: 'https://smartinterviews.in/profile/Jaipreeth',
  dsaRepo: 'https://github.com/Jaipreeth-B/DSA-Practice',
  resume: {
    game: asset('resume/Jaipreeth_Balla_Game_Developer.pdf'),
    software: asset('resume/Jaipreeth_Balla_Software_Engineer.pdf'),
  },
}

export const education = {
  school: 'Geethanjali College of Engineering and Technology',
  place: 'Hyderabad, India',
  degree: 'B.Tech in Computer Science and Engineering',
  affiliation: 'Affiliated with JNTUH',
  years: '2023 to 2027',
  cgpa: '8.3',
}

export const certifications = [
  'Cisco CLP, Advanced C Programming',
  'Cisco, Python Essentials 1',
  'Oracle, Java Fundamentals',
  'Oracle, Database Design',
  'Infosys, Introduction to Python',
  'Brainovision Solutions, Web Development',
]
