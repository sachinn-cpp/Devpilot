/**
 * Test-only fixture generator that constructs a valid minimal PDF 1.4 Buffer
 * containing the provided lines of text. Used strictly for automated tests.
 */
function escapePdfLiteral(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function createTestPdfBuffer(lines) {
  const safeLines = Array.isArray(lines) ? lines : String(lines).split('\n');
  const streamOps = ['BT', '/F1 11 Tf', '50 760 Td', '14 TL'];
  for (const line of safeLines) {
    streamOps.push(`(${escapePdfLiteral(line)}) Tj T*`);
  }
  streamOps.push('ET');
  const contentStream = streamOps.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

export const SIMULATED_STRONG_RESUME_LINES = [
  'Alex Rivera',
  'alex.rivera@example.com | +1-555-234-5678 | https://github.com/alexrivera | https://linkedin.com/in/alexrivera',
  'SUMMARY',
  'Full Stack Software Engineer with 3 years of experience building scalable Node.js and React applications.',
  'TECHNICAL SKILLS',
  'Languages: JavaScript, TypeScript, Python, SQL, HTML5, CSS3',
  'Frameworks & Tools: React, Node.js, Express.js, PostgreSQL, Redis, Docker, Git, Jest, REST APIs, CI/CD',
  'EXPERIENCE',
  'Software Engineer - Acme Cloud Systems (2022 - 2025)',
  '- Built REST APIs with Node.js and PostgreSQL serving 50000+ users.',
  '- Reduced API latency by 40% using Redis caching and optimized SQL indexes.',
  '- Automated CI/CD pipelines with GitHub Actions and Docker.',
  'PROJECTS',
  'TaskFlow SaaS Platform',
  '- Architected a React and TypeScript frontend with Express.js backend and unit testing.',
  '- Improved page load time by 35% through bundle splitting.',
  'EDUCATION',
  'B.Tech in Computer Science, State University (2018 - 2022)'
];
