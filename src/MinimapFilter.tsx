export default function MinimapFilter() {
  return (
    <svg className="astra-minimap-filter" width="0" height="0" aria-hidden="true">
      <filter id="astra-minimap-ink" colorInterpolationFilters="sRGB">
        <feFlood
          floodColor="var(--vscode-minimap-background, var(--vscode-editor-background))"
          result="background"
        />
        <feBlend in="SourceGraphic" in2="background" mode="difference" result="difference" />
        <feColorMatrix
          in="difference"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2 2 2 0 0"
          result="ink"
        />
        <feComposite in="SourceGraphic" in2="ink" operator="in" />
      </filter>
    </svg>
  );
}
