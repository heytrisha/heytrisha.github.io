interface PolaroidProperties {
  color: string;
  caption: string;
  src?: string;
  srcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  /** 'pushpin' for the board look, 'clip' for hanging, 'none' for a bare frame. */
  pin?: 'pushpin' | 'clip' | 'none';
  /** Hide the caption strip for a pure-photo look. */
  hideCaption?: boolean;
}

export function Polaroid({
  color,
  caption,
  src,
  srcSet,
  sizes,
  width,
  height,
  pin = 'pushpin',
  hideCaption = false,
}: PolaroidProperties) {
  return (
    <div
      className="relative w-44 bg-white sm:w-48"
      style={{
        padding: hideCaption ? '14px' : '14px 14px 20px 14px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.1)',
      }}
    >
      {pin === 'none' ? null : pin === 'clip' ? (
        /* Wooden clothespin straddling the top edge, gripping the line */
        <div aria-hidden="true" className="absolute -top-5 left-1/2 z-10 -translate-x-1/2">
          <div
            className="h-9 w-4 rounded-sm"
            style={{
              background: 'linear-gradient(90deg, #d9a86c 0%, #e8c088 45%, #c8925a 100%)',
              boxShadow: '0 2px 5px rgba(0,0,0,0.35)',
            }}
          >
            <div className="mx-auto h-3 w-[3px] rounded-full bg-black/25" />
          </div>
        </div>
      ) : (
        /* Pushpin, also serves as rotation handle in dev mode */
        <div
          data-rotate-handle
          className="absolute top-2 left-1/2 z-10 -translate-x-1/2 cursor-ew-resize"
        >
          <div
            className="h-8 w-8 rounded-full"
            style={{
              background: 'radial-gradient(circle at 35% 35%, #e85959, #a61e1e)',
              boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
            }}
          />
        </div>
      )}

      <div className="aspect-[3/4] w-full overflow-hidden">
        {src ? (
          <img
            src={src}
            srcSet={srcSet}
            sizes={sizes}
            width={width}
            height={height}
            alt={caption}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="h-full w-full" style={{ backgroundColor: color }} />
        )}
      </div>

      {hideCaption ? null : (
        <p
          className="mt-2 text-center text-3xl text-neutral-900 lowercase"
          style={{
            fontFamily: "'Caveat', cursive",
            fontWeight: 700,
          }}
        >
          {caption.toLowerCase()}
        </p>
      )}
    </div>
  );
}
