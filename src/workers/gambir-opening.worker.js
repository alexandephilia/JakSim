import { createGambirDrawing } from '../ui/gambir-drawing.js';

let drawing;
self.onmessage = ({ data }) => {
  if (data.t === 'init') {
    drawing = createGambirDrawing(data, () => self.postMessage('painted'));
  } else {
    drawing?.(data);
  }
};
