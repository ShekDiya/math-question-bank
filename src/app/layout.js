import './globals.css';

export const metadata = {
  title: 'MathBank — Practice Mathematics Questions',
  description: 'A curated library of mathematics questions for students to practice. MCQs and subjective questions with solutions, organized by topics.',
  keywords: 'mathematics, math, practice, questions, MCQ, calculus, algebra, geometry',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
