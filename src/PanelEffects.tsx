type PanelEffect = {
  bounds: DOMRect;
  paint: { opacity: number; blur: number };
};

const PanelEffects = ({ id, bounds, areas }: { id: string; bounds: DOMRect; areas: PanelEffect[] }) => {
  const blurs = [...new Set(areas.map(({ paint }) => paint.blur))].filter(Boolean);

  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width={bounds.width} height={bounds.height}
        colorInterpolationFilters="sRGB">
        {blurs.map(blur => (
          <feGaussianBlur key={blur} in="SourceGraphic" stdDeviation={blur} result={`blur-${blur}`} />
        ))}
        {areas.map(({ bounds: area, paint }, index) => (
          <feComponentTransfer key={index} in={paint.blur ? `blur-${paint.blur}` : "SourceGraphic"}
            x={area.left - bounds.left} y={area.top - bounds.top}
            width={area.width} height={area.height} result={`panel-${index}`}>
            <feFuncA type="linear" slope={paint.opacity / 100} />
          </feComponentTransfer>
        ))}
        <feMerge>
          {areas.map((_, index) => <feMergeNode key={index} in={`panel-${index}`} />)}
        </feMerge>
      </filter>
    </svg>
  );
};

export default PanelEffects;
