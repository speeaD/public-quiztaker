// app/api/public/quiz/[quizId]/submit/route.ts
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5004/api';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ quizId: string }> }
) {
  try {
    const {quizId} = await params;
    const body = await request.json();
    const { 
      email, 
      name, 
      questionSetCombination, 
      answers = [], // Default to empty array
      timeTaken = 0,
      submissionType = 'manual' // Default to manual
    } = body;

    // Validation - only require email, name, and questionSetCombination
    if (!email || !name) {
      return NextResponse.json(
        { success: false, message: 'Email and name are required' },
        { status: 400 }
      );
    }

    if (!questionSetCombination || questionSetCombination.length !== 4) {
      return NextResponse.json(
        { success: false, message: 'Question set combination must contain exactly 4 sets' },
        { status: 400 }
      );
    }

    // Validate answers is an array (can be empty for auto-submit)
    if (!Array.isArray(answers)) {
      return NextResponse.json(
        { success: false, message: 'Answers must be an array' },
        { status: 400 }
      );
    }

    // Validate submissionType
    if (!['manual', 'timeout', 'focus-loss'].includes(submissionType)) {
      return NextResponse.json(
        { success: false, message: 'Invalid submission type' },
        { status: 400 }
      );
    }

    // Call backend API
    const response = await fetch(`${BACKEND_URL}/public/quiz/${quizId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        name,
        questionSetCombination,
        answers,
        timeTaken,
        submissionType,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: data.message || 'Failed to submit quiz' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Submit quiz error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}