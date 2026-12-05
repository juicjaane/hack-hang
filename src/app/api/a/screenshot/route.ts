import {
  extractScreenshot,
  isScreenshotImage,
  saveScreenshotApplication,
  scheduleScreenshot,
  type ScreenshotUpdate,
} from '@/modules/a/screenshot';

const STREAM_TYPE = 'application/x-ndjson';

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File) || file.size === 0 || !isScreenshotImage(file.type)) {
    return Response.json({ error: 'Choose a PNG, JPEG, WebP, or GIF screenshot.' }, { status: 400 });
  }

  const screenshot = await extractScreenshot(file, file.type);
  if (!screenshot) return Response.json({ error: 'Add manually' }, { status: 422 });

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
