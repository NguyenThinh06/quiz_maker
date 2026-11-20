import { NextRequest, NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/http/api-error";
import { getExamRanking } from "@/services/exam.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const rankingData = await getExamRanking(code);

    return NextResponse.json(rankingData);
  } catch (error) {
    return apiErrorResponse(error);
  }
}
