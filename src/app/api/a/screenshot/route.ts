import { parseJobText, readText, type Draft } from '@/modules/a/ocr';
import {
  extraction,
  extractScreenshot,
  isScreenshotImage,
  saveScreenshotApplication,
  scheduleScreenshot,
  type ScreenshotUpdate,
} from '@/modules/a/screenshot';

const STREAM_TYPE = 'application/x-ndjson';

export async function POST(request: Request) {
  // The student's confirmed (or hand-typed) details.
  if (request.headers.get('content-type')?.startsWith('application/json')) {
    const body = await request.json().catch(() => null);
    const parsed = extraction.safeParse({ ...body, deadline: body?.deadline || undefined });
    if (!parsed.success) return Response.json({ error: 'Add a company and a role.' }, { status: 400 });
    return Response.json(await scheduleScreenshot(saveScreenshotApplication(parsed.data)));
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File) || file.size === 0 || !isScreenshotImage(file.type)) {
    return Response.json({ error: 'Choose a PNG, JPEG, WebP, or GIF screenshot.' }, { status: 400 });
  }

  const screenshot = await extractScreenshot(file, file.type);
  if (!screenshot) {
    let draft: Draft = { company: '', role: '', stage: 'applied', deadline: null };
    try {
      draft = parseJobText(await readText(Buffer.from(await file.arrayBuffer())));
    } catch (error) {
      console.error('Could not read the screenshot:', (error as Error).message);
    }
    return Response.json({ error: 'Check the details, then add it.', draft }, { status: 422 });
  }

  const application = saveScreenshotApplication(screenshot);
  if (request.headers.get('accept') !== STREAM_TYPE) {
    return Response.json(await scheduleScreenshot(application));
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (update: ScreenshotUpdate) => {
        controller.enqueue(encoder.encode(JSON.stringify(update) + '\n'));
      };
      send({ type: 'application', application });
      send({ type: 'complete', result: await scheduleScreenshot(application) });
      controller.close();
    },
  });

  return new Response(body, {
    headers: { 'Content-Type': STREAM_TYPE, 'Cache-Control': 'no-store', Vary: 'Accept' },
  });
}
