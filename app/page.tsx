// app/public/page-server.tsx
// Rename this file to page.tsx in your project
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5004/api';

async function getQuestionSets() {
  try {
    const response = await fetch(`${BACKEND_URL}/questionset?isActive=true`, {
      cache: 'no-store',
    });
    console.log('Fetching question sets from:', `${BACKEND_URL}/questionset?isActive=true`);
    console.log('Response status:', response.status);

    if (!response.ok) {
      throw new Error('Failed to fetch question sets');
    }

    const data = await response.json();
    return data.questionSets || [];
  } catch (error) {
    console.error('Error fetching question sets:', error);
    return [];
  }
}

import PublicHomePage from './public/PublicPageClient';

export default async function PublicHomeServerPage() {
  const questionSets = await getQuestionSets();
  

  return <PublicHomePage questionSets={questionSets} />;
}