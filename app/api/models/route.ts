import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const url = searchParams.get("url");
    const apiKey = request.headers.get("x-api-key") || "";

    if (!url) {
      return NextResponse.json(
        { error: { message: "URL parameter required", type: "validation_error" } },
        { status: 400 }
      );
    }

    const response = await fetch(`${url}/v1/models`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
      },
      // Cache for 5 minutes
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error: {
            message: error.error?.message || `HTTP ${response.status}`,
            type: "api_error",
            code: response.status.toString(),
          },
        },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error: {
          message: error instanceof Error ? error.message : "Unknown error",
          type: "internal_error",
        },
      },
      { status: 500 }
    );
  }
}

// Prevent static generation
export const dynamic = "force-dynamic";
