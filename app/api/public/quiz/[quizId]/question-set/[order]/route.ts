// app/api/public/quiz/[quizId]/question-set/[questionSetOrder]/route.ts
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5004/api';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ quizId: string; order: number }> }
) {
  try {
    const { quizId, order } = await params;

    // Call backend API
    const response = await fetch(
      `${BACKEND_URL}/public/quiz/${quizId}/question-set/${order}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: data.message || 'Failed to fetch questions' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Fetch question set error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}