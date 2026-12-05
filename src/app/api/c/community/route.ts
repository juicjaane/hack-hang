import { joinStudyGroup } from "@/modules/c/community";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (body?.accept !== true)
    return Response.json(
      { error: "Confirm that you want to join this study group." },
      { status: 400 },
    );
  const result = joinStudyGroup();
  return Response.json(result, { status: result.ok ? 200 : 409 });
}
