// Only for CPU intermediates with one lifetime. Published geometry and worker
// transfers must own exact-size buffers, never a view into a shared page.
export function attributePages(Type, pageBytes = 256 * 1024) {
  const capacity = pageBytes / Type.BYTES_PER_ELEMENT;
  let page, cursor = capacity;
  return count => {
    if (count >= capacity || !count) return new Type(count);
    if (cursor + count > capacity) {
      page = new Type(capacity);
      cursor = 0;
    }
    const start = cursor;
    cursor += count;
    return page.subarray(start, cursor);
  };
}
