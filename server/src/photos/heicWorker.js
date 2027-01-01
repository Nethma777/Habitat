import { parentPort, workerData } from 'node:worker_threads';
import decode from 'heic-decode';

// Opening an iPhone photo is slow work, so it happens beside the server and never holds up other people.
const [first] = await decode.all({ buffer: workerData.bytes });
if (first.width * first.height > workerData.mostDots) parentPort.postMessage({ tooLarge: true });
else {
  const { width, height, data } = await first.decode();
  parentPort.postMessage({ width, height, data });
}
