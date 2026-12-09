function radius(value: string, dimension: number) {
  const size = Number.parseFloat(value) || 0;
  return value.endsWith("%") ? size * dimension / 100 : size;
}

export default function panelOutline(panel: Element, bounds: DOMRect, origin: DOMRect) {
  const style = getComputedStyle(panel);
  const corners = [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map(value => {
    const [horizontal, vertical = horizontal] = value.split(" ");
    return { x: radius(horizontal, bounds.width), y: radius(vertical, bounds.height) };
  });
  const [tl, tr, br, bl] = corners;
  const scale = Math.min(1,
    bounds.width / (tl.x + tr.x),
    bounds.width / (bl.x + br.x),
    bounds.height / (tl.y + bl.y),
    bounds.height / (tr.y + br.y),
  );

  for (const corner of corners) {
    corner.x *= scale;
    corner.y *= scale;
  }

  const left = bounds.left - origin.left;
  const top = bounds.top - origin.top;
  const right = left + bounds.width;
  const bottom = top + bounds.height;

  return [
    `M${left + tl.x} ${top} H${right - tr.x} A${tr.x} ${tr.y} 0 0 1 ${right} ${top + tr.y}`,
    `V${bottom - br.y} A${br.x} ${br.y} 0 0 1 ${right - br.x} ${bottom}`,
    `H${left + bl.x} A${bl.x} ${bl.y} 0 0 1 ${left} ${bottom - bl.y}`,
    `V${top + tl.y} A${tl.x} ${tl.y} 0 0 1 ${left + tl.x} ${top} Z`,
  ].join(" ");
}
