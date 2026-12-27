import { computeFaceMask } from './face-mask.js';

self.onmessage = ({ data }) => {
  const { mask, stats } = computeFaceMask(data);
  self.postMessage({ id: data.id, mask, stats }, [mask.buffer]);
};
